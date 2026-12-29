import json
import os
import re
import smtplib
import ssl
import urllib.error
import urllib.parse
import urllib.request
from email.message import EmailMessage

from django.conf import settings
from django.contrib import admin
from django.http import JsonResponse
from django.shortcuts import render

LOCAL_PART_RE = re.compile(r"^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$")


def _get_mailcow_cfg():
    url = (os.getenv("MAILCOW_URL", "") or getattr(settings, "MAILCOW_URL", "") or "").strip().rstrip("/")
    api_key = (os.getenv("MAILCOW_API_KEY", "") or getattr(settings, "MAILCOW_API_KEY", "") or "").strip()
    domain = (os.getenv("MAIL_DOMAIN", "") or getattr(settings, "MAIL_DOMAIN", "") or "proeduserv.com").strip().lower()
    if domain.startswith("@"):
        domain = domain[1:]
    return {
        "url": url,
        "api_key": api_key,
        "domain": domain,
        "configured": bool(url and api_key and domain),
    }


def _mc_request(method: str, endpoint: str, payload=None, timeout: float = 12.0):
    cfg = _get_mailcow_cfg()
    if not cfg["configured"]:
        raise RuntimeError("MAILCOW_URL / MAILCOW_API_KEY / MAIL_DOMAIN not configured in .env")
    full_url = f"{cfg['url']}/api/v1/{endpoint}"
    headers = {
        "X-API-Key": cfg["api_key"],
        "Accept": "application/json",
        "User-Agent": "VidyaVista-MailcowClient/1.0",
    }
    data_bytes = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data_bytes = json.dumps(payload).encode("utf-8")

    req = urllib.request.Request(full_url, data=data_bytes, headers=headers, method=method.upper())
    ctx = ssl.create_default_context()
    host = (urllib.parse.urlparse(cfg["url"]).hostname or "").lower()
    if host in ("127.0.0.1", "localhost"):
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE

    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        raw = resp.read().decode("utf-8", errors="replace").strip()
    return json.loads(raw) if raw else []


def _parse_mc_error(res):
    items = res if isinstance(res, list) else ([res] if isinstance(res, dict) else [])
    errs = []
    for it in items:
        if not isinstance(it, dict):
            continue
        if str(it.get("type") or "").lower() in ("danger", "error"):
            msg = it.get("msg")
            if isinstance(msg, list):
                msg = " ".join(str(x) for x in msg)
            errs.append(str(msg or "Mailcow rejected the request."))
    if errs:
        raise RuntimeError("; ".join(errs))


def _list_mailboxes():
    cfg = _get_mailcow_cfg()
    if not cfg["configured"]:
        return {"configured": False, "domain": cfg["domain"], "mailboxes": []}
    raw = _mc_request("GET", "get/mailbox/all")
    rows = raw if isinstance(raw, list) else []
    out = []
    for r in rows:
        if not isinstance(r, dict):
            continue
        email = str(r.get("username") or "").lower()
        dom = str(r.get("domain") or "").lower()
        if not email:
            continue
        quota_b = int(r.get("quota") or 0)
        used_b = int(r.get("quota_used") or 0)
        quota_mb = round(quota_b / (1024 * 1024), 1)
        used_mb = round(used_b / (1024 * 1024), 2)
        pct = round((used_b / quota_b) * 100, 1) if quota_b > 0 else 0
        out.append({
            "email": email,
            "domain": dom,
            "name": str(r.get("name") or ""),
            "quota_mb": quota_mb,
            "used_mb": used_mb,
            "percent_in_use": pct,
            "messages": int(r.get("messages") or 0),
            "active": str(r.get("active") or "0") in ("1", "true", "True"),
        })
    return {"configured": True, "domain": cfg["domain"], "mailboxes": out}


