from django.db import migrations


def clean_play_from_cms(apps, schema_editor):
    # 1. Disable play_school_enabled in CollegeCategorySettings singleton
    try:
        Cfg = apps.get_model("colleges", "CollegeCategorySettings")
        for cfg in Cfg.objects.all():
            changed = False
            if cfg.play_school_enabled:
                cfg.play_school_enabled = False
                changed = True
            if not cfg.engineering_enabled:
                cfg.engineering_enabled = True
                changed = True
            if not cfg.management_enabled:
                cfg.management_enabled = True
                changed = True
            if changed:
                cfg.save()
    except Exception:
        pass

    # 2. Archive legacy Play School rows in schools.School
    try:
        School = apps.get_model("schools", "School")
        School.objects.filter(type__iexact="Play School", is_active=True).update(is_active=False)
        School.objects.filter(type__iexact="play", is_active=True).update(is_active=False)
    except Exception:
        pass

    # 3. Clean stale Play School entries in CMSPage(slug="homepage") sections JSON
    try:
        CMSPage = apps.get_model("schools", "CMSPage")
        for page in CMSPage.objects.filter(slug="homepage"):
            sec = page.sections if isinstance(page.sections, dict) else None
            if not isinstance(sec, dict):
                continue
            changed = False

            nav = sec.get("navbar")
            if isinstance(nav, dict) and isinstance(nav.get("items"), list):
                items = [it for it in nav["items"] if isinstance(it, dict) and "play" not in str(it.get("label", "")).lower()]
                has_eng = any("engineering" in str(it.get("link", "") + it.get("label", "")).lower() for it in items)
                has_mgmt = any("management" in str(it.get("link", "") + it.get("label", "")).lower() for it in items)
                if not has_eng or not has_mgmt or len(items) != len(nav["items"]):
                    new_nav = []
                    inserted = False
                    for it in items:
                        new_nav.append(it)
                        if not inserted and str(it.get("label", "")).strip().lower() == "schools":
                            if not has_eng:
                                new_nav.append({"label": "Engineering", "link": "/schools?type=Engineering", "visible": True})
                            if not has_mgmt:
                                new_nav.append({"label": "Management", "link": "/schools?type=Management", "visible": True})
                            inserted = True
                    if not inserted:
                        if not has_eng:
                            new_nav.append({"label": "Engineering", "link": "/schools?type=Engineering", "visible": True})
                        if not has_mgmt:
                            new_nav.append({"label": "Management", "link": "/schools?type=Management", "visible": True})
                    nav["items"] = new_nav
                    changed = True

            sc = sec.get("searchCard")
            if isinstance(sc, dict) and isinstance(sc.get("tabs"), list):
                tabs = [t for t in sc["tabs"] if isinstance(t, dict) and "play" not in str(t.get("type", "") + t.get("shortLabel", "")).lower()]
                if not any("engineering" in str(t.get("type", "")).lower() for t in tabs):
                    tabs.append({"type": "Engineering Colleges", "shortLabel": "Engineering", "icon": "atom"})
                if not any("management" in str(t.get("type", "")).lower() for t in tabs):
                    tabs.append({"type": "Management Colleges", "shortLabel": "Management", "icon": "bulb"})
                if tabs != sc["tabs"]:
                    sc["tabs"] = tabs
                    changed = True

            tk = sec.get("ticker")
            if isinstance(tk, dict) and isinstance(tk.get("items"), list):
                new_tk = [it for it in tk["items"] if isinstance(it, dict) and "play" not in str(it.get("label", "")).lower()]
                if len(new_tk) != len(tk["items"]):
                    tk["items"] = new_tk
                    changed = True

            fyf = sec.get("findYourFit")
            if isinstance(fyf, dict) and isinstance(fyf.get("cards"), list):
                cards = [c for c in fyf["cards"] if isinstance(c, dict) and "play" not in str(c.get("title", "") + c.get("link", "")).lower()]
                if not any("engineering" in str(c.get("title", "")).lower() for c in cards):
                    cards.append({"title": "Engineering Colleges", "description": "Compare top B.Tech & M.Tech campuses by cutoffs, fees and placements.", "link": "/schools?type=Engineering", "image": "", "icon": "atom"})
                if not any("management" in str(c.get("title", "")).lower() for c in cards):
                    cards.append({"title": "Management Colleges", "description": "Explore MBA & PGDM institutions with ROI, CAT/MAT cutoffs and recruiters.", "link": "/schools?type=Management", "image": "", "icon": "bulb"})
                if cards != fyf["cards"]:
                    fyf["cards"] = cards
                    changed = True

            ft = sec.get("footer")
            if isinstance(ft, dict) and isinstance(ft.get("regions"), list):
                for reg in ft["regions"]:
                    if isinstance(reg, dict) and isinstance(reg.get("types"), list):
                        orig_t = list(reg["types"])
                        tlist = [t for t in orig_t if "play" not in str(t).lower()]
                        if "Engineering Colleges" not in tlist:
                            tlist.append("Engineering Colleges")
                        if "Management Colleges" not in tlist:
                            tlist.append("Management Colleges")
                        if tlist != orig_t:
                            reg["types"] = tlist
                            changed = True

            if changed:
                page.sections = sec
                page.save()
    except Exception:
        pass


class Migration(migrations.Migration):

    dependencies = [
        ("colleges", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(clean_play_from_cms, migrations.RunPython.noop),
    ]
