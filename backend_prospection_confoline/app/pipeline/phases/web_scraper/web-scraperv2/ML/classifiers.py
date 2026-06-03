"""
ml/classifiers.py — ML Classifier universel pour Pipeline B2B
==============================================================
ARCHITECTURE :
  3 classifieurs légers (scikit-learn) entraînés sur données synthétiques.
  S'améliorent automatiquement au fil des runs via feedback loop.

  1. ServiceClassifier  — real_service / noise / navigation
  2. EntityClassifier   — client / partner / competitor / noise
  3. ContactValidator   — real / fake / placeholder

INTÉGRATION dans Pipeline2.py :
  from ml.classifiers import validate_with_ml
  final = validate_with_ml(final, logger=logger)

AUTO-APPRENTISSAGE :
  - Chaque run sauvegarde les prédictions dans ml/data/predictions.jsonl
  - Re-entraînement via : python ml/classifiers.py --retrain
"""

import re
import json
import logging
import pickle
from pathlib import Path

logger = logging.getLogger(__name__)

# ── Chemins ───────────────────────────────────────────────────────────────────
ML_DIR       = Path(__file__).parent
DATA_DIR     = ML_DIR / "data"
MODELS_DIR   = ML_DIR / "models"
PRED_FILE    = DATA_DIR / "predictions.jsonl"

DATA_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)


# ══════════════════════════════════════════════════════════════════════════════
# DATASET SYNTHÉTIQUE — génère les données d'entraînement initiales
# ══════════════════════════════════════════════════════════════════════════════

def _build_service_dataset() -> tuple[list[str], list[str]]:
    """Dataset services : real_service vs noise vs navigation."""
    real = [
        "Collateral management", "Cloud Native Architecture", "Cybersecurity",
        "Digital Transformation Consulting", "Data & AI", "DevOps",
        "Software Engineering", "Systems Integration", "ERP Consulting",
        "Managed Services", "Post Trade Settlement", "Insurance Software",
        "Capital Markets", "Asset Servicing", "API Development",
        "Machine Learning", "Business Intelligence", "SAP Consulting",
        "ServiceNow", "Infrastructure Management", "Agile Coaching",
        "Test Automation", "Embedded Systems", "Mission Critical Software",
        "Cybersécurité", "Ingénierie logicielle", "Services managés",
        "Transformation digitale", "Intelligence Artificielle", "Cloud",
        "Conseil en stratégie", "Intégration de systèmes", "Audit IT",
        "Gestion de projet", "Architecture logicielle", "IoT",
        "Blockchain", "RPA", "Low-code development", "Data Engineering",
        "MLOps", "FinTech Solutions", "RegTech", "InsurTech",
        "Digital Experience", "Workplace productivity", "Connectivity",
        "Simulation", "Supervision industrielle", "DO-178C",
    ]
    noise = [
        "Cookies nécessaires", "Cookies statistiques", "Cookies tiers",
        "Gérer le consentement", "Accept all cookies", "Privacy Policy",
        "Cookie Policy", "Terms of Service", "Legal Notice",
        "All rights reserved", "Follow us", "Newsletter",
        "Subscribe", "Login", "Sign up", "Register",
        "Skip to main content", "Toggle menu", "Hamburger",
        "Read more", "Learn more", "Voir plus", "En savoir plus",
        "Click here", "Contact us", "Cliquez ici", "Découvrir",
        "Home", "Accueil", "Back to top", "Previous", "Next",
        "Personalised advertising and content", "Store and/or access information",
        "Precise geolocation data", "identification through device scanning",
        "audience research and services development",
        "advertising and content measurement",
        "Axeptio consent", "Plateforme de Gestion du Consentement",
        "Personnalisez vos Options", "Cookies on your computer",
    ]
    X = real + noise
    y = ["real_service"] * len(real) + ["noise"] * len(noise)
    return X, y


