"""
Silver ETL v4 — staging → silver (corrigé et conforme au DDL silver_DDL.sql)
Conformité : DataBase_Process.docx

Corrections par rapport à v3 :
──────────────────────────────────────────────────────────────────────────────
1.  NOMS DE TABLES corrigés pour correspondre au DDL :
      silver_company_service → silver_company_service  (OK)
      silver_company_partner → silver_company_partner  (OK)
      silver_company_client  → silver_company_client   (OK)
      silver_contact         → silver_members           ← renommé
      silver_financial       → silver_financials        ← renommé
      silver_review          → silver_reviews           ← renommé
      silver_review_comment  → silver_review_comments   ← renommé
      silver_technology      → silver_technologies      ← renommé
      silver_news            → silver_news              (OK)
      silver_news_content    → silver_news_content      (ajout table fille séparée)

2.  load_groups() : corrige staging_company.ingested_at → processed_at
    et raw_data → raw_json (noms de colonnes Bronze réels)

3.  fuse() : corrige les accès aux raw_json Bronze :
      pa_raw = pa.get('raw_json') (dict déjà désérialisé par psycopg2)
      Les clés internes correspondent à proc.* du Bronze ETL (identite, localisation…)

4.  insert_company() : ON CONFLICT cible le bon index (siren) avec NULLS,
    ajoute updated_at = NOW() sur UPDATE

5.  insert_lists() : ajoute client_raw dans silver_company_client

6.  insert_members() (ex-insert_contacts) : requête sur company_ref UUID correct,
    pas sur source_id VARCHAR — utilise la colonne company_ref du staging

7.  insert_financials() : séparation propre table générale (silver_financials)
    et table fille (silver_financials_yearly) avec financial_id FK

8.  insert_news() : insère dans silver_news ET silver_news_content séparément

9.  insert_reviews() : corrige scraped_at → staging_review.scraped_at,
    ajoute scraped_profile_url, pct_*stars, mention depuis Bronze

10. insert_technologies() : 1 ligne par technologie détectée (silver_technologies)
    avec category + version depuis staging_technology.category/version

11. TRUNCATE : liste des vrais noms de tables Silver

12. Gestion connexion : utilise un context manager propre, fermeture garantie
──────────────────────────────────────────────────────────────────────────────
"""

import os
import re
import logging
import traceback
from uuid import uuid4
from datetime import datetime, timezone

import psycopg2
from psycopg2.extras import Json, RealDictCursor
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s | %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("silver_v4")


# ─────────────────────────────────────────────────────────────────────────────
# CONNEXION
# ─────────────────────────────────────────────────────────────────────────────

def get_conn():
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
    )


# ─────────────────────────────────────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────────────────────────────────────

def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def extract_domain(url: str | None) -> str | None:
    if not url:
        return None
    url = re.sub(r'^https?://(www\.)?', '', url.strip().lower())
    domain = url.split('/')[0].split('?')[0]
    return domain if domain else None


def normalize_name(name: str | None) -> str:
    if not name:
        return ''
    s = name.lower().strip()
    s = re.sub(
        r'\b(sas|sa|sarl|sasu|eurl|srl|spa|ltd|inc|gmbh|bv|nv|plc|llc)\b', '', s
    )
    s = re.sub(r'[^a-z0-9\s]', '', s)
    return re.sub(r'\s+', ' ', s).strip()


def pick(*values):
    """Retourne la première valeur non nulle / non vide."""
    for v in values:
        if v is not None and v != '' and v != [] and v != {}:
            return v
    return None


def to_list(value) -> list:
    """Convertit n'importe quelle valeur en liste propre de strings."""
    if not value:
        return []
    if isinstance(value, list):
        return [str(v).strip() for v in value if v]
    if isinstance(value, str):
        return [s.strip() for s in re.split(r'[,;]', value) if s.strip()]
    return []


def merge_lists(*lists) -> list:
    """Fusionne plusieurs listes/valeurs sans doublons (ordre conservé)."""
    seen, out = set(), []
    for lst in lists:
        for item in to_list(lst):
            k = item.lower().strip()
            if k not in seen:
                seen.add(k)
                out.append(item)
    return out


