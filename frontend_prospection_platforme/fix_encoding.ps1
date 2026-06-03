# ============================================================
#  fix_encoding.ps1  -  Correction caracteres francais casss
#  SAFE : sauvegarde automatique + ne touche que src/
# ============================================================

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$SrcFolder   = Join-Path $ProjectRoot "src"

# 1. SAUVEGARDE
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupZip = Join-Path $ProjectRoot "src_BACKUP_before_fix_$timestamp.zip"
Compress-Archive -Path $SrcFolder -DestinationPath $BackupZip -Force
Write-Host "Sauvegarde creee : $BackupZip" -ForegroundColor Green

# 2. TABLE DE REMPLACEMENT (cles uniques, valeurs en unicode)
$replacements = @()

# Patterns generaux (du plus specifique au plus general)
$replacements += @{ p = "meilleures opportunit\?s commerciales \? traiter aujourd\?hui\."; r = "meilleures opportunit$([char]0x00E9)s commerciales $([char]0x00E0) traiter aujourd$([char]0x2019)hui." }
$replacements += @{ p = "traiter aujourd\?hui"; r = "traiter aujourd$([char]0x2019)hui" }
$replacements += @{ p = "Priorisez les comptes.*?aujourd\?hui\."; r = "Priorisez les comptes, suivez les discoveries et identifiez les meilleures opportunit$([char]0x00E9)s commerciales $([char]0x00E0) traiter aujourd$([char]0x2019)hui." }

$replacements += @{ p = "opportunit\?s commerciales"; r = "opportunit$([char]0x00E9)s commerciales" }
$replacements += @{ p = "Opportunit\?s WARM";         r = "Opportunit$([char]0x00E9)s WARM" }
$replacements += @{ p = "opportunit\?s";              r = "opportunit$([char]0x00E9)s" }
$replacements += @{ p = "opportunit\?";               r = "opportunit$([char]0x00E9)" }

$replacements += @{ p = "aujourd\?hui";               r = "aujourd$([char]0x2019)hui" }

$replacements += @{ p = "Acc\?s complet";             r = "Acc$([char]0x00E8)s complet" }
$replacements += @{ p = "Acc\?s commercial";          r = "Acc$([char]0x00E8)s commercial" }
$replacements += @{ p = "Acc\?s op\?rationnel";       r = "Acc$([char]0x00E8)s op$([char]0x00E9)rationnel" }
$replacements += @{ p = "acc\?s correspondants";      r = "acc$([char]0x00E8)s correspondants" }

$replacements += @{ p = "op\?rationnel";              r = "op$([char]0x00E9)rationnel" }

$replacements += @{ p = "R\?le attribu\?";            r = "R$([char]0x00F4)le attribu$([char]0x00E9)" }
$replacements += @{ p = "r\?les ont";                 r = "r$([char]0x00F4)les ont" }
$replacements += @{ p = "Attribution des r\?les";     r = "Attribution des r$([char]0x00F4)les" }
$replacements += @{ p = "R\?les";                     r = "R$([char]0x00F4)les" }
$replacements += @{ p = "R\?le";                      r = "R$([char]0x00F4)le" }
$replacements += @{ p = "r\?les";                     r = "r$([char]0x00F4)les" }
$replacements += @{ p = "r\?le";                      r = "r$([char]0x00F4)le" }

$replacements += @{ p = "attribu\?s";                 r = "attribu$([char]0x00E9)s" }
$replacements += @{ p = "attribu\?e";                 r = "attribu$([char]0x00E9)e" }
$replacements += @{ p = "attribu\?";                  r = "attribu$([char]0x00E9)" }
$replacements += @{ p = "Attribu\?";                  r = "Attribu$([char]0x00E9)" }

$replacements += @{ p = "L\?administrateur";          r = "L$([char]0x2019)administrateur" }
$replacements += @{ p = "s\?lectionne";               r = "s$([char]0x00E9)lectionne" }
$replacements += @{ p = "ont \?t\? attribu\?s";       r = "ont $([char]0x00E9)t$([char]0x00E9) attribu$([char]0x00E9)s" }

