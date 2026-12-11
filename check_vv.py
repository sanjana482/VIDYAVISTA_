import getpass, psycopg2

url = getpass.getpass("VidyaVista DB URL (naya wala) paste karo: ").strip()
if "sslmode" not in url:
    url += ("&" if "?" in url else "?") + "sslmode=require"

conn = psycopg2.connect(url)
cur = conn.cursor()

cur.execute("""SELECT table_name FROM information_schema.tables
               WHERE table_schema='public' ORDER BY table_name""")
tables = [r[0] for r in cur.fetchall()]
print("TABLES:", tables)

for t in tables:
    if any(k in t.lower() for k in ["board", "school"]):
        cur.execute(f'SELECT COUNT(*) FROM "{t}"')
        print(f"\n--- {t} ({cur.fetchone()[0]} rows) ---")
        cur.execute("""SELECT column_name, data_type FROM information_schema.columns
                       WHERE table_name=%s ORDER BY ordinal_position""", (t,))
        for c in cur.fetchall():
            print(c)
            