"""
navigation/categories.py
========================
Catégories B2B utilisées par llm_scorer.py (Ollama / Mistral).

SCORER_CONFIG supprimé — il référençait l'ancien modèle SentenceTransformer
(paraphrase-multilingual-MiniLM-L12-v2) qui n'est plus utilisé.
Le pipeline utilise exclusivement llm_scorer.py (Ollama).

Catégories actives (7) :
  priority 1 — about      : pays, secteur, taille, année fondation
  priority 2 — team       : dirigeants, personnes clés (CEO, DSI, RSSI...)
  priority 3 — services   : offres, produits, expertises
  priority 4 — clients    : références, cas clients
  priority 5 — contact    : email, phone, linkedin URL dédiés
  priority 6 — technology : stack, infra, cloud
  priority 7 — partners   : certifications éditeurs, partenariats
"""

from dataclasses import dataclass


@dataclass
class Category:
    name:      str
    anchors:   list
    threshold: float = 0.30
    priority:  int   = 5


CATEGORIES = [

    # ── 1. ABOUT ─────────────────────────────────────────────────────────────
    Category(
        name="about",
        priority=1,
        threshold=0.33,
        anchors=[
            "about us", "who we are", "our story", "company overview",
            "our history", "our mission and vision", "our values",
            "company profile", "our group", "our identity",
            "corporate governance", "ownership structure",
            "investor relations", "shareholders", "annual report",
            "qui sommes nous", "a propos de nous", "notre histoire",
            "notre mission", "notre vision", "presentation de l entreprise",
            "notre entreprise", "nos valeurs", "notre groupe",
            "notre societe", "presentation generale", "notre raison d etre",
            "relations investisseurs", "actionnaires", "gouvernance",
            "rapport annuel", "structure du groupe", "organigramme du groupe",
            "gouvernance d entreprise",
            "presentation de la banque", "presentation du groupe bancaire",
            "notre etablissement financier", "historique de la banque",
            "gouvernance de la banque", "organes de gouvernance",
            "presentation du cabinet", "notre cabinet de conseil",
            "notre agence IT", "notre expertise depuis",
            "presentation de l operateur", "notre groupe industriel",
        ]
    ),

    # ── 2. TEAM ──────────────────────────────────────────────────────────────
    Category(
        name="team",
        priority=2,
        threshold=0.33,
        anchors=[
            "our team", "leadership team", "management team",
            "executive team", "executive committee",
            "chief executive officer CEO", "chief information officer CIO",
            "chief technology officer CTO", "chief security officer CISO",
            "chief digital officer CDO", "chief operating officer COO",
            "chief financial officer CFO",
            "IT director", "head of infrastructure", "head of security",
            "VP engineering", "VP technology",
            "founders", "our experts", "key people", "meet the team",
            "join our team", "work with us", "careers",
            "our culture", "meet our people", "why join us",
            "notre equipe", "notre direction", "equipe dirigeante",
            "comite de direction", "comite executif", "fondateurs",
            "direction generale", "directeur general", "PDG", "DG",
            "directeur des systemes d information", "DSI",
            "directeur technique", "directeur informatique",
            "responsable infrastructure", "responsable securite", "RSSI",
            "responsable cybersecurite", "directeur digital",
            "responsable transformation digitale", "directeur cloud",
            "rejoindre notre equipe", "travailler avec nous",
            "la vie dans l entreprise", "notre culture d entreprise",
            "temoignages de nos collaborateurs", "pourquoi nous rejoindre",
            "recrutement", "carrieres", "emploi",
            "le mot du directeur general", "direction de la banque",
            "membres du comite de direction",
            "nos associes", "nos partners", "les co-fondateurs",
            "notre equipe technique", "nos managers",
        ]
    ),

    # ── 3. SERVICES ──────────────────────────────────────────────────────────
    Category(
        name="services",
        priority=3,
        threshold=0.35,
        anchors=[
            "our services", "what we offer", "solutions", "our products",
            "service catalog", "offerings", "expertise", "capabilities",
            "our solutions portfolio",
            "nos services", "nos solutions", "nos offres", "nos produits",
            "catalogue de services", "nos expertises", "nos prestations",
            "domaines d activite", "nos competences", "notre offre",
            "nos metiers",
            "nos offres bancaires", "banque de detail",
            "banque des entreprises", "produits bancaires",
            "credit immobilier", "epargne et placement",
            "financement des entreprises", "gestion de patrimoine",
            "nos produits d assurance", "assurance entreprise",
            "conseil en transformation digitale",
            "integration de systemes", "developpement logiciel sur mesure",
            "managed services", "outsourcing IT", "infogerance",
            "audit informatique",
            "nos forfaits", "offres entreprises", "solutions connectivite",
            "nos produits industriels", "nos solutions industrielles",
        ]
    ),

    # ── 4. CLIENTS ───────────────────────────────────────────────────────────
    Category(
        name="clients",
        priority=4,
        threshold=0.33,
        anchors=[
            "our clients", "our customers", "case studies", "references",
            "success stories", "customer testimonials", "who we work with",
            "portfolio", "they trust us",
            "nos clients", "nos references", "etudes de cas",
            "temoignages", "cas clients", "ils nous font confiance",
            "references clients", "nos realisations",
            "temoignages clients", "avis clients", "nos cas d usage",
            "nos missions", "nos projets realises",
            "clients references", "nos clients grands comptes",
        ]
    ),

    # ── 5. CONTACT ───────────────────────────────────────────────────────────
    Category(
        name="contact",
        priority=5,
        threshold=0.32,
        anchors=[
            "contact us", "get in touch", "reach us",
            "our offices", "office locations", "headquarters",
            "contact form", "our address", "find us",
            "contactez nous", "nous contacter", "prendre contact",
            "formulaire de contact", "nous joindre",
            "nos coordonnees", "nos bureaux", "siege social",
            "adresse du siege", "nos agences", "nos locaux",
            "plan d acces", "comment nous contacter",
            "agences bancaires", "reseau d agences",
            "service client banque", "trouver une agence",
            "demande de devis", "prendre rendez vous",
            "echanger avec nos equipes",
            "service client telecom", "centre d appel",
        ]
    ),

    # ── 6. TECHNOLOGY ────────────────────────────────────────────────────────
    Category(
        name="technology",
        priority=6,
        threshold=0.36,
        anchors=[
            "technology stack", "our technology", "tech stack",
            "infrastructure", "cloud infrastructure", "IT infrastructure",
            "DevOps", "observability", "monitoring", "APM",
            "log management", "network monitoring", "cloud monitoring",
            "cybersecurity", "SIEM", "SOC", "Kubernetes",
            "hybrid cloud", "multi-cloud", "cloud native",
            "digital transformation", "IT modernization",
            "technical expertise", "methodology", "platforms",
            "notre technologie", "stack technique", "nos outils",
            "infrastructure informatique", "infrastructure cloud",
            "ingenierie logicielle", "notre approche DevOps",
            "supervision informatique", "monitoring applicatif",
            "observabilite", "gestion des logs",
            "cybersecurite", "securite informatique", "securite du SI",
            "SOC", "SIEM", "audit de securite", "securite cloud",
            "transformation numerique", "transformation digitale",
            "modernisation du SI", "migration cloud",
            "cloud AWS Azure GCP", "architecture microservices",
            "intelligence artificielle IA", "big data analytics",
            "banque digitale", "open banking", "fintech",
            "infrastructure telecom", "industrie 4.0",
        ]
    ),

    # ── 7. PARTNERS ──────────────────────────────────────────────────────────
    Category(
        name="partners",
        priority=7,
        threshold=0.36,
        anchors=[
            "our partners", "technology partners", "ecosystem",
            "certifications", "partnerships", "alliances",
            "partner network", "certified partner",
            "gold partner", "platinum partner", "awards",
            "nos partenaires", "partenariats", "notre ecosysteme",
            "partenaires technologiques", "nos certifications",
            "nos accreditations", "partenaires strategiques",
            "partenaires editeurs", "certifie microsoft",
            "certifie AWS", "certifie Google Cloud", "certifie Azure",
            "certifie Datadog", "certifie Dynatrace", "certifie Splunk",
            "certifie ServiceNow", "partenaire integrateur",
            "certifications qualite", "norme ISO", "certification ISO",
        ]
    ),

]

CATEGORIES_BY_NAME = {c.name: c for c in CATEGORIES}