$replacements += @{ p = "R\?essayer";                 r = "R$([char]0x00E9)essayer" }
$replacements += @{ p = "n\?existe";                  r = "n$([char]0x2019)existe" }
$replacements += @{ p = "a \?t\? supprim\?";          r = "a $([char]0x00E9)t$([char]0x00E9) supprim$([char]0x00E9)" }

$replacements += @{ p = "donn\?es";                   r = "donn$([char]0x00E9)es" }

$replacements += @{ p = "Contact commercial recommand\?"; r = "Contact commercial recommand$([char]0x00E9)" }
$replacements += @{ p = "Service recommand\?";        r = "Service recommand$([char]0x00E9)" }
$replacements += @{ p = "recommand\?s";               r = "recommand$([char]0x00E9)s" }
$replacements += @{ p = "recommand\?";                r = "recommand$([char]0x00E9)" }

$replacements += @{ p = "score \?lev\?";              r = "score $([char]0x00E9)lev$([char]0x00E9)" }
$replacements += @{ p = "Score le plus \?lev\?";      r = "Score le plus $([char]0x00E9)lev$([char]0x00E9)" }
$replacements += @{ p = "Meilleur score";             r = "Meilleur score" }

$replacements += @{ p = "Pr\?parez";                  r = "Pr$([char]0x00E9)parez" }
$replacements += @{ p = "personnalis\?e";             r = "personnalis$([char]0x00E9)e" }
$replacements += @{ p = "personnalis\?";              r = "personnalis$([char]0x00E9)" }

$replacements += @{ p = "l\?approche";                r = "l$([char]0x2019)approche" }
$replacements += @{ p = "pr\?parer";                  r = "pr$([char]0x00E9)parer" }
$replacements += @{ p = "Pr\?parer";                  r = "Pr$([char]0x00E9)parer" }

$replacements += @{ p = "n\?cessiter";                r = "n$([char]0x00E9)cessiter" }
$replacements += @{ p = "ult\?rieure";                r = "ult$([char]0x00E9)rieure" }

$replacements += @{ p = "Priorit\? leads";            r = "Priorit$([char]0x00E9) leads" }
$replacements += @{ p = "Priorit\?";                  r = "Priorit$([char]0x00E9)" }
$replacements += @{ p = "priorit\?";                  r = "priorit$([char]0x00E9)" }

$replacements += @{ p = "Signaux d\?tect\?s";         r = "Signaux d$([char]0x00E9)tect$([char]0x00E9)s" }
$replacements += @{ p = "signaux d\?tect\?s";         r = "signaux d$([char]0x00E9)tect$([char]0x00E9)s" }
$replacements += @{ p = "Signal d\?tect\?";           r = "Signal d$([char]0x00E9)tect$([char]0x00E9)" }
$replacements += @{ p = "signal d\?tect\?";           r = "signal d$([char]0x00E9)tect$([char]0x00E9)" }
$replacements += @{ p = "d\?tect\?s";                 r = "d$([char]0x00E9)tect$([char]0x00E9)s" }
$replacements += @{ p = "d\?tect\?";                  r = "d$([char]0x00E9)tect$([char]0x00E9)" }

$replacements += @{ p = "signaux detectes";           r = "signaux d$([char]0x00E9)tect$([char]0x00E9)s" }
$replacements += @{ p = "non calculee";               r = "non calcul$([char]0x00E9)e" }

$replacements += @{ p = "scor\?s par IA";             r = "scor$([char]0x00E9)s par IA" }
$replacements += @{ p = "scor\?es";                   r = "scor$([char]0x00E9)es" }

$replacements += @{ p = "g\?n\?rer";                  r = "g$([char]0x00E9)n$([char]0x00E9)rer" }
$replacements += @{ p = "g\?n\?r\?";                  r = "g$([char]0x00E9)n$([char]0x00E9)r$([char]0x00E9)" }

