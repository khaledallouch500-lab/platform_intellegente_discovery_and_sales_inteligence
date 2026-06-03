from pathlib import Path
import re

p = Path(r'C:\Users\khaled\Contacts Script\scarper\scraping\web-scraperv2\extraction\extractors.py')
content = p.read_text(encoding='utf-8')
start = content.index('def extract_email(md):')
end = content.index('def extract_phone(md):')


func = []
func.append('def extract_email(md):')
func.append('    m = re.search(r"\\[([a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,})\\]\\(mailto:", md))')
func.append('    if m:')
func.append('        return m.group(1).strip()')
func.append('    match = re.search(r"\\b([a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,})\\b", md)')
func.append('    if match:')
func.append('       email = match.group(1).strip()')
func.append('       if any(email.endswith(x) for x in [".png",".jpg",".svg",".gif",".webp"]):')
func.append('           return None')
func.append('       return email')
func.append('    return None')


new = '\n'.join(func) + '\n'
content = content[:start] + new + '\n' + content[end:]
p.write_text(content, encoding='utf-8')
print('OK')