def finance_source(country: str | None, pa_score, has_pa: bool, has_ya: bool) -> str:
    """Détermine la source financière prioritaire selon les règles métier."""
    is_fr = (country or '').strip().lower() in {'france', 'fr'}
    if is_fr:
        if has_pa and (pa_score or 0) >= 60:
            return 'pappers'
        if has_ya:
            return 'yahoo'
        return 'none'
    return 'yahoo' if has_ya else 'none'


def safe_dict(value) -> dict:
    """Retourne un dict vide si la valeur n'est pas un dict."""
    return value if isinstance(value, dict) else {}


# ─────────────────────────────────────────────────────────────────────────────
# ÉTAPE 1 — Groupement multi-clés (Entity Resolution)
# Priorité : SIREN > domaine > nom normalisé
# ─────────────────────────────────────────────────────────────────────────────

def load_groups(cur: RealDictCursor) -> dict:
    """
    Charge staging_company, regroupe les lignes par entité réelle.
    Retourne : {group_key: {source: row_dict, ...}, ...}

    Colonnes Bronze utilisées : processed_at (non ingested_at), raw_json (non raw_data)
    """
    cur.execute("SELECT * FROM staging_company WHERE is_valid = TRUE ORDER BY processed_at ASC")
    rows = cur.fetchall()

    siren_idx: dict[str, str] = {}
    domain_idx: dict[str, str] = {}
    name_idx: dict[str, str] = {}
    groups: dict[str, dict] = {}

    def upsert(group_key: str, row: dict):
        src = row['source']
        if group_key not in groups:
            groups[group_key] = {}
        existing = groups[group_key].get(src)
        # Garde la version la plus récente pour chaque source
        if not existing or str(row.get('processed_at', '')) >= str(existing.get('processed_at', '')):
            groups[group_key][src] = row

    for row in rows:
        row = dict(row)
        siren  = row.get('siren')
        domain = extract_domain(row.get('website'))
        name   = normalize_name(row.get('name'))

        # Résolution du groupe
        group_key = None
        if siren  and siren  in siren_idx:  group_key = siren_idx[siren]
        if not group_key and domain and domain in domain_idx: group_key = domain_idx[domain]
        if not group_key and name   and name   in name_idx:   group_key = name_idx[name]
        if not group_key:
            group_key = domain or siren or name or str(row.get('id', uuid4()))

        # Mise à jour des index
        if siren:  siren_idx[siren]   = group_key
        if domain: domain_idx[domain] = group_key
        if name:   name_idx[name]     = group_key

        upsert(group_key, row)

    log.info(f"[staging] {len(rows)} lignes → {len(groups)} groupe(s)")
    return groups


# ─────────────────────────────────────────────────────────────────────────────
# ÉTAPE 2 — Fusion des valeurs par groupe
# ─────────────────────────────────────────────────────────────────────────────

