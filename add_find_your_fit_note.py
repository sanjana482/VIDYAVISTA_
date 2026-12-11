
import shutil, sys
from pathlib import Path

F = Path("templates/admin/schools/homepage_content.html")
if not F.exists():
    sys.exit("Run this script from the 'backend' folder (where manage.py is).")
src = F.read_text(encoding="utf-8")
if "vv-fit-note" in src:
    sys.exit("The note is already added. Nothing to do.")

HELPER = '''    // Find Your Fit: which school type a card is for (from title/link, else default order)
    const fitCardType = (c, idx) => {
      const t = ((c && c.title) || "") + " " + ((c && c.link) || "");
      if (/boarding/i.test(t)) return "Boarding School";
      if (/play/i.test(t)) return "Play School";
      if (/\\bday\\b/i.test(t)) return "Day School";
      const d = (((window.__VV_DEFAULTS || {}).findYourFit || {}).cards || [])[idx];
      return d ? d.title.replace(/s$/, "") : "";
    };

'''

OLD = '''onReorder=${(cards) => updateSec("findYourFit", { cards })}
                renderItem=${(c, idx) => html`
                  <div className="vv-grid-2">'''
NEW = '''onReorder=${(cards) => updateSec("findYourFit", { cards })}
                renderItem=${(c, idx) => html`
                  <div className="vv-grid-2">
                    ${fitCardType(c, idx) && html`<p className="vv-fit-note" style=${{ gridColumn: "1 / -1", margin: 0, padding: "8px 12px", fontSize: 12.5, fontWeight: 700, color: "#dc2626", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8 }}>This card is for "${fitCardType(c, idx)}" - write only ${fitCardType(c, idx)} related content in the title, description and link.</p>`}'''

if OLD not in src:
    sys.exit("Find Your Fit card block not found (your file may differ). Tell me.")
if "    function App() {" not in src:
    sys.exit("function App() not found.")

src = src.replace(OLD, NEW, 1)
src = src.replace("    function App() {", HELPER + "    function App() {", 1)
shutil.copy(F, str(F) + ".bak2")
F.write_text(src, encoding="utf-8")

