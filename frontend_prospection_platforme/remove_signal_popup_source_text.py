from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

# Supprimer le texte source technique dans le pop-up signaux
texts_to_remove = [
    "PostgreSQL · gold_signals_summary.signal_type",
    "PostgreSQL · gold_signals_summary.signal_type",
    "gold_signals_summary.signal_type",
    "PostgreSQL - gold_signals_summary.signal_type",
    "PostgreSQL | gold_signals_summary.signal_type",
]

for value in texts_to_remove:
    text = text.replace(value, "")

# Supprimer aussi un éventuel Typography vide après nettoyage
text = re.sub(r"<Typography([^>]*)>\s*</Typography>", "", text, flags=re.DOTALL)

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: texte technique supprimé du pop-up signaux.")
