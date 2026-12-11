"""
Hero section ke liye admin options:
  - Paper airplane ON/OFF
  - Background animation (stars, doodles, circles, glow): Auto / Always show / Always hide
  - Background IMAGE ya VIDEO (opacity/transparency slider ke saath)
    Image/video lagane par animation apne aap hat jati hai (Auto mode). Wapas chahiye to "Always show".

Chalane ka tarika (backend folder mein, jahan manage.py hai):
    python add_hero_media.py
    (frontend alag jagah ho to:  python add_hero_media.py "C:\\path\\to\\frontend")
Har file ka .bak backup banta hai. Dobara chalane se kuch double nahi hota.
"""
import re, shutil, sys
from pathlib import Path

ok = True

def backup_write(path: Path, text: str):
    shutil.copy(path, str(path) + ".bak")
    path.write_text(text, encoding="utf-8")

# ---------------- 1) backend defaults ----------------
D = Path("schools/homepage_defaults.py")
if not D.exists():
    sys.exit("Ye script 'backend' folder (jahan manage.py hai) se chalao.")
src = D.read_text(encoding="utf-8")
if '"bgMediaType"' in src:
    print("1) defaults: pehle se hai, skip")
else:
    m = re.search(r'("hero": \{\n\s*"visible": True,\n)', src)
    if not m:
        print("1) defaults: hero block nahi mila - mujhe batao"); ok = False
    else:
        add = ('        "showAirplane": True,\n'
               '        "bgAnimation": "auto",\n'
               '        "bgMediaType": "none",\n'
               '        "bgMediaUrl": "",\n'
               '        "bgMediaOpacity": 100,\n')
        backup_write(D, src[:m.end()] + add + src[m.end():])
        print("1) defaults: hero ke naye options jod diye")

# ---------------- 2) admin panel ----------------
A = Path("templates/admin/schools/homepage_content.html")
a = A.read_text(encoding="utf-8") if A.exists() else ""
HINT = 'style=${{ margin: "4px 0 0", fontSize: 11, color: "#64748b" }}'
PANEL = f'''              <div style=${{{{ marginTop: 16, padding: 14, border: "1px solid #e2e8f0", borderRadius: 12, background: "#f8fafc" }}}}>
                <p style=${{{{ margin: "0 0 10px", fontSize: 13, fontWeight: 800, color: "#0f172a" }}}}>Hero Background & Animations</p>
                <div className="vv-grid-2">
                  <div>
                    <label className="vv-lbl">Background Animation (stars, doodles, circles, glow)</label>
                    <select className="vv-sel" value=${{s.bgAnimation || "auto"}} onChange=${{(e) => updateSec("hero", {{ bgAnimation: e.target.value }})}}>
                      <option value="auto">Auto (hide when image/video is added)</option>
                      <option value="on">Always show</option>
                      <option value="off">Always hide</option>
                    </select>
                    <p {HINT}>Default: Auto</p>
                  </div>
                  <div>
                    <label className="vv-lbl">Paper Airplane</label>
                    <label style=${{{{ fontSize: 12.5, display: "block", padding: "8px 0" }}}}><input type="checkbox" checked=${{s.showAirplane !== false}} onChange=${{(e) => updateSec("hero", {{ showAirplane: e.target.checked }})}} /> Show the flying airplane</label>
                    <p {HINT}>Default: On. Airplane shows only while the background animation is visible.</p>
                  </div>
                  <div>
                    <label className="vv-lbl">Background Media</label>
                    <select className="vv-sel" value=${{s.bgMediaType || "none"}} onChange=${{(e) => updateSec("hero", {{ bgMediaType: e.target.value }})}}>
                      <option value="none">None</option>
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                    </select>
                    <p {HINT}>Default: None</p>
                  </div>
                  <div>
                    <label className="vv-lbl">Media Opacity / Transparency (${{s.bgMediaOpacity ?? 100}}%)</label>
                    <input type="range" min="0" max="100" step="5" style=${{{{ width: "100%" }}}} value=${{s.bgMediaOpacity ?? 100}} onChange=${{(e) => updateSec("hero", {{ bgMediaOpacity: Number(e.target.value) }})}} />
                    <p {HINT}>Default: 100% (fully visible). Lower = more transparent.</p>
                  </div>
                </div>
                ${{s.bgMediaType === "image" ? html`
                  <div style=${{{{ marginTop: 10 }}}}>
                    <label className="vv-lbl">Background Image (URL or upload)</label>
                    <${{ImageInput}} value=${{s.bgMediaUrl || ""}} placeholder="https://..." onChange=${{(v) => updateSec("hero", {{ bgMediaUrl: v }})}} />
                  </div>
                ` : null}}
                ${{s.bgMediaType === "video" ? html`
                  <div style=${{{{ marginTop: 10 }}}}>
                    <label className="vv-lbl">Background Video (direct .mp4 / .webm link)</label>
                    <input className="vv-inp" value=${{s.bgMediaUrl || ""}} placeholder="https://.../video.mp4" onChange=${{(e) => updateSec("hero", {{ bgMediaUrl: e.target.value }})}} />
                    <p {HINT}>Video plays muted and on loop. Use a short, compressed video (under ~5 MB) so the page stays fast.</p>
                  </div>
                ` : null}}
              </div>
'''
if not a:
    print("2) admin: homepage_content.html nahi mili"); ok = False
elif "bgMediaType" in a:
    print("2) admin: pehle se hai, skip")
else:
    h = a.find('case "hero":')
    end = a.find("            `;", h) if h != -1 else -1
    if h == -1 or end == -1:
        print("2) admin: hero section nahi mila - mujhe batao"); ok = False
    else:
        backup_write(A, a[:end] + PANEL + a[end:])
        print("2) admin: Hero Background & Animations panel jod diya")

