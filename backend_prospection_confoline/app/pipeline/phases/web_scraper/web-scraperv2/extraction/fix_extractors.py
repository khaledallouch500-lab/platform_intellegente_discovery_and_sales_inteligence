from pathlib import Path
import re

p = Path(r'C:\Users\khaled\Contacts Script\scarper\scraping\web-scraperv2\extraction\extractors.py')
content = p.read_text(encoding='utf-8')

# Fix 1 : extract_email - retourne texte brut depuis mailto
old = content[content.index('def extract_email(md):'):content.index('def extract_phone(md):')]
new = '''def extract_email(md):
    m = re.search(r\'\\[([a-zA-Z0-9][a-zA-Z0-9._%+\\-]*@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,})\\]\\(mailto:\', md)
    if m:
        return m.group(1).strip()
    match = re.search(r\'\\b([a-zA-Z0-9][a-zA-Z0-9._%+\\-]*@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,})\\b\', md)
    if match:
        email = match.group(1)
        if any(email.endswith(ext) for ext in [\'.png\', \'.jpg\', \'.svg\', \'.gif\', \'.webp\']):
            return None
        return email
    return None

'''
content = content.replace(old, new)

# Fix 2 : _clean_phone - UK (0) et tel: sans +
old2 = content[content.index('def _clean_phone('):content.index('def _is_fake_phone(')]
new2 = '''def _clean_phone(phone):
    if not phone:
        return None
    phone = re.sub(r\'^[^+0-9]*(?=[+0-9])\', \'\', phone).strip()
    phone = re.sub(r\'\\*+\', \'\', phone).strip()
    phone = phone.replace(\'(\', \'\').replace(\')\', \'\')
    if re.match(r\'^[+]\', phone):
        phone = re.sub(r\'\\.(?=\\d)\', \' \', phone).strip()
    phone = re.sub(r\'([+]\\d{2,3})\\s+0\\s+([1-9])\', lambda m: m.group(1)+\' \'+m.group(2), phone).strip()
    digits = re.sub(r\'[^0-9]\', \'\', phone)
    if digits in (\'0123456789\', \'1234567890\'):
        return None
    if len(set(digits)) == 1:
        return None
    if digits.count(\'0\') > len(digits) * 0.6:
        return None
    if len(digits) < 7:
        return None
    if not phone.startswith(\'+\'):
        if re.match(r\'^33[1-9]\\d{8}$\', digits):
            phone = \'+\' + digits
        elif re.match(r\'^1[2-9]\\d{9}$\', digits):
            phone = \'+\' + digits
        elif re.match(r\'^216\\d{8}$\', digits):
            phone = \'+\' + digits
    return phone

'''
content = content.replace(old2, new2)

p.write_text(content, encoding='utf-8')
print('OK')