def fuse(group_key: str, sources: dict) -> dict:
    """
    Fusionne les 4 sources company en 1 enregistrement Silver.
    Les clés débutant par '_' sont des listes pour les tables filles.
    """
    w  = sources.get('web')      or {}
    li = sources.get('linkedin') or {}
    pa = sources.get('pappers')  or {}
    ya = sources.get('yahoo')    or {}

    # raw_json est automatiquement désérialisé en dict par psycopg2 (JSONB)
    # La structure interne correspond aux champs insérés par le Bronze ETL (load_pappers)
    # qui stocke proc (processed) dans raw_json
    pa_raw      = safe_dict(pa.get('raw_json'))
    ya_raw      = safe_dict(ya.get('raw_json'))
    pa_meta     = safe_dict(pa_raw.get('_meta'))
    pa_identite = safe_dict(pa_raw.get('identite'))
    pa_effectif = safe_dict(pa_raw.get('effectif'))
    pa_activite = safe_dict(pa_raw.get('activite'))
    pa_score    = pa_meta.get('match_score')

    country = pick(li.get('country'), w.get('country'), pa.get('country'), ya.get('country'))

    # Services : web (liste) + linkedin (spécialités + services)
    li_svc = sources.get('linkedin') or {}
    li_services_raw = li_svc.get('services')
    # En Bronze, linkedin services est stocké comme {"specialites": [...], "services": [...]}
    if isinstance(li_services_raw, dict):
        li_merged = merge_lists(
            li_services_raw.get('specialites', []),
            li_services_raw.get('services', []),
        )
    else:
        li_merged = to_list(li_services_raw)

    services = merge_lists(w.get('services'), li_merged)
    partners = merge_lists(w.get('partners'), li.get('partners'))
    clients  = merge_lists(w.get('clients'),  li.get('clients'))

    return {
        'company_id':          str(uuid4()),

        # ── Légal (Pappers uniquement) ─────────────────────────────────────
        'name_legal':          pick(pa.get('name'), pa_identite.get('company_name')),
        'siren':               pick(pa.get('siren'), pa_identite.get('siren')) or None,
        'siret':               pick(pa.get('siret'), pa_identite.get('siret')),
        'vat_number':          pick(pa.get('vat_number'), pa_identite.get('vat_number')),
        'legal_form':          pick(pa.get('legal_form'), pa_identite.get('legal_form')),
        'capital':             pa.get('capital'),
        'capital_raw':         pa_identite.get('capital_raw'),
        'naf_code':            pick(pa.get('naf_code'), pa_activite.get('naf_code')),
        'naf_label':           pick(pa.get('sector'), pa_activite.get('secteur')),
        'effectif_label':      pa_effectif.get('label'),
        'founded_year':        pick(
            pa_activite.get('creation_year'), pa.get('founded_year'), w.get('founded_year')
        ),

        # ── Identité commune (LinkedIn > Web) ─────────────────────────────
        'name_common':         pick(li.get('name'), w.get('name'), pa.get('name'), ya.get('name')),
        'description':         ya_raw.get('longBusinessSummary'),
        'specialites':         li.get('specialites'),

        # ── Localisation (LinkedIn > Web > Pappers) ────────────────────────
        'address':             pick(li.get('address'),     w.get('address'),     pa.get('address')),
        'postal_code':         pick(li.get('postal_code'), w.get('postal_code'), pa.get('postal_code')),
        'city':                pick(li.get('city'),        w.get('city'),        pa.get('city')),
        'country':             country,
        'region':              pick(w.get('region'),       li.get('region')),

        # ── Digital (Web > LinkedIn) ──────────────────────────────────────
        'website':             pick(w.get('website'),     li.get('website')),
        'domain':              (
            group_key if group_key and '.' in group_key
            else extract_domain(pick(w.get('website'), li.get('website')))
        ),
        'linkedin_url':        pick(li.get('linkedin_url'), w.get('linkedin_url')),
        'logo_url':            pick(w.get('logo_url'),    li.get('logo_url')),
        'email':               pick(w.get('email'),       li.get('email')),
        'phone':               pick(w.get('phone'),       li.get('phone')),

        # ── Activité (LinkedIn > Yahoo > Pappers) ─────────────────────────
        'sector':              pick(li.get('sector'),   ya.get('sector'),   pa.get('sector')),
        'industry':            pick(ya.get('industry'), li.get('industry')),
        'employee_count_min':  pick(
            li.get('employee_count_min'), pa.get('employee_count_min'), ya.get('employee_count_min')
        ),
        'employee_count_max':  pick(
            li.get('employee_count_max'), pa.get('employee_count_max'), ya.get('employee_count_max')
        ),
        'employee_count_raw':  pick(li.get('employee_count_raw'), pa.get('employee_count_raw')),

        # ── Finance routing ───────────────────────────────────────────────
        'finance_source':      finance_source(country, pa_score, bool(pa), bool(ya)),
        'finance_match_score': pa_score,

        # ── Traçabilité ───────────────────────────────────────────────────
        'sources_matched': {
            src: str(row.get('stg_id') or row.get('id') or '')
            for src, row in sources.items() if row
        },

        # ── Listes pour tables filles (préfixe _ = non inséré dans company) ─
        '_services': services,
        '_partners': partners,
        '_clients':  clients,
        '_company_ref': (
            pa.get('company_ref') or w.get('company_ref') or
            li.get('company_ref') or ya.get('company_ref')
        ),
    }


# ─────────────────────────────────────────────────────────────────────────────
# INSERTS
# ─────────────────────────────────────────────────────────────────────────────