def _build_entity_dataset() -> tuple[list[str], list[str]]:
    """Dataset entités : client / partner / noise."""
    clients = [
        "Airbus", "Dassault", "Total", "BNP Paribas", "Société Générale",
        "AXA", "Allianz", "Zurich", "Suravenir", "Cardif",
        "Natixis", "Caceis", "Nordea", "State Street", "Bank of England",
        "MBDA", "Naval Group", "Nexter", "NATO", "Ministère des Armées",
        "Accor", "Veolia", "Kier Group", "Salvation Army", "Super Bock",
        "La Parisienne", "Assurone", "Ageas", "Northern Trust",
        "FN Herstal", "Ministère de l'Intérieur",# Noms courts minuscules = clients valides (logos carousel)
        "bnp", "axa", "ing", "hsbc", "ubs", "kbc", "dws",
        "natixis", "amundi", "aviva", "uniqa", "mapfre",
    ]
    partners = [
        "Google Cloud", "Microsoft", "AWS", "Amazon Web Services",
        "ServiceNow", "Atlassian", "Databricks", "MuleSoft",
        "Outsystems", "Snowflake", "Salesforce", "Oracle", "SAP",
        "IBM", "VMware", "Cisco", "Nutanix", "Veeam", "Fortinet",
        "SentinelOne", "Azure", "Google", "Apple", "Meta",
        "Kubernetes", "Docker", "Terraform", "Ansible", "GitHub",
    ]
    noise = [
        "pastille nutanix", "pastille fortinet", "pastille veeam",
        "general", "national", "france", "one bank", "group",
        "bank", "insurance", "the", "and", "logo", "icon",
        "Whitepaper", "Report", "Playbook", "Guide", "Blog",
        "Read more", "Case Study", "Press Release", "Brochure",
        "optimization", "collateral", "servicing", "end-to-end",
        "digital transformation", "AI-Driven", "cloud-native",
        # Artefacts HTML/CSS carousel
        "pastille nutanix", "pastille fortinet", "pastille veeam",
        "pastille ibm", "pastille cisco", "pastille microsoft",
        "pastille google", "pastille aws", "pastille oracle",
        # Artefacts CSS "WEB Color Name"
        "WEB Black La French Tech", "WEB Noir Scalapay", "WEB blanc Backmarket",
        "WEB Black France Digitale", "WEB Noir Kalios", "WEB Black Capsens",
        "caroussel luko", "carousel item", "WEB noir trop beau pour partir",
        "WEB à pois noirs", "WEB Ruche Noire", "WEB Black PNY",
        "Activateur France Num", "slider item", "logo client",
    ]
    X = clients + partners + noise
    y = (["client"]  * len(clients) +
         ["partner"] * len(partners) +
         ["noise"]   * len(noise))
    return X, y


def _build_contact_dataset() -> tuple[list[str], list[str]]:
    """Dataset contacts : real / fake / placeholder."""
    real_emails = [
        "contact@vermeg.com", "info@soprasteria.com", "hello@wavestone.com",
        "sales@devoteam.com", "communication@vermeg.com", "rh@aubay.com",
        "direction@extia.fr", "commercial@scalian.com", "info@claranet.com",
    ]
    fake_emails = [
        "jane.smith@xxx.com", "nom@example.com", "user@domain.com",
        "test@test.com", "email@email.com", "john@xxx.com",
        "contact@example.com", "info@domain.com",
    ]
    real_phones = [
        "+33 1 41 49 48 48", "+216 71 160 600", "+44 20 7242 0000",
        "+1 212 555 0100", "+49 89 12345678", "01 41 49 48 48",
    ]
    fake_phones = [
        "0123456789", "1234567890", "0000000000", "9999999999",
        "+33 00 00 00 00", "00 00 00 00 00",
    ]
    X = real_emails + fake_emails + real_phones + fake_phones
    y = (["real"] * len(real_emails) +
         ["fake"] * len(fake_emails) +
         ["real"] * len(real_phones) +
         ["fake"] * len(fake_phones))
    return X, y


# ══════════════════════════════════════════════════════════════════════════════
# FEATURE EXTRACTION — transforme une string en vecteur de features
# ══════════════════════════════════════════════════════════════════════════════

