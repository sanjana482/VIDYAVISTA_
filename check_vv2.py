import re, psycopg2

# .env se DATABASE_URL padho (line toot gayi ho to bhi jod dega)
text = open(".env", encoding="utf-8").read()
m = re.search(r"^DATABASE_URL\s*=\s*(.+?)(?=^\w+\s*=|\Z)", text, re.S | re.M)
url = re.sub(r"\s+", "", m.group(1)).strip("\"'")
if "sslmode" not in url:
    url += ("&" if "?" in url else "?") + "sslmode=require"
print("Host:", url.split("@")[1].split("/")[0])   # sirf host, password nahi

cur = psycopg2.connect(url).cursor()

cur.execute('SELECT boarding_type, COUNT(*) FROM schools_school GROUP BY 1 ORDER BY 2 DESC')
print("boarding_type:", cur.fetchall())

cur.execute('SELECT hostel, COUNT(*) FROM schools_school GROUP BY 1')
print("hostel:", cur.fetchall())

cur.execute('SELECT type, COUNT(*) FROM schools_school GROUP BY 1 ORDER BY 2 DESC LIMIT 10')
print("type:", cur.fetchall())

cur.execute("""SELECT COUNT(*) FROM schools_school
               WHERE hostel = true OR lower(coalesce(boarding_type,'')) LIKE '%board%'""")
print("boarding candidates:", cur.fetchone()[0])

cur.execute("""SELECT "schoolId", slug, name, city, state, board, grades, gender, boarding_type,
                      hostel, rating, "feeMin", "feeMax", established, "isActive", logo_url, image
               FROM schools_school
               WHERE hostel = true OR lower(coalesce(boarding_type,'')) LIKE '%board%'
               LIMIT 3""")
for r in cur.fetchall():
    print(r)