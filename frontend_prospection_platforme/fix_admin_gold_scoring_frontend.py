from pathlib import Path
import re

# 1) Sidebar : rendre Gold Scoring Studio visible pour ADMIN + MANAGER
sidebar = Path("src/components/Sidebar.tsx")
text = sidebar.read_text(encoding="utf-8")

text = re.sub(
    r'(\{[^{}]*label:\s*"Gold Scoring Studio"[\s\S]*?roles:\s*)\[\s*"MANAGER"\s*\]',
    r'\1["ADMIN", "MANAGER"]',
    text,
    count=1
)

sidebar.write_text(text, encoding="utf-8", newline="\n")
print("OK Sidebar: Gold Scoring Studio visible pour ADMIN + MANAGER.")


# 2) Routes : autoriser /scoring-config pour ADMIN + MANAGER
changed = []

for path in Path("src").rglob("*"):
    if path.suffix not in [".tsx", ".ts"]:
        continue

    content = path.read_text(encoding="utf-8", errors="ignore")

    if "/scoring-config" not in content and "ScoringConfig" not in content and "Gold Scoring Studio" not in content:
        continue

    original = content

    content = content.replace('roles={["MANAGER"]}', 'roles={["ADMIN", "MANAGER"]}')
    content = content.replace("roles={['MANAGER']}", "roles={['ADMIN', 'MANAGER']}")
    content = content.replace('allowedRoles={["MANAGER"]}', 'allowedRoles={["ADMIN", "MANAGER"]}')
    content = content.replace("allowedRoles={['MANAGER']}", "allowedRoles={['ADMIN', 'MANAGER']}")

    # Cas tableau simple dans une route ou un RequireRole
    content = re.sub(r'\[\s*"MANAGER"\s*\]', '["ADMIN", "MANAGER"]', content)
    content = re.sub(r"\[\s*'MANAGER'\s*\]", "['ADMIN', 'MANAGER']", content)

    if content != original:
        path.write_text(content, encoding="utf-8", newline="\n")
        changed.append(str(path))

print("Changed route files:")
for p in changed:
    print(p)