# ---------------- 3) frontend ----------------
arg = sys.argv[1] if len(sys.argv) > 1 else None
cands = [Path(arg)] if arg else [Path("../frontend"), Path("frontend"), Path("../../frontend")]
fe = next((c for c in cands if (c / "src/app/components/Hero.tsx").exists()), None)
if fe is None:
    print('3) frontend folder nahi mila. Aise chalao:  python add_hero_media.py "C:\\path\\to\\frontend"'); ok = False
else:
    # 3a) type
    T = fe / "src/app/lib/homepageConfig.ts"
    t = T.read_text(encoding="utf-8")
    if "bgMediaType" in t:
        print("3a) type: pehle se hai, skip")
    else:
        m = re.search(r'(hero: \{\n(?:[^\n]*\n)*?\s*subtitle: string;\n)', t)
        if m:
            add = ('    showAirplane?: boolean;\n'
                   '    bgAnimation?: "auto" | "on" | "off";\n'
                   '    bgMediaType?: "none" | "image" | "video";\n'
                   '    bgMediaUrl?: string;\n'
                   '    bgMediaOpacity?: number;\n')
            backup_write(T, t[:m.end()] + add + t[m.end():])
            print("3a) type: hero ke naye fields jod diye")
        else:
            print("3a) homepageConfig.ts mein hero type nahi mila - mujhe batao"); ok = False

    # 3c) resolveHomepageConfig hero ko dobara banata hai aur naye fields hata deta tha - unhe bachao
    t = T.read_text(encoding="utf-8")
    if "...(sec.hero || {})," in t:
        print("3c) homepageConfig.ts: hero fields fix pehle se hai, skip")
    else:
        fix_old = "    out.hero = {\n      visible: sec.hero?.visible ?? true,"
        fix_new = "    out.hero = {\n      ...(sec.hero || {}),\n      visible: sec.hero?.visible ?? true,"
        if t.count(fix_old) == 1:
            backup_write(T, t.replace(fix_old, fix_new, 1))
            print("3c) homepageConfig.ts: hero ke naye fields ab frontend tak pahunchenge (fix laga)")
        else:
            print("3c) homepageConfig.ts: out.hero block nahi mila - mujhe batao"); ok = False

    # 3b) Hero.tsx
    H = fe / "src/app/components/Hero.tsx"
    h = H.read_text(encoding="utf-8")
    if "showAnim" in h:
        print("3b) Hero.tsx: pehle se hai, skip")
    else:
        edits = [
            ('  const hStyle = heroConfig?.style;\n',
             '''  const hStyle = heroConfig?.style;

  // Background media (image/video) + animation switches (set in admin: Banner & Text > Hero)
  const mediaType = heroConfig?.bgMediaType === "video" || heroConfig?.bgMediaType === "image" ? heroConfig.bgMediaType : "none";
  const mediaUrl = (heroConfig?.bgMediaUrl || "").trim();
  const mediaOn = mediaType !== "none" && mediaUrl !== "";
  const rawOpacity = Number(heroConfig?.bgMediaOpacity ?? 100);
  const mediaOpacity = (Number.isFinite(rawOpacity) ? Math.min(Math.max(rawOpacity, 0), 100) : 100) / 100;
  const animMode = heroConfig?.bgAnimation === "on" || heroConfig?.bgAnimation === "off" ? heroConfig.bgAnimation : "auto";
  const showAnim = animMode === "on" ? true : animMode === "off" ? false : !mediaOn;
  const showPlane = showAnim && heroConfig?.showAirplane !== false;
'''),
            ('        {/* Decorative background layer safely clipped to hero section */}\n',
             '''        {/* Admin-set background image / video (transparent via opacity) */}
        {mediaOn && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ opacity: mediaOpacity }} aria-hidden="true">
            {mediaType === "video" ? (
              <video className="h-full w-full object-cover" src={mediaUrl} autoPlay muted loop playsInline preload="auto" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="h-full w-full object-cover" src={mediaUrl} alt="" />
            )}
          </div>
        )}

        {/* Decorative background layer safely clipped to hero section */}
'''),
            ('          <div className="hero-arc pointer-events-none" />\n',
             '          {showAnim && <div className="hero-arc pointer-events-none" />}\n'),
            ('select-none transition-transform duration-300 ease-out">\n',
             'select-none transition-transform duration-300 ease-out">\n          {showAnim && (<>\n'),
            ('          <svg className="fly absolute inset-0 h-full w-full pointer-events-none"',
             '          {showPlane && (\n          <svg className="fly absolute inset-0 h-full w-full pointer-events-none"'),
            ('          </svg>\n\n          {/* Twinkling 4-Point Stars */}',
             '          </svg>\n          )}\n\n          {/* Twinkling 4-Point Stars */}'),
            ('borderColor: "#7b3fa0", animationDelay: "-1s" }} />\n        </div>\n      </div>',
             'borderColor: "#7b3fa0", animationDelay: "-1s" }} />\n          </>)}\n        </div>\n      </div>'),
        ]
        bad = [e[0][:50].strip() for e in edits if h.count(e[0]) != 1]
        if bad:
            print("3b) Hero.tsx: ye jagah nahi mili (file alag ho sakti hai):", bad); ok = False
        else:
            for old, new in edits:
                h = h.replace(old, new, 1)
            backup_write(H, h)
            print("3b) Hero.tsx: media + animation switches laga diye")

print("\nSab ho gaya. Django server + frontend (npm run dev) restart karo, admin mein Ctrl+F5 dabao." if ok
      else "\nKuch jagah skip hui, upar ke messages dekho.")