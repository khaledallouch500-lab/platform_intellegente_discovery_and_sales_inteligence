from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

phrases = [
    "Aucun commentaire analyse par Qwen disponible pour ce signal.",
    "Aucun commentaire analysé par Qwen disponible pour ce signal.",
    "Aucun commentaire analysé par Qwen disponible pour ce signal",
    "Aucun commentaire analyse par Qwen disponible pour ce signal",
]

for phrase in phrases:
    text = text.replace(phrase, "")

# Supprimer les Typography/Box vides éventuels après suppression
text = re.sub(r"<Typography([^>]*)>\s*</Typography>", "", text, flags=re.DOTALL)
text = re.sub(r"<Box([^>]*)>\s*</Box>", "", text, flags=re.DOTALL)

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: phrase Qwen supprimée du pop-up Problèmes détectés.")