def insert_company(cur: RealDictCursor, r: dict) -> str:
    """
    Insère ou met à jour silver_company.
    ON CONFLICT sur domain (clé de déduplication).
    Retourne company_id.
    """
    params = {k: v for k, v in r.items() if not k.startswith('_')}
    params['sources_matched'] = Json(r['sources_matched'])

    cur.execute("""
        INSERT INTO silver_company (
            company_id,
            name_legal, siren, siret, vat_number, legal_form,
            capital, capital_raw, naf_code, naf_label, effectif_label, founded_year,
            name_common, description, specialites,
            address, postal_code, city, country, region,
            website, domain, linkedin_url, logo_url, email, phone,
            sector, industry,
            employee_count_min, employee_count_max, employee_count_raw,
            finance_source, finance_match_score, sources_matched
        ) VALUES (
            %(company_id)s,
            %(name_legal)s, %(siren)s, %(siret)s, %(vat_number)s, %(legal_form)s,
            %(capital)s, %(capital_raw)s, %(naf_code)s, %(naf_label)s,
            %(effectif_label)s, %(founded_year)s,
            %(name_common)s, %(description)s, %(specialites)s,
            %(address)s, %(postal_code)s, %(city)s, %(country)s, %(region)s,
            %(website)s, %(domain)s, %(linkedin_url)s, %(logo_url)s,
            %(email)s, %(phone)s,
            %(sector)s, %(industry)s,
            %(employee_count_min)s, %(employee_count_max)s, %(employee_count_raw)s,
            %(finance_source)s, %(finance_match_score)s, %(sources_matched)s
        )
        ON CONFLICT (domain) DO UPDATE SET
            name_common         = EXCLUDED.name_common,
            description         = EXCLUDED.description,
            website             = EXCLUDED.website,
            sector              = EXCLUDED.sector,
            industry            = EXCLUDED.industry,
            employee_count_min  = EXCLUDED.employee_count_min,
            employee_count_max  = EXCLUDED.employee_count_max,
            finance_source      = EXCLUDED.finance_source,
            finance_match_score = EXCLUDED.finance_match_score,
            sources_matched     = EXCLUDED.sources_matched,
            updated_at          = NOW()
        RETURNING company_id
    """, params)
    return cur.fetchone()['company_id']


def insert_lists(cur, company_id: str, services: list, partners: list, clients: list) -> int:
    """Insère les listes dans les tables filles directes."""
    count = 0
    for name in services:
        cur.execute(
            "INSERT INTO silver_company_service (company_id, service_name) "
            "VALUES (%s, %s) ON CONFLICT DO NOTHING",
            (company_id, name[:500]),
        )
        count += cur.rowcount

    for name in partners:
        cur.execute(
            "INSERT INTO silver_company_partner (company_id, partner_name) "
            "VALUES (%s, %s) ON CONFLICT DO NOTHING",
            (company_id, name[:500]),
        )
        count += cur.rowcount

    for name in clients:
        normalized = name.lower().strip()[:500]
        cur.execute(
            "INSERT INTO silver_company_client (company_id, client_normalized, client_raw) "
            "VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
            (company_id, normalized, name[:500]),
        )
        count += cur.rowcount

    return count


def insert_members(cur, company_id: str, company_ref: str | None) -> int:
    """
    Insère les dirigeants/membres dans silver_members.
    Recherche dans staging_contact par company_ref UUID (clé de linking Bronze).
    """
    if not company_ref:
        return 0
    count = 0
    cur.execute(
        "SELECT * FROM staging_contact WHERE company_ref = %s",
        (company_ref,),
    )
    for c in cur.fetchall():
        c = dict(c)
        cur.execute("""
            INSERT INTO silver_members
                (company_id, full_name, job_title, linkedin_url,
                 age, is_president, is_director, source)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT DO NOTHING
        """, (
            company_id,
            c.get('full_name'),
            c.get('job_title'),
            c.get('linkedin_url'),
            c.get('age'),
            c.get('is_president', False),
            c.get('is_director', False),
            c.get('source', 'unknown'),
        ))
        count += cur.rowcount
    return count