def _features(text: str) -> dict:
    """
    Extrait des features numériques depuis une string.
    Utilisé par tous les classifieurs.
    """
    t      = text.strip()
    t_low  = t.lower()
    words  = t.split()
    digits = re.sub(r'\D', '', t)
    
    return {
        "length":          len(t),
        "word_count":      len(words),
        "digit_ratio":     len(digits) / max(len(t), 1),
        "upper_ratio":     sum(1 for c in t if c.isupper()) / max(len(t), 1),
        "has_at":          int('@' in t),
        "has_http":        int('http' in t_low),
        "has_cookie":      int('cookie' in t_low),
        "has_consent":     int('consent' in t_low or 'consentement' in t_low),
        "has_privacy":     int('privacy' in t_low or 'confidentialit' in t_low),
        "has_nav":         int(any(w in t_low for w in ['home', 'accueil', 'menu', 'toggle', 'skip'])),
        "has_cta":         int(any(w in t_low for w in ['click', 'cliquez', 'voir plus', 'read more', 'learn more'])),
        "has_tech":        int(any(w in t_low for w in ['aws', 'azure', 'google cloud', 'microsoft', 'salesforce', 'sap', 'oracle', 'ibm'])),
        "has_year":        int(bool(re.search(r'\b(19|20)\d{2}\b', t))),
        "has_phone_fmt":   int(bool(re.search(r'\+\d{1,3}[\s\d]{7,}', t))),
        "has_fake_domain": int(any(d in t_low for d in ['xxx.com', 'example.com', 'domain.com', 'test.com'])),
        "starts_upper":     int(bool(t) and t[0].isupper()),
        "is_known_company": int(bool(re.search(r'\b(bank|group|assur|finance|capital|insurance|solutions?|services?|tech|digital|consulting|systems?)\b', t, re.IGNORECASE))),
        "single_word":      int(len(words) == 1 and len(t) > 3),
        "looks_like_name":  int(bool(re.match(r'^[A-Za-z][a-z]+[A-Z]?', t)) and len(words) <= 3),
        "all_caps_word":   int(any(w.isupper() and len(w) > 2 for w in words)),
        "has_accent":      int(bool(re.search(r'[àâäéèêëîïôöùûüç]', t, re.IGNORECASE))),
        "digit_uniformity":len(set(digits)) if digits else 10,
        "pastille":        int('pastille' in t_low),
        "ends_hover":      int(t_low.endswith('hover')),
        "starts_pastille": int(t_low.startswith("pastille")),

    }


def _dict_to_vector(features: dict) -> list:
    """Convertit le dict de features en liste ordonnée."""
    KEYS = [
        "length", "word_count", "digit_ratio", "upper_ratio",
        "has_at", "has_http", "has_cookie", "has_consent", "has_privacy",
        "has_nav", "has_cta", "has_tech", "has_year", "has_phone_fmt",
        "has_fake_domain", "starts_upper", "all_caps_word", "has_accent",
        "digit_uniformity", "pastille", "ends_hover","pastille", "ends_hover", "starts_pastille"
    ]
    return [features.get(k, 0) for k in KEYS]


# ══════════════════════════════════════════════════════════════════════════════
# MODÈLES — entraînement et sauvegarde
# ══════════════════════════════════════════════════════════════════════════════

def _train_model(X_texts: list[str], y_labels: list[str], model_name: str):
    """Entraîne un RandomForest et le sauvegarde."""
    try:
        from sklearn.ensemble import RandomForestClassifier
        from sklearn.preprocessing import LabelEncoder
    except ImportError:
        logger.error("scikit-learn non installé — pip install scikit-learn")
        return None, None

    X = [_dict_to_vector(_features(t)) for t in X_texts]
    le = LabelEncoder()
    y  = le.fit_transform(y_labels)

    clf = RandomForestClassifier(
        n_estimators=100,
        max_depth=8,
        random_state=42,
        class_weight="balanced",
    )
    clf.fit(X, y)

    # Sauvegarde
    model_path = MODELS_DIR / f"{model_name}.pkl"
    le_path    = MODELS_DIR / f"{model_name}_le.pkl"
    with open(model_path, "wb") as f:
        pickle.dump(clf, f)
    with open(le_path, "wb") as f:
        pickle.dump(le, f)

    logger.info(f"  [ML] Modèle '{model_name}' entraîné ({len(X_texts)} exemples) → {model_path}")
    return clf, le


