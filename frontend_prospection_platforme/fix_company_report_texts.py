from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

# 1) Supprimer le titre de zone
text = text.replace(
    "Clients, partenaires, services distribués et signaux détectés",
    ""
)

# 2) Supprimer le paragraphe explicatif
text = text.replace(
    "Cette zone affiche les informations extraites depuis PostgreSQL via l'API : clients détectés, partenaires, services distribués et types de signaux détectés par l'entreprise.",
    ""
)

text = text.replace(
    "Cette zone affiche les informations extraites depuis PostgreSQL via l’API : clients détectés, partenaires, services distribués et types de signaux détectés par l’entreprise.",
    ""
)

# 3) Remplacer web_recupers par un libellé propre
text = text.replace("web_recupers", "Données récupérées")
text = text.replace("Web recupers", "Données récupérées")
text = text.replace("Web récupers", "Données récupérées")
text = text.replace("Données web_recupers", "Données récupérées")

# 4) Nettoyer les éventuels titres/paragraphes vides en JSX
text = re.sub(
    r'<Typography([^>]*)>\s*</Typography>',
    '',
    text,
    flags=re.MULTILINE
)

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: textes CompanyReport nettoyés.")
