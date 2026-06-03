from pathlib import Path
import re

path = Path("src/pages/CompanyReport.tsx")
text = path.read_text(encoding="utf-8")

# 1) Supprimer uniquement le paragraphe explicatif
paragraphs = [
    "Cette zone affiche les informations extraites depuis PostgreSQL via l'API : clients détectés, partenaires, services distribués et types de signaux détectés par l'entreprise.",
    "Cette zone affiche les informations extraites depuis PostgreSQL via l’API : clients détectés, partenaires, services distribués et types de signaux détectés par l’entreprise.",
    "Cette zone affiche les informations extraites depuis PostgreSQL via l'API : clients détectés, partenaires, services distribués et types de signaux détectés par l'entreprise",
    "Cette zone affiche les informations extraites depuis PostgreSQL via l’API : clients détectés, partenaires, services distribués et types de signaux détectés par l’entreprise",
]

for p in paragraphs:
    text = text.replace(p, "")

# 2) Supprimer le bloc Typography devenu vide après suppression du paragraphe
text = re.sub(
    r'<Typography([^>]*)>\s*</Typography>',
    '',
    text,
    flags=re.DOTALL
)

# 3) Réduire les grands espaces dans la zone "DONNÉES WEB RÉCUPÉRÉES"
text = text.replace('marginTop: 24', 'marginTop: 10')
text = text.replace('marginTop: 22', 'marginTop: 10')
text = text.replace('marginTop: 20', 'marginTop: 8')
text = text.replace('mt: 3', 'mt: 1')
text = text.replace('mt: 2.5', 'mt: 1')
text = text.replace('mt: 2', 'mt: 1')

# 4) Réduire les espacements verticaux des cartes/popups pour les faire remonter
text = text.replace('gap: 24', 'gap: 14')
text = text.replace('gap: 20', 'gap: 14')
text = text.replace('gap: 18', 'gap: 12')
text = text.replace('gap: 16', 'gap: 12')
text = text.replace('padding: "32px"', 'padding: "24px"')
text = text.replace('padding: "30px"', 'padding: "24px"')
text = text.replace('padding: "28px"', 'padding: "22px"')

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: paragraphe supprimé et cartes remontées.")