def mailboxes_studio_view(request):
    cfg = _get_mailcow_cfg()
    if request.method == "POST":
        try:
            body = json.loads(request.body.decode("utf-8") or "{}")
            action = (body.get("action") or "").strip()

            if action == "create":
                local = (body.get("local_part") or "").strip().lower()
                domain = (body.get("domain") or cfg["domain"]).strip().lower()
                name = (body.get("name") or local).strip()
                pw = body.get("password") or ""
                quota = int(body.get("quota_mb") or 1024)
                if not LOCAL_PART_RE.match(local):
                    return JsonResponse({"ok": False, "error": "Invalid email username (use letters/numbers/._- only)."}, status=400)
                if len(pw) < 6:
                    return JsonResponse({"ok": False, "error": "Password must be at least 6 characters."}, status=400)
                res = _mc_request("POST", "add/mailbox", {
                    "local_part": local,
                    "domain": domain,
                    "name": name,
                    "quota": str(max(10, quota)),
                    "password": pw,
                    "password2": pw,
                    "active": "1",
                    "force_pw_update": "0",
                    "tls_enforce_in": "0",
                    "tls_enforce_out": "0",
                })
                _parse_mc_error(res)
                return JsonResponse({"ok": True, "message": f"Created {local}@{domain}", **_list_mailboxes()})

            if action == "reset_password":
                email = (body.get("email") or "").strip().lower()
                pw = body.get("password") or ""
                if "@" not in email or len(pw) < 6:
                    return JsonResponse({"ok": False, "error": "Valid email and password (min 6 chars) required."}, status=400)
                res = _mc_request("POST", "edit/mailbox", {
                    "items": [email],
                    "attr": {"password": pw, "password2": pw},
                })
                _parse_mc_error(res)
                return JsonResponse({"ok": True, "message": f"Password updated for {email}", **_list_mailboxes()})

            if action == "toggle_active":
                email = (body.get("email") or "").strip().lower()
                active = bool(body.get("active"))
                res = _mc_request("POST", "edit/mailbox", {
                    "items": [email],
                    "attr": {"active": "1" if active else "0"},
                })
                _parse_mc_error(res)
                return JsonResponse({"ok": True, "message": f"Updated status for {email}", **_list_mailboxes()})

            if action == "delete":
                email = (body.get("email") or "").strip().lower()
                res = _mc_request("POST", "delete/mailbox", [email])
                _parse_mc_error(res)
                return JsonResponse({"ok": True, "message": f"Deleted {email}", **_list_mailboxes()})

            if action == "send_email":
                from_email = (body.get("from_email") or "").strip()
                from_pw = body.get("from_password") or ""
                to_email = (body.get("to_email") or "").strip()
                subject = (body.get("subject") or "").strip()
                message = (body.get("message") or "").strip()
                if not all([from_email, from_pw, to_email, subject, message]):
                    return JsonResponse({"ok": False, "error": "All compose fields (including sender password) are required."}, status=400)
                smtp_host = os.getenv("MAILCOW_SMTP_HOST", "127.0.0.1")
                smtp_port = int(os.getenv("MAILCOW_SMTP_PORT", "587"))
                msg = EmailMessage()
                msg["Subject"] = subject
                msg["From"] = from_email
                msg["To"] = to_email
                msg.set_content(message)
                ctx = ssl.create_default_context()
                ctx.check_hostname = False
                ctx.verify_mode = ssl.CERT_NONE
                with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                    server.ehlo()
                    server.starttls(context=ctx)
                    server.ehlo()
                    server.login(from_email, from_pw)
                    server.send_message(msg)
                return JsonResponse({"ok": True, "message": f"Email sent from {from_email} to {to_email}!"})

            return JsonResponse({"ok": False, "error": "Unsupported action."}, status=400)
        except urllib.error.HTTPError as exc:
            return JsonResponse({"ok": False, "error": f"Mailcow HTTP {exc.code}"}, status=502)
        except Exception as exc:
            return JsonResponse({"ok": False, "error": str(exc)}, status=400)

    try:
        init_data = _list_mailboxes()
        init_err = ""
    except Exception as exc:
        init_data = {"configured": cfg["configured"], "domain": cfg["domain"], "mailboxes": []}
        init_err = str(exc)

    context = {
        **admin.site.each_context(request),
        "title": "Email Accounts & Mailboxes Studio",
        "init_json": json.dumps(init_data),
        "init_error": init_err,
    }
    return render(request, "admin/schools/mailboxes_studio.html", context)