def _load_model(model_name: str):
    """Charge un modèle sauvegardé. Retourne (clf, le) ou (None, None)."""
    model_path = MODELS_DIR / f"{model_name}.pkl"
    le_path    = MODELS_DIR / f"{model_name}_le.pkl"
    if not model_path.exists() or not le_path.exists():
        return None, None
    try:
        with open(model_path, "rb") as f:
            clf = pickle.load(f)
        with open(le_path, "rb") as f:
            le = pickle.load(f)
        return clf, le
    except Exception as e:
        logger.warning(f"  [ML] Chargement modèle '{model_name}' échoué : {e}")
        return None, None


def _predict(clf, le, text: str) -> tuple[str, float]:
    """Prédit le label et retourne (label, confidence)."""
    vec   = [_dict_to_vector(_features(text))]
    proba = clf.predict_proba(vec)[0]
    idx   = proba.argmax()
    return le.inverse_transform([idx])[0], float(proba[idx])


# ══════════════════════════════════════════════════════════════════════════════
# INITIALISATION — charge ou entraîne les modèles au démarrage
# ══════════════════════════════════════════════════════════════════════════════

_models: dict = {}

def _init_models():
    """Charge les modèles existants ou les entraîne depuis le dataset synthétique."""
    global _models

    configs = [
        ("service_clf",  _build_service_dataset),
        ("entity_clf",   _build_entity_dataset),
        ("contact_clf",  _build_contact_dataset),
    ]

    for name, builder in configs:
        clf, le = _load_model(name)
        if clf is None:
            logger.info(f"  [ML] Modèle '{name}' absent — entraînement initial...")
            X, y   = builder()
            clf, le = _train_model(X, y, name)
        else:
            logger.info(f"  [ML] Modèle '{name}' chargé")
        if clf is not None:
            _models[name] = (clf, le)


# ══════════════════════════════════════════════════════════════════════════════
# FONCTION PRINCIPALE — validate_with_ml()
# ══════════════════════════════════════════════════════════════════════════════

def validate_with_ml(company: dict, logger: logging.Logger = None) -> dict:
    log = logger or logging.getLogger(__name__)

    if not _models:
        _init_models()

    if not _models:
        log.warning("  [ML] Aucun modèle disponible — skip")
        return company

    THRESHOLD = 0.90
    predictions_log = []

    # ── 1. Services — filtre noise très confiant uniquement ───────────────
    service_clf, service_le = _models.get("service_clf", (None, None))
    if service_clf and company.get("services"):
        filtered = []
        for s in company["services"]:
            label, conf = _predict(service_clf, service_le, s)
            predictions_log.append({"field": "service", "value": s, "label": label, "conf": conf})
            if label == "noise" and conf >= THRESHOLD:
                log.info(f"  [ML] service supprimé [noise {conf:.0%}] : '{s}'")
            else:
                filtered.append(s)
        company["services"] = filtered or None

    # ── 2. Clients — RÉACTIVÉ avec seuil élevé ──────────────────────────
    entity_clf, entity_le = _models.get("entity_clf", (None, None))
    if entity_clf and company.get("clients"):
        filtered_clients = []
        for c in company["clients"]:
            label, conf = _predict(entity_clf, entity_le, c)
            predictions_log.append({"field": "client", "value": c, "label": label, "conf": conf})
            if label == "noise" and conf >= THRESHOLD:
                log.info(f"  [ML] client supprimé [noise {conf:.0%}] : \'{c}\'")
            else:
                filtered_clients.append(c)
        company["clients"] = filtered_clients or None

    # ── 3. Technologies — DÉSACTIVÉ (mêmes raisons) ──────────────────────
    # Géré par validate_presence() + Ollama

    # ── 4. Email ──────────────────────────────────────────────────────────
    contact_clf, contact_le = _models.get("contact_clf", (None, None))
    if contact_clf and company.get("email"):
        label, conf = _predict(contact_clf, contact_le, company["email"])
        predictions_log.append({"field": "email", "value": company["email"], "label": label, "conf": conf})
        if label == "fake" and conf >= THRESHOLD:
            log.info(f"  [ML] email supprimé [fake {conf:.0%}] : '{company['email']}'")
            company["email"] = None

    # ── 5. Phone ──────────────────────────────────────────────────────────
    if contact_clf and company.get("phone"):
        label, conf = _predict(contact_clf, contact_le, company["phone"])
        predictions_log.append({"field": "phone", "value": company["phone"], "label": label, "conf": conf})
        if label == "fake" and conf >= THRESHOLD:
            log.info(f"  [ML] phone supprimé [fake {conf:.0%}] : '{company['phone']}'")
            company["phone"] = None

    # ── Sauvegarde prédictions pour feedback loop ─────────────────────────
    if predictions_log:
        try:
            with open(PRED_FILE, "a", encoding="utf-8") as f:
                for pred in predictions_log:
                    pred["company"] = company.get("company_name", "unknown")
                    f.write(json.dumps(pred, ensure_ascii=False) + "\n")
        except Exception:
            pass

    log.info(f"  [ML] Validation terminée — {len(predictions_log)} prédictions")
    return company


