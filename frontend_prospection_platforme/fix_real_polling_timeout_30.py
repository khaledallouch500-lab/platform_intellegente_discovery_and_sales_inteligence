from pathlib import Path
import re

path = Path("src/services/discovery.service.ts")
text = path.read_text(encoding="utf-8")

# Vrai timeout : 15 min -> 30 min
text = text.replace("15 * 60 * 1000", "30 * 60 * 1000")
text = text.replace("15*60*1000", "30 * 60 * 1000")
text = text.replace("15 * 60000", "30 * 60000")
text = text.replace("15*60000", "30 * 60000")
text = text.replace("900000", "1800000")

# Message cohérent
text = text.replace("Job polling timeout après 15 minutes", "Job polling timeout après 30 minutes")
text = text.replace("Job polling timeout apres 15 minutes", "Job polling timeout après 30 minutes")
text = text.replace("timeout après 15 minutes", "timeout après 30 minutes")
text = text.replace("timeout apres 15 minutes", "timeout après 30 minutes")

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: vrai timeout du polling changé à 30 minutes.")
