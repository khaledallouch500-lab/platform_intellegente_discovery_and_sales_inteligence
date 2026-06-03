import subprocess
import time

batch = "urls_test_b2b.txt"
max_retries = 10

for i in range(max_retries):
    print(f"\n🚀 Lancement {i+1}/{max_retries}...")
    result = subprocess.run(
        ["python", "run_pipeline.py", "--batch", batch, "--resume"],
        cwd=r"C:\Users\khaled\Contacts Script\test_finale_avec_enrechissement"
    )
    if result.returncode == 0:
        print("✅ Batch terminé avec succès !")
        break
    print(f"⚠️  Crash détecté — relance dans 10s...")
    time.sleep(10)