$replacements += @{ p = "premi\?re";                  r = "premi$([char]0x00E8)re" }

$replacements += @{ p = "Analyse la plus r\?cente";   r = "Analyse la plus r$([char]0x00E9)cente" }
$replacements += @{ p = "Analyse r\?cente";           r = "Analyse r$([char]0x00E9)cente" }
$replacements += @{ p = "Rang de priorit\?";          r = "Rang de priorit$([char]0x00E9)" }
$replacements += @{ p = "Total class\?";              r = "Total class$([char]0x00E9)" }
$replacements += @{ p = "cibler en priorit\?";        r = "cibler en priorit$([char]0x00E9)" }
$replacements += @{ p = "Date d\?analyse";            r = "Date d$([char]0x2019)analyse" }

$replacements += @{ p = "D\?tails";                   r = "D$([char]0x00E9)tails" }
$replacements += @{ p = "Service \? qualifier";       r = "Service $([char]0x00E0) qualifier" }
$replacements += @{ p = "Donn\?es entreprise";        r = "Donn$([char]0x00E9)es entreprise" }

# NewDiscoveryMission
$replacements += @{ p = "Entrez l\?URL";              r = "Entrez l$([char]0x2019)URL" }
$replacements += @{ p = "officielle d\?une";          r = "officielle d$([char]0x2019)une" }
$replacements += @{ p = "pipeline d\?analyse";        r = "pipeline d$([char]0x2019)analyse" }
$replacements += @{ p = "rapport d\?intelligence";    r = "rapport d$([char]0x2019)intelligence" }
$replacements += @{ p = "Voir l\?historique";         r = "Voir l$([char]0x2019)historique" }
$replacements += @{ p = "URL officielle de l\?entreprise"; r = "URL officielle de l$([char]0x2019)entreprise" }
$replacements += @{ p = "Saisir l\?URL entreprise";   r = "Saisir l$([char]0x2019)URL entreprise" }
$replacements += @{ p = "site officiel de l\?entreprise"; r = "site officiel de l$([char]0x2019)entreprise" }
$replacements += @{ p = "l\?entreprise \? analyser";  r = "l$([char]0x2019)entreprise $([char]0x00E0) analyser" }
$replacements += @{ p = "donn\?es web";               r = "donn$([char]0x00E9)es web" }

$replacements += @{ p = "Identifiez les entreprises \? cibler"; r = "Identifiez les entreprises $([char]0x00E0) cibler" }
$replacements += @{ p = "\? surveiller ou enrichir avant action"; r = "$([char]0x00C0) surveiller ou enrichir avant action" }

$replacements += @{ p = "Cible prometteuse \? analyser"; r = "Cible prometteuse $([char]0x00E0) analyser" }

# repr?sente
$replacements += @{ p = "repr\?sente";                r = "repr$([char]0x00E9)sente" }
$replacements += @{ p = "l\?ad\?quation";             r = "l$([char]0x2019)ad$([char]0x00E9)quation" }

# 3. CORRECTION FICHIER PAR FICHIER
$files = Get-ChildItem -Path $SrcFolder -Recurse -Filter "*.tsx"
$totalFixed = 0

foreach ($file in $files) {
    $content  = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $original = $content

    foreach ($r in $replacements) {
        $content = [regex]::Replace($content, $r.p, $r.r)
    }

    if ($content -ne $original) {
        $utf8NoBom = New-Object System.Text.UTF8Encoding $false
        [System.IO.File]::WriteAllText($file.FullName, $content, $utf8NoBom)
        Write-Host "Corrige : $($file.Name)" -ForegroundColor Cyan
        $totalFixed++
    }
}

Write-Host ""
Write-Host "=======================================" -ForegroundColor Yellow
Write-Host "  $totalFixed fichier(s) corrige(s) !" -ForegroundColor Green
Write-Host "  Sauvegarde : $BackupZip"              -ForegroundColor Gray
Write-Host "  Lance maintenant : npm run dev"        -ForegroundColor Yellow
Write-Host "=======================================" -ForegroundColor Yellow