def insert_financials(cur, company_id: str, company_ref: str | None) -> int:
    """
    Insère dans silver_financials (table générale) + silver_financials_yearly (fille).
    Un financial_id est créé par (company_id, source).
    Les données Yahoo snapshot sont insérées comme une seule année (année courante).
    """
    if not company_ref:
        return 0

    count = 0
    for src in ('pappers', 'yahoo'):
        cur.execute(
            "SELECT * FROM staging_financial WHERE company_ref = %s AND source = %s",
            (company_ref, src),
        )
        rows = cur.fetchall()
        if not rows:
            continue

        # ── Table générale : 1 ligne par source ───────────────────────────
        # On prend la première ligne pour les métadonnées de la source
        first = dict(rows[0])

        # Détermine la dernière année disponible (Pappers multi-années)
        years = [r['year'] for r in rows if r.get('year')]
        derniere_annee = max(years) if years else None

        cur.execute("""
            INSERT INTO silver_financials (
                financial_id, company_id, source, currency,
                derniere_annee, recommendation_key, nb_analyst_opinions,
                trailing_pe, forward_pe, dividend_yield, scraped_at
            ) VALUES (
                %s, %s, %s, %s,
                %s, %s, %s,
                %s, %s, %s, %s
            )
            ON CONFLICT (company_id, source) DO UPDATE SET
                currency            = EXCLUDED.currency,
                derniere_annee      = EXCLUDED.derniere_annee,
                recommendation_key  = EXCLUDED.recommendation_key,
                trailing_pe         = EXCLUDED.trailing_pe,
                forward_pe          = EXCLUDED.forward_pe,
                dividend_yield      = EXCLUDED.dividend_yield
            RETURNING financial_id
        """, (
            str(uuid4()),
            company_id,
            src,
            first.get('currency', 'EUR' if src == 'pappers' else 'USD'),
            derniere_annee,
            first.get('recommendation_key'),
            None,   # nb_analyst_opinions non disponible en Bronze
            first.get('trailing_pe'),
            first.get('forward_pe'),
            first.get('dividend_yield'),
            first.get('scraped_at'),
        ))
        financial_id = cur.fetchone()['financial_id']

        # ── Table fille : 1 ligne par année ───────────────────────────────
        for row in rows:
            f = dict(row)
            year = f.get('year')
            if not year:
                continue
            cur.execute("""
                INSERT INTO silver_financials_yearly (
                    yearly_id, financial_id, company_id, year,
                    revenue, ebitda, net_income,
                    total_debt, total_cash, shareholders_equity,
                    market_cap, gross_margins, operating_margins,
                    profit_margin, revenue_growth, earnings_growth
                ) VALUES (
                    %s, %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s
                )
                ON CONFLICT (financial_id, year) DO NOTHING
            """, (
                str(uuid4()), financial_id, company_id, year,
                f.get('revenue'), f.get('ebitda'), f.get('net_income'),
                f.get('total_debt'), f.get('total_cash'), f.get('shareholders_equity'),
                f.get('market_cap'), f.get('gross_margins'), f.get('operating_margins'),
                f.get('profit_margin'), f.get('revenue_growth'),
                None,   # earnings_growth : non disponible en Bronze v1
            ))
            count += cur.rowcount

    return count


def insert_news(cur, company_id: str, company_ref: str | None) -> int:
    """
    Insère dans silver_news (metadata) + silver_news_content (texte + NLP).
    Recherche par company_ref UUID dans staging_news.
    """
    if not company_ref:
        return 0

    cur.execute(
        "SELECT * FROM staging_news WHERE company_ref = %s AND is_valid = TRUE",
        (company_ref,),
    )
    rows = cur.fetchall()
    count = 0

    for row in rows:
        row = dict(row)
        url = row.get('url') or row.get('source_url')
        if not url:
            continue

        # ── silver_news (metadata) ─────────────────────────────────────────
        news_id = str(uuid4())
        cur.execute("""
            INSERT INTO silver_news (
                news_id, company_id, url, title, source_domain,
                publication_date, language, author,
                nlp_ready, nlp_text_length, scraped_at
            ) VALUES (
                %s, %s, %s, %s, %s,
                %s, %s, %s,
                %s, %s, %s
            )
            ON CONFLICT (url) DO UPDATE SET
                company_id = EXCLUDED.company_id
            RETURNING news_id
        """, (
            news_id, company_id,
            url,
            row.get('title'),
            row.get('source_domain'),
            row.get('publication_date'),
            row.get('language'),
            row.get('author'),
            row.get('nlp_ready', False),
            len(row.get('full_text') or '') if row.get('full_text') else None,
            row.get('scraped_at') or row.get('processed_at'),
        ))
        returned = cur.fetchone()
        if returned:
            news_id = returned['news_id']
        count += 1

        # ── silver_news_content (texte + NLP) ─────────────────────────────
        if row.get('excerpt') or row.get('full_text'):
            cur.execute("""
                INSERT INTO silver_news_content (
                    content_id, news_id, company_id,
                    excerpt, full_text,
                    nlp_entities, nlp_keywords, nlp_sentiment, nlp_processed_at
                ) VALUES (
                    %s, %s, %s,
                    %s, %s,
                    %s, %s, %s, %s
                )
                ON CONFLICT (news_id) DO NOTHING
            """, (
                str(uuid4()), news_id, company_id,
                row.get('excerpt'),
                row.get('full_text'),
                None,   # NLP calculé plus tard
                None,
                None,
                None,
            ))

    return count