# ══════════════════════════════════════════════════════════════════════════════
# RE-ENTRAÎNEMENT — depuis predictions.jsonl + corrections manuelles
# ══════════════════════════════════════════════════════════════════════════════

def retrain_from_feedback():
    """
    Re-entraîne les modèles en ajoutant les données réelles collectées.
    Lance via : python ml/classifiers.py --retrain
    """
    if not PRED_FILE.exists():
        logger.info("Pas de données de feedback — entraînement initial seulement")
        _init_models()
        return

    # Charger les prédictions validées (label_corrected = correction humaine)
    service_X, service_y = _build_service_dataset()
    entity_X,  entity_y  = _build_entity_dataset()
    contact_X, contact_y = _build_contact_dataset()

    with open(PRED_FILE, encoding="utf-8") as f:
        for line in f:
            try:
                pred = json.loads(line)
                # Utiliser label_corrected si disponible, sinon label prédit
                label = pred.get("label_corrected") or pred.get("label")
                value = pred.get("value", "")
                field = pred.get("field", "")

                if not value or not label:
                    continue

                if field == "service":
                    service_X.append(value)
                    service_y.append(label)
                elif field in ("client", "partner"):
                    entity_X.append(value)
                    entity_y.append(label)
                elif field in ("email", "phone"):
                    contact_X.append(value)
                    contact_y.append(label)
            except Exception:
                continue

    logger.info(f"Re-entraînement : service={len(service_X)} | entity={len(entity_X)} | contact={len(contact_X)}")
    _train_model(service_X, service_y, "service_clf")
    _train_model(entity_X,  entity_y,  "entity_clf")
    _train_model(contact_X, contact_y, "contact_clf")
    logger.info("Re-entraînement terminé ✓")


# ══════════════════════════════════════════════════════════════════════════════
# CLI — test et re-entraînement
# ══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    import argparse
    logging.basicConfig(level=logging.INFO, format="%(message)s")

    parser = argparse.ArgumentParser(description="ML Classifier — Pipeline B2B")
    parser.add_argument("--retrain", action="store_true", help="Re-entraîner depuis feedback")
    parser.add_argument("--test",    type=str, help="Tester une valeur (ex: 'Cookies nécessaires')")
    parser.add_argument("--field",   type=str, default="service", help="Champ : service / client / contact")
    args = parser.parse_args()

    if args.retrain:
        retrain_from_feedback()

    elif args.test:
        _init_models()
        field_to_model = {
            "service":  "service_clf",
            "client":   "entity_clf",
            "contact":  "contact_clf",
        }
        model_name = field_to_model.get(args.field, "service_clf")
        clf, le    = _models.get(model_name, (None, None))
        if clf:
            label, conf = _predict(clf, le, args.test)
            print(f"Input   : '{args.test}'")
            print(f"Label   : {label}")
            print(f"Conf    : {conf:.1%}")
        else:
            print("Modèle non disponible")

    else:
        # Entraînement initial
        _init_models()
        print(f"Modèles entraînés dans : {MODELS_DIR}")
        print(f"Feedback stocké dans   : {PRED_FILE}")
        print("")
        print("Usage :")
        print("  python ml/classifiers.py --retrain")
        print("  python ml/classifiers.py --test 'Cookies nécessaires' --field service")
        print("  python ml/classifiers.py --test 'Google Cloud' --field client")