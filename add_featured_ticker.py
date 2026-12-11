"""
Featured Schools ticker add karta hai (admin options ke saath).

Chalane ka tarika (backend folder mein, jahan manage.py hai):
    python add_featured_ticker.py
    (frontend folder alag jagah ho to:  python add_featured_ticker.py "C:\\path\\to\\frontend")

Ye script:
  1. schools/homepage_defaults.py mein "featuredTicker" ke default settings jodti hai
  2. templates/admin/schools/homepage_content.html mein admin section jodti hai
     (Display Style: Compact Pill / Rich Card, Speed: Slow / Normal / Fast, etc.)
  3. FeaturedTicker.tsx ko frontend/src/app/components/ mein copy karti hai
  4. frontend/src/app/page.tsx mein ticker ko hero ke neeche lagati hai
Har file ka .bak backup banta hai. Dobara chalane se kuch double nahi hota.
"""
import re, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ok = True

def backup_write(path: Path, text: str):
    shutil.copy(path, str(path) + ".bak")
    path.write_text(text, encoding="utf-8")

# ---------- 1) backend defaults ----------
DEFAULTS = Path("schools/homepage_defaults.py")
if not DEFAULTS.exists():
    sys.exit("Ye script 'backend' folder (jahan manage.py hai) se chalao.")
src = DEFAULTS.read_text(encoding="utf-8")
if '"featuredTicker"' in src:
    if '"displayStyle": "pill"' in src:
        backup_write(DEFAULTS, src.replace('"displayStyle": "pill"', '"displayStyle": "bar"', 1))
        print("1) defaults: default style 'Clean Logo Bar' kar diya")
    else:
        print("1) defaults: pehle se hai, skip")
else:
    block = '''    "featuredTicker": {
        "visible": True,
        "title": "Featured Schools",
        "hint": "Hover to pause \\u00b7 Click any school to preview",
        "displayStyle": "bar",
        "speed": "normal",
        "source": "featured",
        "pauseOnHover": True,
        "edgeFade": True,
        "maxSchools": 12,
        "style": {**DEFAULT_STYLE},
    },
'''
    anchor = '    "findYourFit": {'
    if anchor not in src:
        print("1) defaults: anchor nahi mila - mujhe batao"); ok = False
    else:
        backup_write(DEFAULTS, src.replace(anchor, block + anchor, 1))
        print("1) defaults: featuredTicker jod diya")

# ---------- 2) admin section ----------
ADMIN = Path("templates/admin/schools/homepage_content.html")
a = ADMIN.read_text(encoding="utf-8") if ADMIN.exists() else ""
if not a:
    print("2) admin: homepage_content.html nahi mili"); ok = False
elif 'key: "featuredTicker"' in a:
    if '<option value="bar">' in a:
        print("2) admin: pehle se hai, skip")
    else:
        a = a.replace('<option value="pill">Compact Pill</option>\n                    <option value="card">Rich Card</option>',
                      '<option value="bar">Clean Logo Bar</option>\n                    <option value="pill">Crest Pill Glow</option>\n                    <option value="card">Elevated Crest Cards</option>')
        a = a.replace('Default: Compact Pill', 'Default: Clean Logo Bar').replace('s.displayStyle || "pill"', 's.displayStyle || "bar"')
        backup_write(ADMIN, a)
        print("2) admin: style options 3 kar diye")