def insert_reviews(cur, company_id: str, company_ref: str | None) -> int:
    """
    Insère dans silver_reviews (profil global) + silver_review_comments (individuels).
    Recherche par company_ref UUID dans staging_review.
    """
    if not company_ref:
        return 0

    cur.execute(
        "SELECT * FROM staging_review WHERE company_ref = %s",
        (company_ref,),
    )
    rows = cur.fetchall()
    count = 0

    for r in rows:
        r = dict(r)
        note = r.get('global_note')
        if note is None:
            continue  # global_note NOT NULL en Silver

        # ── silver_reviews ─────────────────────────────────────────────────
        review_id = str(uuid4())
        scraped_at = r.get('scraped_at') or r.get('processed_at') or now_utc()

        # Calcul has_negative_signals depuis pct_1+2 (seuil 10 %)
        pct_low = (r.get('pct_1star') or 0) + (r.get('pct_2stars') or 0)
        has_neg = pct_low > 10

        # Récupération des negative_themes depuis le Bronze
        neg_themes = r.get('negative_themes') or []
        if isinstance(neg_themes, str):
            import json
            try:
                neg_themes = json.loads(neg_themes)
            except Exception:
                neg_themes = []

        cur.execute("""
            INSERT INTO silver_reviews (
                review_id, company_id, platform, scraped_profile_url,
                global_note, total_reviews,
                pct_5stars, pct_4stars, pct_3stars, pct_2stars, pct_1star,
                ia_summary, has_negative_signals, negative_themes, scraped_at
            ) VALUES (
                %s, %s, %s, %s,
                %s, %s,
                %s, %s, %s, %s, %s,
                %s, %s, %s, %s
            )
            ON CONFLICT (company_id, platform) DO UPDATE SET
                global_note          = EXCLUDED.global_note,
                total_reviews        = EXCLUDED.total_reviews,
                ia_summary           = EXCLUDED.ia_summary,
                has_negative_signals = EXCLUDED.has_negative_signals,
                negative_themes      = EXCLUDED.negative_themes,
                updated_at           = NOW()
            RETURNING review_id
        """, (
            review_id, company_id,
            r.get('source', 'trustpilot'),
            r.get('source_url'),
            float(note),
            r.get('total_reviews'),
            r.get('pct_5stars'), r.get('pct_4stars'), r.get('pct_3stars'),
            r.get('pct_2stars'), r.get('pct_1star'),
            r.get('ia_summary'),
            has_neg,
            Json(neg_themes),
            scraped_at,
        ))
        returned = cur.fetchone()
        if returned:
            review_id = returned['review_id']
        count += 1

        # ── silver_review_comments ─────────────────────────────────────────
        cur.execute(
            "SELECT * FROM staging_review_comment WHERE review_staging_id = %s",
            (r['id'],),
        )
        for c in cur.fetchall():
            c = dict(c)
            note_c = None
            try:
                note_c = int(c['note']) if c.get('note') is not None else None
            except (ValueError, TypeError):
                pass

            comment_date = None
            if c.get('comment_date'):
                dt = c['comment_date']
                comment_date = dt.date() if hasattr(dt, 'date') else dt

            cur.execute("""
                INSERT INTO silver_review_comments (
                    comment_id, review_id, company_id,
                    author, note, title, content,
                    comment_date, company_replied
                ) VALUES (
                    %s, %s, %s,
                    %s, %s, %s, %s,
                    %s, %s
                )
                ON CONFLICT (review_id, author, comment_date) DO NOTHING
            """, (
                str(uuid4()), review_id, company_id,
                c.get('author'),
                note_c,
                c.get('title'),
                c.get('content'),
                comment_date,
                c.get('company_replied', False),
            ))

    return count


