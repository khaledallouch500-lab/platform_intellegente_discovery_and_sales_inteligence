from pathlib import Path
import re

path = Path("src/pages/NewDiscoveryMission.tsx")
text = path.read_text(encoding="utf-8")

# Corriger le label cassé qui provoque une page blanche après fin du job
text = re.sub(
    r'const\s+label\s*=\s*result\?\.label\s*\(\s*score\s*!=\s*null\s*\?\s*\(score\s*>=\s*75\s*\?\s*"HOT"\s*:\s*score\s*>=\s*45\s*\?\s*"WARM"\s*:\s*"COLD"\)\s*:\s*null\s*\);',
    'const label = result?.label ?? (score != null ? (score >= 75 ? "HOT" : score >= 45 ? "WARM" : "COLD") : null);',
    text
)

# Correction plus directe au cas où le spacing est différent
text = text.replace(
    'const label           = result?.label  (score != null ? (score >= 75 ? "HOT" : score >= 45 ? "WARM" : "COLD") : null);',
    'const label           = result?.label ?? (score != null ? (score >= 75 ? "HOT" : score >= 45 ? "WARM" : "COLD") : null);'
)

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: label NewDiscovery corrigé.")