else:
    meta_anchor = '      { key: "findYourFit", num: 6,'
    meta = ('      { key: "featuredTicker", num: "5b", title: "Featured Schools Ticker", '
            'desc: "Scrolling featured schools strip: 3 styles, speed, hover pause" },\n')
    case_anchor = '          case "findYourFit":'
    HINT = 'style=${{ margin: "4px 0 0", fontSize: 11, color: "#64748b" }}'
    case = f'''          case "featuredTicker":
            return html`
              ${{tabBar()}}
              <div className="vv-grid-2" style=${{{{ marginBottom: 14 }}}}>
                <div>
                  <label className="vv-lbl">Display Style</label>
                  <select className="vv-sel" value=${{s.displayStyle || "bar"}} onChange=${{(e) => updateSec("featuredTicker", {{ displayStyle: e.target.value }})}}>
                    <option value="bar">Clean Logo Bar</option>
                    <option value="pill">Crest Pill Glow</option>
                    <option value="card">Elevated Crest Cards</option>
                  </select>
                  <p {HINT}>Default: Clean Logo Bar</p>
                </div>
                <div>
                  <label className="vv-lbl">Scroll Speed</label>
                  <select className="vv-sel" value=${{s.speed || "normal"}} onChange=${{(e) => updateSec("featuredTicker", {{ speed: e.target.value }})}}>
                    <option value="slow">Slow</option>
                    <option value="normal">Normal</option>
                    <option value="fast">Fast</option>
                  </select>
                  <p {HINT}>Default: Normal</p>
                </div>
                <div>
                  <label className="vv-lbl">Strip Title</label>
                  <input className="vv-inp" value=${{s.title || ""}} onChange=${{(e) => updateSec("featuredTicker", {{ title: e.target.value }})}} />
                  <p {HINT}>Default: Featured Schools</p>
                </div>
                <div>
                  <label className="vv-lbl">Hint Text (right side, desktop)</label>
                  <input className="vv-inp" value=${{s.hint || ""}} onChange=${{(e) => updateSec("featuredTicker", {{ hint: e.target.value }})}} />
                  <p {HINT}>Default: Hover to pause \\u00b7 Click any school to preview</p>
                </div>
                <div>
                  <label className="vv-lbl">Which Schools</label>
                  <select className="vv-sel" value=${{s.source || "featured"}} onChange=${{(e) => updateSec("featuredTicker", {{ source: e.target.value }})}}>
                    <option value="featured">All schools marked Featured</option>
                    <option value="section">Same schools as Featured Schools section (School Picker)</option>
                  </select>
                  <p {HINT}>Default: All schools marked Featured</p>
                </div>
                <div>
                  <label className="vv-lbl">Max Schools in Ticker</label>
                  <input className="vv-inp" type="number" min="1" max="40" value=${{s.maxSchools ?? 12}} onChange=${{(e) => updateSec("featuredTicker", {{ maxSchools: Math.max(1, Math.min(40, Number(e.target.value) || 12)) }})}} />
                  <p {HINT}>Default: 12</p>
                </div>
              </div>
              <div style=${{{{ display: "flex", gap: 22, flexWrap: "wrap", marginBottom: 10 }}}}>
                <label style=${{{{ fontSize: 12.5 }}}}><input type="checkbox" checked=${{s.pauseOnHover !== false}} onChange=${{(e) => updateSec("featuredTicker", {{ pauseOnHover: e.target.checked }})}} /> Pause when hovering</label>
                <label style=${{{{ fontSize: 12.5 }}}}><input type="checkbox" checked=${{s.edgeFade !== false}} onChange=${{(e) => updateSec("featuredTicker", {{ edgeFade: e.target.checked }})}} /> Fade at left/right edges</label>
              </div>
              <p {HINT}>Click on a school opens a quick preview. "View Full Profile" opens that school's page.</p>
            `;

'''
    mm = re.search(r'^([ \t]*)\{\s*key:\s*"findYourFit"', a, re.M)
    cm = re.search(r'^([ \t]*)case "findYourFit":', a, re.M)
    if mm and cm:
        # insert later position first so earlier index stays valid
        a = a[:cm.start()] + case + a[cm.start():]
        a = a[:mm.start()] + mm.group(1) + meta.lstrip() + a[mm.start():]
        backup_write(ADMIN, a)
        print("2) admin: Featured Schools Ticker section jod diya")
    else:
        print("2) admin: anchor nahi mila (file alag hai) - mujhe batao"); ok = False

# ---------- 3 + 4) frontend ----------
arg = sys.argv[1] if len(sys.argv) > 1 else None
cands = [Path(arg)] if arg else [Path("../frontend"), Path("frontend"), Path("../../frontend")]
fe = next((c for c in cands if (c / "src/app/page.tsx").exists()), None)
comp_src = HERE / "FeaturedTicker.tsx"
if fe is None:
    print('3) frontend folder nahi mila. Aise chalao:  python add_featured_ticker.py "C:\\path\\to\\frontend"'); ok = False
elif not comp_src.exists() and not (fe / "src/app/components/FeaturedTicker.tsx").exists():
    print("3) FeaturedTicker.tsx nahi mili. Use frontend\\src\\app\\components\\ mein banao ya is script ke saath rakho"); ok = False
else:
    comp_dst = fe / "src/app/components/FeaturedTicker.tsx"
    if comp_src.exists():
        shutil.copy(comp_src, comp_dst)
        print(f"3) component copy ho gaya: {comp_dst}")
    else:
        print(f"3) component pehle se frontend mein hai: {comp_dst}")
    page = fe / "src/app/page.tsx"
    p = page.read_text(encoding="utf-8")
    if "FeaturedTicker" in p:
        print("4) page.tsx: pehle se laga hai, skip")
    else:
        imp_a = 'import FeaturedSchools from "./components/FeaturedSchools";'
        use_a = "      {/* 3. Explore Schools Your Way (Image 3) */}"
        use = '''      {/* 2b. Featured Schools scrolling ticker (style/speed set in admin: Banner & Text) */}
      <FeaturedTicker
        allSchools={schools}
        config={(cfg as { featuredTicker?: FeaturedTickerConfig }).featuredTicker}
        sectionPickerIds={cfg.featuredSchools?.schoolIds || []}
      />

'''
        if imp_a in p and use_a in p:
            p = p.replace(imp_a, imp_a + '\nimport FeaturedTicker, { type FeaturedTickerConfig } from "./components/FeaturedTicker";', 1)
            p = p.replace(use_a, use + use_a, 1)
            backup_write(page, p)
            print("4) page.tsx: ticker hero ke neeche laga diya")
        else:
            print("4) page.tsx: anchor nahi mila - mujhe batao"); ok = False

print("\nSab ho gaya. Server + frontend restart karo, admin mein Ctrl+F5 dabao." if ok else "\nKuch jagah skip hui, upar ke messages dekho.")