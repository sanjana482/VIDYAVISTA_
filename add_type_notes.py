"""
Jaha Boarding / Day / Play School aata hai vaha ek RED note lagata hai:
"Sirf ... se related hi likho".

Chalane ka tarika (backend folder mein, jahan manage.py hai):
    python add_type_notes.py
Backup har file ka .bak naam se ban jata hai. Dobara chalane se kuch double nahi hota.
"""
import shutil, sys
from pathlib import Path

BASE = Path("templates/admin/schools")
MARK = "vv-type-note"

def red(text_js, small=False):
    """HTML (htm) fragment: red warning line. text_js goes inside the element."""
    size = "11.5" if small else "12.5"
    mb = "6" if small else "12"
    return (f'<p className="{MARK}" style=${{{{ margin: "0 0 {mb}px", padding: "{"3px 8px" if small else "8px 12px"}", '
            f'fontSize: {size}, fontWeight: 700, color: "#dc2626", background: "#fef2f2", '
            f'border: "1px solid #fecaca", borderRadius: 8 }}}}>{text_js}</p>')

def patch(name, edits):
    f = BASE / name
    if not f.exists():
        print(f"  - {name}: file nahi mili, skip"); return 0
    src = f.read_text(encoding="utf-8")
    if MARK in src:
        print(f"  - {name}: note pehle se laga hai, skip"); return 0
    done = 0
    for old, new in edits:
        if old in src:
            src = src.replace(old, new, 1); done += 1
        else:
            print(f"  ! {name}: ek jagah nahi mili (file alag ho sakti hai): {old[:50].strip()!r}")
    if done:
        shutil.copy(f, str(f) + ".bak")
        f.write_text(src, encoding="utf-8")
    print(f"  + {name}: {done} jagah red note laga")
    return done

if not BASE.exists():
    sys.exit("Ye script 'backend' folder (jahan manage.py hai) se chalao.")

total = 0

# 1) Listing SEO Studio - Boarding / Day / Play tabs
total += patch("listing_seo_studio.html", [(
    '              <p style=${{ fontSize: 12, color: "#475569", background: "#f1f5f9"',
    '              ${tKey !== "global" && html`' +
    red('Sirf ${({ boarding: "Boarding School", day: "Day School", play: "Play School" })[tKey]} se related hi likho. '
        'Dusre school type ki baatein mat likho.') +
    '`}\n'
    '              <p style=${{ fontSize: 12, color: "#475569", background: "#f1f5f9"',
)])

# 2) Homepage Studio - School Picker, Top States (Boarding), Popular Cities (Day)
total += patch("homepage_content.html", [
    (
        'School Picker (Category → Search → + Add)\n          </p>',
        'School Picker (Category → Search → + Add)\n          </p>\n          ' +
        red('Sirf ${category} se related schools hi search karke add karo.', small=True),
    ),
    (
        'const label = key === "topStates" ? "State" : "City";\n            return html`\n              ${tabBar()}',
        'const label = key === "topStates" ? "State" : "City";\n            return html`\n              ${tabBar()}\n              ' +
        red('${key === "topStates" ? "Sirf Boarding Schools se related hi likho (states, text, button)." '
            ': "Sirf Day Schools se related hi likho (cities, text, button)."}'),
    ),
])

# 3) Site Studio - contact numbers per school type
def phone(label, typ):
    return (f'{label} Contact Number</label>',
            f'{label} Contact Number</label>' + red(f'Sirf {typ} ka number likho.', small=True))
total += patch("site_studio.html", [
    phone("Boarding School", "Boarding School"),
    phone("Day School", "Day School"),
    phone("Play School", "Play School"),
])

print(f"\nDone. Total {total} jagah. Ab server restart karo aur browser mein Ctrl+F5 dabao.")