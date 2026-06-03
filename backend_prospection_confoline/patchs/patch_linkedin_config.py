import sys
sys.path.insert(0, '.')

config_path = r"C:\Users\khaled\Contacts Script\scarper\scraping\Linkdein_scraper\config.py"

with open(config_path, 'r', encoding='utf-8') as f:
    content = f.read()

if 'OUTPUT_CSV' not in content:
    content += '\nOUTPUT_CSV = Path("output/results.csv")\n'
    with open(config_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print('✅ OUTPUT_CSV ajouté dans config.py')
else:
    print('✅ OUTPUT_CSV déjà présent')
