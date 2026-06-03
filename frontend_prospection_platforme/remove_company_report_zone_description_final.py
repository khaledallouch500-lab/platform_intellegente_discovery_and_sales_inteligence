from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

# Supprimer tout paragraphe qui commence par "Cette zone affiche..."
# même s'il est coupé sur plusieurs lignes ou dans un Typography JSX.
patterns = [
    r"Cette\s+zone\s+affiche\s+les\s+informations\s+extraites\s+depuis\s+PostgreSQL\s+via\s+l['’]API\s*:\s*clients\s+détectés,\s+partenaires,\s+services\s+distribués\s+et\s+types\s+de\s+signaux\s+détectés\s+par\s+l['’]entreprise\.?",
    r"<Typography[^>]*>\s*Cette\s+zone\s+affiche.*?l['’]entreprise\.?\s*</Typography>",
]

for pattern in patterns:
    text = re.sub(pattern, "", text, flags=re.DOTALL | re.IGNORECASE)

# Supprimer les Typography vides après nettoyage
text = re.sub(r"<Typography([^>]*)>\s*</Typography>", "", text, flags=re.DOTALL)

# Réduire l'espace après le titre DONNÉES WEB RÉCUPÉRÉES
text = text.replace("marginBottom: 24", "marginBottom: 10")
text = text.replace("marginBottom: 22", "marginBottom: 10")
text = text.replace("marginBottom: 20", "marginBottom: 8")
text = text.replace("mb: 3", "mb: 1")
text = text.replace("mb: 2.5", "mb: 1")
text = text.replace("mb: 2", "mb: 1")
text = text.replace("mt: 3", "mt: 1")
text = text.replace("mt: 2.5", "mt: 1")
text = text.replace("mt: 2", "mt: 1")

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: paragraphe supprimé définitivement.")
