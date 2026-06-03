import re
md = open('output/md/www_asm-tunisie_com_contact.md', encoding='utf-8', errors='replace').read()
m = re.search(r'https?://(?:www\.)?linkedin\.com/company/[^\s\)\"\,\]\s]+', md)
print('linkedin:', m.group(0) if m else 'NON TROUVE')
m2 = re.search(r'(Av\.|Avenue|Rue|Route|Rte|Imm\.)[^\n]{10,120}(?:Sfax|Tunis|Sousse)', md, re.IGNORECASE)
print('address:', m2.group(0) if m2 else 'NON TROUVE')