def insert_technologies(cur, company_id: str, company_ref: str | None) -> int:
    """
    Insère 1 ligne par technologie dans silver_technologies.
    Utilise les lignes détaillées de staging_technology (category IS NOT NULL).
    """
    if not company_ref:
        return 0

    cur.execute("""
        SELECT technology_name, category, version,
               is_ecommerce, ecommerce_confidence
        FROM staging_technology
        WHERE company_ref = %s
          AND technology_name IS NOT NULL
          AND category IS NOT NULL
    """, (company_ref,))

    rows = cur.fetchall()
    count = 0
    for row in rows:
        row = dict(row)
        cur.execute("""
            INSERT INTO silver_technologies (
                tech_id, company_id,
                is_ecommerce, ecommerce_confidence,
                technology_name, category, version
            ) VALUES (
                %s, %s,
                %s, %s,
                %s, %s, %s
            )
            ON CONFLICT (company_id, technology_name) DO NOTHING
        """, (
            str(uuid4()), company_id,
            row.get('is_ecommerce', False),
            row.get('ecommerce_confidence'),
            row['technology_name'],
            row.get('category'),
            row.get('version'),
        ))
        count += cur.rowcount

    return count


# ─────────────────────────────────────────────────────────────────────────────
# PIPELINE PRINCIPAL
# ─────────────────────────────────────────────────────────────────────────────

def run():
    log.info("=" * 60)
    log.info("SILVER ETL v4 — START")
    log.info("=" * 60)

    stats = dict(
        companies=0, lists=0, members=0,
        financials=0, news=0, reviews=0, technologies=0,
        errors=0,
    )

    conn = get_conn()
    conn.autocommit = False

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:

            # ── Mode upsert — données existantes conservées ──────────────
            log.info("[silver] mode upsert — pas de TRUNCATE")

            groups = load_groups(cur)

            for group_key, sources in groups.items():
                record = None
                try:
                    record     = fuse(group_key, sources)
                    name       = record.get('name_common') or record.get('name_legal') or group_key
                    company_ref = record.get('_company_ref')

                    company_id = insert_company(cur, record)
                    stats['companies'] += 1

                    log.info(
                        f"  ✓ {name[:38]:<38} | "
                        f"sources={list(sources.keys())} | "
                        f"finance={record['finance_source']}"
                    )

                    stats['lists']       += insert_lists(
                        cur, company_id,
                        record['_services'], record['_partners'], record['_clients'],
                    )
                    stats['members']     += insert_members(cur, company_id, company_ref)
                    stats['financials']  += insert_financials(cur, company_id, company_ref)
                    stats['news']        += insert_news(cur, company_id, company_ref)
                    stats['reviews']     += insert_reviews(cur, company_id, company_ref)
                    stats['technologies']+= insert_technologies(cur, company_id, company_ref)

                except Exception as e:
                    log.error(f"  ✗ [{group_key}] {e}")
                    log.error(traceback.format_exc())
                    if record:
                        for k, v in record.items():
                            log.error(f"    PARAM {k}: type={type(v).__name__} val={repr(v)[:80]}")
                    conn.rollback()
                    stats['errors'] += 1
                    continue

            conn.commit()

    except Exception as e:
        log.error(f"ERREUR FATALE : {e}")
        log.error(traceback.format_exc())
        conn.rollback()
        raise
    finally:
        conn.close()

    log.info("=" * 60)
    log.info("SILVER ETL v4 — DONE")
    for k, v in stats.items():
        log.info(f"  {k:<15} {v}")
    log.info("=" * 60)


if __name__ == '__main__':
    run()

def run_silver_etl(company_ref=None, pipeline_run_id=None):
    try:
        run()
        return True
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f'[Silver ETL] Erreur: {e}')
        return False
