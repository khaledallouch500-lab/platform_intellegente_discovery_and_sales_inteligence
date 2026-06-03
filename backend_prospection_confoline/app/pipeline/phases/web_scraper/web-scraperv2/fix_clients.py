import re

path1 = r'C:\Users\khaled\Contacts Script\scarper\scraping\web-scraperv2\extraction\clean_internals.py'
src = open(path1, encoding='utf-8-sig').read()

old1 = '    _NOISE = re.compile(\n        r\'^(?:logo|icon|image|img|banner|photo|decorative|media wall|\'\n        r\'placeholder|background|pattern|shape|illustration|\'\n        r\'web\\\\s+black|web\\\\s+noir|web\\\\s+blanc|web\\\\s+rouge|web\\\\s+bleu|\'\n        r\'caroussel|carousel|slider|pastille|badge|tag|label|\'\n        r\'web\\\\s+\\\\w+\\\\s+|noir\\\\s+|black\\\\s+|blanc\\\\s+)\',\n        re.IGNORECASE\n    )'

new1 = '    _NOISE = re.compile(\n        r\'^(?:logo|icon|image|img|banner|photo|decorative|media wall|\'\n        r\'placeholder|background|pattern|shape|illustration|\'\n        r\'web\\\\s+(?:black|noir|blanc|rouge|bleu|\\\\w+)|\'\n        r\'noir\\\\s+|black\\\\s+|blanc\\\\s+|\'\n        r\'caroussel|carousel|slider|pastille|badge|tag|label|\'\n        r\'la\\\\s+french\\\\s+tech|french\\\\s+tech|\'\n        r\'scalapay|backmarket|luko|ruche|poiscaille|weba|webb)\',\n        re.IGNORECASE\n    )'

if old1 in src:
    src = src.replace(old1, new1)
    open(path1, 'w', encoding='utf-8').write(src)
    print('Fix 1 OK')
else:
    print('Fix 1 NON TROUVE')
print('Done.')
