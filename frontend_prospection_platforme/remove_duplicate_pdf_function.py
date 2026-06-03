from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

name = "async function exportBackendProspectionPdf()"
positions = [m.start() for m in re.finditer(re.escape(name), text)]

if len(positions) <= 1:
    print("OK: aucune fonction dupliquée trouvée.")
else:
    # Supprimer toutes les copies après la première
    remove_ranges = []

    for start in positions[1:]:
        brace_start = text.find("{", start)
        if brace_start == -1:
            raise SystemExit("Impossible de trouver l'ouverture de fonction.")

        depth = 0
        end = None

        for i in range(brace_start, len(text)):
            ch = text[i]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    end = i + 1
                    break

        if end is None:
            raise SystemExit("Impossible de trouver la fin de la fonction dupliquée.")

        # Supprimer aussi les lignes vides autour
        while end < len(text) and text[end] in "\r\n":
            end += 1

        remove_ranges.append((start, end))

    for start, end in reversed(remove_ranges):
        text = text[:start] + text[end:]

    path.write_text(text, encoding="utf-8", newline="\n")
    print(f"OK: {len(remove_ranges)} fonction(s) exportBackendProspectionPdf dupliquée(s) supprimée(s).")
