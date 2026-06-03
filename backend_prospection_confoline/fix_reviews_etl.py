import re

path = r"C:\Users\khaled\PFE_confoline\DATA_stage\etl_pipeline\bronze\ETL_script.py"
content = open(path, encoding='utf-8').read()

old = '''        total_dist = sum(dist.values()) if dist else 0

        def pct(key: str) -> float | None:
            if not total_dist:
                return None
            return round(dist.get(key, 0) / total_dist * 100, 2)'''

new = '''        # Filtrer les valeurs None avant de sommer
        dist_clean = {k: v for k, v in dist.items() if isinstance(v, (int, float))}
        total_dist = sum(dist_clean.values()) if dist_clean else 0

        def pct(key: str) -> float | None:
            if not total_dist:
                return None
            return round(dist_clean.get(key, 0) / total_dist * 100, 2)'''

if old in content:
    content = content.replace(old, new)
    open(path, 'w', encoding='utf-8').write(content)
    print("OK - fix reviews distribution")
else:
    print("NOT FOUND")
