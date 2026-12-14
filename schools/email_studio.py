import copy
import json
import re
from django.utils.html import strip_tags

from django.conf import settings
from django.contrib import admin
from django.core.mail import EmailMultiAlternatives
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import render

from .models import CMSPage, Owner, ParentProfile, School, SchoolAccount
from .site_studio_admin import get_site_settings


import json as _json_mod
import os as _os_mod
import smtplib as _smtplib
import socket as _socket
import urllib.request as _urllib_req
import urllib.error as _urllib_err
from email.mime.multipart import MIMEMultipart as _MIMEMultipart
from email.mime.text import MIMEText as _MIMEText


def _ipv4_connect(self, host="localhost", port=0, source_address=None):
    last_err = None
    for family, socktype, proto, _canon, sockaddr in _socket.getaddrinfo(host, port, _socket.AF_INET, _socket.SOCK_STREAM):
        sock = None
        try:
            sock = _socket.socket(family, socktype, proto)
            sock.settimeout(self.timeout)
            if source_address:
                sock.bind(source_address)
            sock.connect(sockaddr)
            return sock
        except OSError as exc:
            last_err = exc
            if sock is not None:
                try:
                    sock.close()
                except Exception:
                    pass
    if last_err is not None:
        raise last_err
    raise OSError(f"Could not resolve IPv4 address for {host}:{port}")


class _IPv4SMTP(_smtplib.SMTP):
    def _get_socket(self, host, port, timeout):
        return _ipv4_connect(self, host, port, self.source_address)


class _IPv4SMTP_SSL(_smtplib.SMTP_SSL):
    def _get_socket(self, host, port, timeout):
        sock = _ipv4_connect(self, host, port, self.source_address)
        return self.context.wrap_socket(sock, server_hostname=self._host)


def _post_json_https(url: str, payload: dict, headers: dict, timeout: int = 18):
    req = _urllib_req.Request(
        url,
        data=_json_mod.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json", **headers},
        method="POST",
    )
    with _urllib_req.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="ignore")
        return resp.status, raw


def send_vidyavista_email(to_email: str, subject: str, html_body: str, plain_body: str = "", from_email: str = "", bcc_list=None):
    """
    Render-safe email sender for VidyaVista:
    1. EMAIL_WEBHOOK_URL (Google Apps Script HTTPS Port 443)
    2. BREVO_API_KEY (HTTPS Port 443)
    3. RESEND_API_KEY (HTTPS Port 443)
    4. IPv4-only SMTP fallback
    Returns (ok: bool, err: str)
    """
    to_email = (to_email or "").strip()
    if not to_email or "@" not in to_email:
        return False, "Missing recipient email"

    if not plain_body:
        import html as _html_mod
        _c_txt = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", html_body or "")
        _c_txt = re.sub(r"(?i)<br\s*/?>|</(p|div|tr|li|h[1-6]|table)>", "\n", _c_txt)
        _c_txt = _html_mod.unescape(strip_tags(_c_txt))
        plain_body = "\n".join([re.sub(r"[ \t]+", " ", ln).strip() for ln in _c_txt.splitlines() if ln.strip()]) or subject

    sender_email = (
        from_email
        or _os_mod.environ.get("DEFAULT_FROM_EMAIL")
        or _os_mod.environ.get("EMAIL_HOST_USER")
        or getattr(settings, "DEFAULT_FROM_EMAIL", "")
        or "noreply@vidyavista.in"
    ).strip()
    if "<" in sender_email and ">" in sender_email:
        pure_sender = sender_email.split("<", 1)[1].split(">", 1)[0].strip()
    else:
        pure_sender = sender_email

    # 1. Google Apps Script / Generic HTTPS Webhook
    webhook_url = (_os_mod.environ.get("EMAIL_WEBHOOK_URL") or "").strip()
    if webhook_url:
        try:
            st, raw = _post_json_https(
                webhook_url,
                {
                    "to": to_email,
                    "subject": subject,
                    "html": html_body,
                    "text": plain_body,
                    "from_name": "VidyaVista",
                    "from_email": pure_sender,
                    "reply_to": pure_sender,
                    "secret": _os_mod.environ.get("EMAIL_WEBHOOK_SECRET", ""),
                },
                {},
            )
            if 200 <= st < 300:
                if bcc_list:
                    for b in bcc_list:
                        if b and "@" in b and b.lower() != to_email.lower():
                            try:
                                _post_json_https(
                                    webhook_url,
                                    {
                                        "to": b,
                                        "subject": f"[Copy] {subject}",
                                        "html": html_body,
                                        "text": plain_body,
                                        "from_name": "VidyaVista",
                                        "secret": _os_mod.environ.get("EMAIL_WEBHOOK_SECRET", ""),
                                    },
                                    {},
                                )
                            except Exception:
                                pass
                return True, ""
            return False, f"Webhook returned HTTP {st}: {raw[:160]}"
        except Exception as exc:
            return False, f"Webhook error: {exc}"

    # 2. Brevo Transactional API (HTTPS 443)
    brevo_key = (_os_mod.environ.get("BREVO_API_KEY") or "").strip()
    if brevo_key:
        try:
            _env_brevo_s = (_os_mod.environ.get("BREVO_SENDER_EMAIL") or "").strip()
            _free_d = ("@gmail.com", "@yahoo.com", "@outlook.com", "@hotmail.com")
            _use_brevo_sender = _env_brevo_s if (_env_brevo_s and "@" in _env_brevo_s and not _env_brevo_s.lower().endswith(_free_d) and (pure_sender.lower() == "noreply@vidyavista.in" or pure_sender.lower().endswith(_free_d))) else pure_sender
            body = {
                "sender": {"name": "VidyaVista", "email": _use_brevo_sender},
                "replyTo": {"name": "VidyaVista", "email": pure_sender if "@" in pure_sender else _use_brevo_sender},
                "to": [{"email": to_email}],
                "subject": subject,
                "htmlContent": html_body,
                "textContent": plain_body,
            }
            if bcc_list:
                valid_bcc = [{"email": b} for b in bcc_list if b and "@" in b and b.lower() != to_email.lower()]
                if valid_bcc:
                    body["bcc"] = valid_bcc
            st, raw = _post_json_https("https://api.brevo.com/v3/smtp/email", body, {"api-key": brevo_key})
            if 200 <= st < 300:
                return True, ""
            return False, f"Brevo HTTP {st}: {raw[:160]}"
        except Exception as exc:
            return False, f"Brevo error: {exc}"

    # 3. Resend API (HTTPS 443)
    resend_key = (_os_mod.environ.get("RESEND_API_KEY") or "").strip()
    if resend_key:
        try:
            custom_from = (from_email or "").strip()
            _env_rs = (_os_mod.environ.get("RESEND_FROM_EMAIL") or "").strip()
            _free_dr = ("@gmail.com", "@yahoo.com", "@outlook.com", "@hotmail.com")
            if _env_rs and not _env_rs.lower().endswith(_free_dr) and (not custom_from or custom_from.lower() == "noreply@vidyavista.in" or custom_from.lower().endswith(_free_dr)):
                from_hdr = _env_rs if "<" in _env_rs else f"VidyaVista <{_env_rs}>"
            elif custom_from and custom_from.lower() != "noreply@vidyavista.in":
                from_hdr = custom_from if "<" in custom_from else f"VidyaVista <{pure_sender}>"
            else:
                from_hdr = _env_rs or f"VidyaVista <{pure_sender}>"
            body = {"from": from_hdr, "reply_to": pure_sender, "to": [to_email], "subject": subject, "html": html_body, "text": plain_body}
            if bcc_list:
                valid_bcc = [b for b in bcc_list if b and "@" in b and b.lower() != to_email.lower()]
                if valid_bcc:
                    body["bcc"] = valid_bcc
            st, raw = _post_json_https("https://api.resend.com/emails", body, {"Authorization": f"Bearer {resend_key}"})
            if 200 <= st < 300:
                return True, ""
            return False, f"Resend HTTP {st}: {raw[:160]}"
        except Exception as exc:
            return False, f"Resend error: {exc}"

    # 4. IPv4-only SMTP fallback
    host = (_os_mod.environ.get("EMAIL_HOST") or getattr(settings, "EMAIL_HOST", "") or "").strip()
    user = (_os_mod.environ.get("EMAIL_HOST_USER") or getattr(settings, "EMAIL_HOST_USER", "") or "").strip()
    password = (_os_mod.environ.get("EMAIL_HOST_PASSWORD") or getattr(settings, "EMAIL_HOST_PASSWORD", "") or "").strip()
    port = int(_os_mod.environ.get("EMAIL_PORT") or getattr(settings, "EMAIL_PORT", 587) or 587)
    use_ssl = str(_os_mod.environ.get("EMAIL_USE_SSL", getattr(settings, "EMAIL_USE_SSL", False))).lower() in ("1", "true", "yes")
    use_tls = str(_os_mod.environ.get("EMAIL_USE_TLS", getattr(settings, "EMAIL_USE_TLS", True))).lower() in ("1", "true", "yes")

    if not host or not user or not password or "your-" in user or "example" in user:
        return False, "SMTP/Webhook not configured"

    try:
        msg = _MIMEMultipart("alternative")
        msg["Subject"] = subject
        from email.utils import formatdate as _fmt_date, make_msgid as _mk_msgid
        msg["From"] = f"VidyaVista <{pure_sender}>"
        msg["Reply-To"] = pure_sender
        msg["To"] = to_email
        msg["Date"] = _fmt_date(localtime=True)
        msg["Message-ID"] = _mk_msgid(domain=pure_sender.split("@")[-1] if "@" in pure_sender else "vidyavista.in")
        msg.attach(_MIMEText(plain_body, "plain", "utf-8"))
        msg.attach(_MIMEText(html_body, "html", "utf-8"))
        rcpts = [to_email] + [b for b in (bcc_list or []) if b and "@" in b]
        if use_ssl or port == 465:
            with _IPv4SMTP_SSL(host, port, timeout=15) as srv:
                srv.login(user, password)
                srv.sendmail(pure_sender, rcpts, msg.as_string())
        else:
            with _IPv4SMTP(host, port, timeout=15) as srv:
                if use_tls:
                    srv.starttls()
                srv.login(user, password)
                srv.sendmail(pure_sender, rcpts, msg.as_string())
        return True, ""
    except Exception as exc:
        return False, str(exc)


def render_vv_branded_email(badge: str, title: str, greeting: str, paragraphs, highlights=None, cta_label: str = "", cta_url: str = "", accent: str = "#0A5C91", note: str = "") -> str:
    p_html = "".join(
        f'<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#334155;">{p}</p>'
        for p in (paragraphs or [])
    )
    hl_html = ""
    if highlights:
        rows = "".join(
            f'<tr>'
            f'<td style="padding:8px 12px;font-size:13px;font-weight:700;color:#475569;border-bottom:1px solid #e2e8f0;width:38%;">{k}</td>'
            f'<td style="padding:8px 12px;font-size:13px;font-weight:600;color:#0B2A47;border-bottom:1px solid #e2e8f0;">{v}</td>'
            f'</tr>'
            for k, v in highlights
        )
        hl_html = (
            '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" '
            'style="margin:18px 0;background:#F6FAFD;border:1px solid #DCE8F4;border-radius:12px;border-collapse:separate;overflow:hidden;">'
            f'{rows}</table>'
        )
    cta_html = ""
    if cta_label and cta_url:
        cta_html = (
            '<div style="margin:24px 0 10px;text-align:center;">'
            f'<a href="{cta_url}" style="display:inline-block;padding:13px 28px;background:{accent};color:#ffffff;'
            'font-size:14px;font-weight:700;text-decoration:none;border-radius:10px;letter-spacing:0.2px;">'
            f'{cta_label}</a></div>'
        )
    note_html = (
        f'<p style="margin:16px 0 0;padding:12px 14px;background:#fff7ed;border-left:4px solid #C8104F;'
        f'border-radius:6px;font-size:12.5px;line-height:1.55;color:#7c2d12;">{note}</p>'
        if note else ""
    )
    return (
        '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
        '<body style="margin:0;padding:0;background:#EEF4FA;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#EEF4FA;padding:28px 12px;">'
        '<tr><td align="center">'
        '<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 12px 34px rgba(11,42,71,0.12);border:1px solid #DCE8F4;">'
        '<tr><td style="background:linear-gradient(135deg,#0B2A47 0%,#0A5C91 60%,#0795DC 100%);padding:26px 32px;text-align:left;">'
        '<div style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.16);color:#E0F2FE;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;">'
        f'{badge}</div>'
        '<div style="margin-top:12px;font-size:23px;font-weight:800;color:#ffffff;letter-spacing:-0.3px;">VidyaVista</div>'
        '<div style="margin-top:3px;font-size:12.5px;color:#BAE6FD;">India\'s Trusted School Discovery &amp; Admissions Portal</div>'
        '</td></tr>'
        '<tr><td style="padding:30px 32px 26px;">'
        f'<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:#0B2A47;font-weight:800;">{title}</h1>'
        f'<p style="margin:0 0 14px;font-size:15px;font-weight:700;color:#0B2A47;">{greeting}</p>'
        f'{p_html}{hl_html}{cta_html}{note_html}'
        '</td></tr>'
        '<tr><td style="background:#F8FAFC;padding:18px 32px;border-top:1px solid #E2E8F0;text-align:center;">'
        '<p style="margin:0 0 6px;font-size:12px;color:#64748B;">Need help? Write to us or visit <a href="https://vidyavista.vercel.app" style="color:#0A5C91;font-weight:700;text-decoration:none;">vidyavista.vercel.app</a></p>'
        '<p style="margin:0;font-size:11px;color:#94A3B8;">&copy; VidyaVista &bull; Verified Boarding, Day &amp; Play Schools Across India</p>'
        '</td></tr></table></td></tr></table></body></html>'
    )


VV_BRANDED_DEFAULT_TEMPLATES = {
    "otp": {
        "name": "Email OTP Verification",
        "event": "Triggered when a Parent or School Owner requests an email OTP",
        "recipient": "User",
        "subject": "Your VidyaVista Verification Code: {otp_code}",
        "body": render_vv_branded_email(
            "Security Verification",
            "Verify Your Email Address",
            "Hello,",
            [
                "Use the 6-digit verification code below to complete your VidyaVista registration:",
                '<div style="margin:20px 0;text-align:center;"><span style="display:inline-block;padding:14px 32px;background:#F0F7FF;border:2px dashed #0A5C91;border-radius:14px;font-size:32px;font-weight:900;letter-spacing:10px;color:#0B2A47;">{otp_code}</span></div>',
                "Enter this code on the verification screen to continue creating your account.",
            ],
            accent="#0A5C91",
            note="This OTP is valid for 10 minutes. Never share your verification code with anyone.",
        ),
        "enabled": True,
    },
    "school_registration": {
        "name": "School Registration (Pending Verification)",
        "event": "Triggered when a School Owner registers on VidyaVista",
        "recipient": "School Owner",
        "subject": "Registration Received (Pending Verification) — {school_name} | VidyaVista",
        "body": render_vv_branded_email(
            "Verification Pending",
            "Your School Owner Registration Is Under Review",
            "Hello {name},",
            [
                "Thank you for registering <strong>{school_name}</strong> on VidyaVista. Your email is verified and your application is currently <strong>pending review</strong> by our Super Admin team.",
                "We follow a secure 2-step approval workflow: first we verify your <strong>Owner Account</strong>, and then our team approves and links your <strong>School Listing</strong> so your campus goes live.",
            ],
            highlights=[
                ("Owner Name", "{name}"),
                ("School Name", "{school_name}"),
                ("Account Status", "Pending Admin Approval"),
            ],
            cta_label="Open School Partner Portal",
            cta_url="https://vidyavista.vercel.app/login?role=school",
            accent="#0A5C91",
            note="You will receive separate confirmation emails as soon as your Owner Account is approved and when your School Listing is approved.",
        ),
        "enabled": True,
    },
    "owner_approval": {
        "name": "Stage 1: Owner Account Approved",
        "event": "Triggered when Admin approves the School Owner account",
        "recipient": "School Owner",
        "subject": "Owner Account Approved — Welcome to VidyaVista, {name}!",
        "body": render_vv_branded_email(
            "Stage 1 Approved",
            "Your School Owner Account Is Approved!",
            "Congratulations {name},",
            [
                "Great news! Your <strong>School Owner Account</strong> on VidyaVista has been verified and approved by our Admin team.",
                "You can now sign in to your School Dashboard. Your school listing (<strong>{school_name}</strong>) will be activated as soon as Admin completes Stage 2 school approval.",
            ],
            highlights=[
                ("Owner Account", "Approved"),
                ("Requested School", "{school_name}"),
                ("Next Step", "Stage 2 School Listing Approval"),
            ],
            cta_label="Sign In to School Dashboard",
            cta_url="https://vidyavista.vercel.app/login?role=school",
            accent="#059669",
        ),
        "enabled": True,
    },
    "school_approval": {
        "name": "Stage 2: School Listing Approved",
        "event": "Triggered when Admin approves & links the School Listing",
        "recipient": "School Owner",
        "subject": "School Listing Approved & Live: {school_name} | VidyaVista",
        "body": render_vv_branded_email(
            "Stage 2 Approved & Live",
            "{school_name} Is Now Live on VidyaVista!",
            "Congratulations {name},",
            [
                "Your school listing for <strong>{school_name}</strong> has been approved and officially linked to your School Owner Dashboard.",
                "You can now update annual fees, gallery photos, academic highlights, admission timelines, and respond to verified parent enquiries.",
            ],
            highlights=[
                ("School Name", "{school_name}"),
                ("Listing Status", "Approved & Linked Live"),
            ],
            cta_label="Manage Your School Dashboard",
            cta_url="https://vidyavista.vercel.app/school-dashboard",
            accent="#059669",
        ),
        "enabled": True,
    },
    "school_rejection": {
        "name": "School Application Update (Rejected)",
        "event": "Triggered when Admin rejects a School application",
        "recipient": "School Owner",
        "subject": "Update on your VidyaVista school registration — {school_name}",
        "body": render_vv_branded_email(
            "Application Update",
            "Action Required on Your School Registration",
            "Hello {name},",
            [
                "Thank you for submitting your registration for <strong>{school_name}</strong> on VidyaVista. We could not approve your request at this time.",
                "Please review the note below and contact our partner support team with updated verification details.",
            ],
            highlights=[
                ("School", "{school_name}"),
                ("Reason", "{reason}"),
            ],
            cta_label="Visit VidyaVista",
            cta_url="https://vidyavista.vercel.app/login?role=school",
            accent="#C8104F",
        ),
        "enabled": True,
    },
    "parent_registration": {
        "name": "Parent Registration Congratulations",
        "event": "Triggered when a Parent registers on VidyaVista",
        "recipient": "Registered Parent",
        "subject": "Congratulations {name}! Welcome to VidyaVista",
        "body": render_vv_branded_email(
            "Welcome Parent",
            "Congratulations! Your Parent Account Is Ready",
            "Hello {name},",
            [
                "Welcome to <strong>VidyaVista</strong>! Your parent account has been created successfully.",
                "Now you can shortlist top boarding, day, and play schools across India, compare verified fee structures, submit authentic parent reviews, and track admission enquiries from one dashboard.",
            ],
            highlights=[
                ("Parent Name", "{name}"),
                ("Account Status", "Active & Ready"),
            ],
            cta_label="Explore Top Schools",
            cta_url="https://vidyavista.vercel.app/boarding-schools/india",
            accent="#0A5C91",
        ),
        "enabled": True,
    },
    "parent_approval": {
        "name": "Parent Approval",
        "event": "Triggered when Admin approves a Parent account",
        "recipient": "Parent",
        "subject": "Your VidyaVista parent account is approved!",
        "body": render_vv_branded_email(
            "Account Active",
            "Your VidyaVista Parent Account Is Approved",
            "Hello {name},",
            ["Your parent account on VidyaVista is verified and ready to use for shortlisting, reviews, and admission enquiries."],
            cta_label="Open Parent Dashboard",
            cta_url="https://vidyavista.vercel.app/parent-dashboard",
            accent="#059669",
        ),
        "enabled": True,
    },
    "parent_rejection": {
        "name": "Parent Rejection",
        "event": "Triggered when Admin rejects a Parent account",
        "recipient": "Parent",
        "subject": "Update on your VidyaVista account",
        "body": render_vv_branded_email(
            "Account Update",
            "Update on Your VidyaVista Account",
            "Hello {name},",
            ["Your account request could not be approved at this time. Reason: {reason}"],
            accent="#C8104F",
        ),
        "enabled": True,
    },
    "enquiry_received": {
        "name": "New Enquiry Notification (To School)",
        "event": "Triggered when a parent submits an enquiry form",
        "recipient": "School",
        "subject": "New Admission Enquiry for {school_name} ({class_name})",
        "body": render_vv_branded_email(
            "New Admission Lead",
            "New Parent Enquiry Received!",
            "Hello {school_name} Admissions Team,",
            [
                "A parent has submitted a fresh admission enquiry for <strong>{school_name}</strong> on VidyaVista.",
                "Log in to your School Dashboard to review the enquiry and respond promptly.",
            ],
            highlights=[
                ("School", "{school_name}"),
                ("Class / Grade", "{class_name}"),
                ("City", "{city}"),
            ],
            cta_label="View Enquiry in School Dashboard",
            cta_url="https://vidyavista.vercel.app/school-dashboard",
            accent="#C8104F",
            note="Parent contact details are protected for privacy and accessible inside your verified School Dashboard.",
        ),
        "enabled": True,
    },
    "enquiry_confirmation": {
        "name": "Admission Enquiry Confirmation (To Parent)",
        "event": "Triggered when a parent submits an admission enquiry",
        "recipient": "Parent",
        "subject": "Enquiry Sent to {school_name} | VidyaVista",
        "body": render_vv_branded_email(
            "Enquiry Confirmed",
            "Your Admission Enquiry Has Been Submitted!",
            "Hello {name},",
            [
                "Thank you for enquiring about <strong>{school_name}</strong> via VidyaVista.",
                "Our partner school admissions team has received your enquiry and will connect with you regarding fees, campus visits, and admission dates.",
            ],
            highlights=[
                ("School", "{school_name}"),
                ("Class / Grade", "{class_name}"),
                ("City", "{city}"),
            ],
            cta_label="Track in Parent Dashboard",
            cta_url="https://vidyavista.vercel.app/parent-dashboard",
            accent="#0A5C91",
        ),
        "enabled": True,
    },
    "shortlist_added": {
        "name": "School Shortlisted Confirmation",
        "event": "Triggered when a logged-in Parent shortlists a school",
        "recipient": "Parent",
        "subject": "Saved to Your Shortlist: {school_name} | VidyaVista",
        "body": render_vv_branded_email(
            "Shortlist Saved",
            "{school_name} Added to Your Shortlist",
            "Hello {name},",
            [
                "You have saved <strong>{school_name}</strong> to your VidyaVista Parent Shortlist.",
                "Compare fees, boards, facilities, and parent reviews side-by-side anytime from your Parent Dashboard.",
            ],
            highlights=[
                ("Shortlisted School", "{school_name}"),
                ("Location", "{city}"),
            ],
            cta_label="View My Shortlist",
            cta_url="https://vidyavista.vercel.app/parent-dashboard",
            accent="#C8104F",
        ),
        "enabled": True,
    },
    "review_submitted": {
        "name": "Parent Review Submitted (To Parent)",
        "event": "Triggered when a logged-in Parent submits a school review",
        "recipient": "Parent",
        "subject": "Thank You for Reviewing {school_name} | VidyaVista",
        "body": render_vv_branded_email(
            "Review Received",
            "Thank You for Sharing Your Verified Review!",
            "Hello {name},",
            [
                "Thank you for submitting a <strong>{rating}/5 star</strong> review for <strong>{school_name}</strong> on VidyaVista.",
                "Our moderation team is reviewing your feedback. Once verified, it will be published live with a Verified Badge to help other parents make informed decisions.",
            ],
            highlights=[
                ("School", "{school_name}"),
                ("Your Rating", "{rating} / 5 Stars"),
                ("Status", "Pending Moderation"),
            ],
            cta_label="Open Parent Dashboard",
            cta_url="https://vidyavista.vercel.app/parent-dashboard",
            accent="#0A5C91",
        ),
        "enabled": True,
    },
    "review_submitted_admin": {
        "name": "New School Review Alert (To Admin)",
        "event": "Triggered when a parent submits a review for moderation",
        "recipient": "Admin",
        "subject": "[Moderation] New {rating}-Star Review for {school_name}",
        "body": render_vv_branded_email(
            "Review Moderation",
            "New Parent Review Awaiting Approval",
            "Hello VidyaVista Admin,",
            ["A logged-in parent has submitted a new review for <strong>{school_name}</strong>."],
            highlights=[
                ("Reviewer", "{name}"),
                ("School", "{school_name}"),
                ("Rating", "{rating} / 5"),
                ("Comment", "{comment}"),
            ],
            cta_label="Moderate in Django Admin",
            cta_url="https://vidyavista.vercel.app",
            accent="#0B2A47",
        ),
        "enabled": True,
    },
    "counsellor_request": {
        "name": "Counsellor Callback Confirmation (To Parent)",
        "event": "Triggered when a parent submits a Counsellor Request form",
        "recipient": "Parent",
        "subject": "We Received Your Free Counselling Request | VidyaVista",
        "body": render_vv_branded_email(
            "Free Counselling Confirmed",
            "Our School Admission Expert Will Call You Shortly!",
            "Hello {name},",
            [
                "Thank you for requesting free school admission counselling on <strong>VidyaVista</strong>.",
                "Our expert counsellor will connect with you shortly to help shortlist the right schools matching your preferred city, board, and budget.",
            ],
            highlights=[
                ("Name", "{name}"),
                ("Mobile", "{mobile}"),
                ("Class / City", "{child_class} • {city}"),
                ("Board / Budget", "{board} • {budget}"),
            ],
            cta_label="Browse Top Schools",
            cta_url="https://vidyavista.vercel.app/boarding-schools/india",
            accent="#C8104F",
        ),
        "enabled": True,
    },
    "counsellor_request_admin": {
        "name": "New Counsellor Lead Alert (To Admin)",
        "event": "Triggered when a Counsellor Request form is submitted",
        "recipient": "Admin",
        "subject": "[Counsellor Lead] {name} ({mobile}) — {city}",
        "body": render_vv_branded_email(
            "Counsellor Lead",
            "New Free Counselling Request Received",
            "Hello VidyaVista Counsellor Team,",
            ["A parent has submitted a callback request via the website Counsellor form."],
            highlights=[
                ("Parent Name", "{name}"),
                ("Mobile", "{mobile}"),
                ("Email", "{email}"),
                ("Child Class", "{child_class}"),
                ("City / Board", "{city} • {board}"),
                ("Budget / Notes", "{budget} — {notes}"),
                ("Source", "{source}"),
            ],
            accent="#0B2A47",
        ),
        "enabled": True,
    },
    "plan_purchase": {
        "name": "Plan Purchase",
        "event": "Triggered when a School purchases a membership plan",
        "recipient": "School",
        "subject": "Plan Activated: {plan_name} for {school_name} | VidyaVista",
        "body": render_vv_branded_email(
            "Plan Activated",
            "Your Membership Plan Is Now Active!",
            "Hello {name},",
            [
                "Thank you for activating the <strong>{plan_name}</strong> plan for <strong>{school_name}</strong>.",
                "All plan benefits and lead credits are now live in your School Dashboard.",
            ],
            highlights=[
                ("School", "{school_name}"),
                ("Plan", "{plan_name}"),
                ("Amount Paid", "₹{amount}"),
            ],
            cta_label="Open School Dashboard",
            cta_url="https://vidyavista.vercel.app/school-dashboard",
            accent="#059669",
        ),
        "enabled": True,
    },
    "broadcast_promo": {
        "name": "Admission Season Promotion",
        "event": "Broadcast / Promotion template",
        "recipient": "Owners / Parents / Both",
        "subject": "Admissions 2027-28 Open on VidyaVista!",
        "body": render_vv_branded_email(
            "Admissions 2027-28",
            "Discover Top Verified Schools Across India",
            "Hello {name},",
            [
                "Admissions for the 2027-28 academic session are now open across top boarding, day, and play schools on VidyaVista.",
                "Compare verified fee structures, curriculum details, and authentic parent reviews today.",
            ],
            cta_label="Explore Schools on VidyaVista",
            cta_url="https://vidyavista.vercel.app",
            accent="#0A5C91",
        ),
        "enabled": True,
    },
}


DEFAULT_EMAIL_TEMPLATES = VV_BRANDED_DEFAULT_TEMPLATES


def get_email_templates():
    page, _ = CMSPage.objects.get_or_create(
        slug="email-templates-registry",
        defaults={
            "title": "Email Templates Registry",
            "category": "explore",
            "sections": copy.deepcopy(DEFAULT_EMAIL_TEMPLATES),
            "is_published": True,
        },
    )
    raw = page.sections if isinstance(page.sections, dict) else {}
    merged = copy.deepcopy(DEFAULT_EMAIL_TEMPLATES)
    for k, v in raw.items():
        if isinstance(v, dict):
            if k in merged:
                saved_body = str(v.get('body') or '')
                if '<!DOCTYPE html>' not in saved_body:
                    # Upgrade legacy plain-text default to branded HTML UI while preserving enabled flag
                    merged[k]['enabled'] = v.get('enabled', True)
                else:
                    merged[k].update(v)
            else:
                merged[k] = v
    return page, merged


def _render_str(tpl, ctx):
    out = tpl or ""
    for k, v in (ctx or {}).items():
        out = out.replace("{" + str(k) + "}", str(v if v is not None else ""))
    return out


def send_templated_email(template_key, recipient_email, context=None, cc_lead=False):
    """Send an email using the editable template + Site Settings EmailSettings."""
    if not recipient_email:
        return False
    _, templates = get_email_templates()
    tpl = templates.get(template_key)
    if not tpl or tpl.get("enabled") is False:
        return False

    _, site_cfg = get_site_settings()
    es = site_cfg.get("emailSettings") or {}
    from_email = es.get("fromEmail") or getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@vidyavista.in")
    to_list = [recipient_email]
    bcc_list = []
    if cc_lead and es.get("leadEmail"):
        bcc_list.append(es["leadEmail"])

    subj = _render_str(tpl.get("subject", ""), context)
    html_body = _render_str(tpl.get("body", ""), context)
    plain_body = strip_tags(re.sub(r"<br\s*/?>|</p>|</div>|</tr>", "\n", html_body))
    ok, _err = send_vidyavista_email(
        to_email=recipient_email,
        subject=subj,
        html_body=html_body,
        plain_body=plain_body,
        from_email=from_email,
        bcc_list=bcc_list,
    )
    return ok


def email_templates_studio_view(request):
    page, templates = get_email_templates()

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        action = payload.get("action", "save")
        key = (payload.get("key") or "").strip()

        if action == "reset" and key in DEFAULT_EMAIL_TEMPLATES:
            templates[key] = copy.deepcopy(DEFAULT_EMAIL_TEMPLATES[key])
            page.sections = templates
            page.save()
            return JsonResponse({"ok": True, "message": f'Reset "{key}" to default!', "templates": templates})

        if action == "delete" and key and key not in DEFAULT_EMAIL_TEMPLATES:
            templates.pop(key, None)
            page.sections = templates
            page.save()
            return JsonResponse({"ok": True, "message": f'Deleted template "{key}"!', "templates": templates})

        if action == "save" and key:
            templates[key] = payload.get("data") or {}
            page.sections = templates
            page.is_published = True
            page.save()
            return JsonResponse({"ok": True, "message": f'Saved template "{key}"!', "templates": templates})

        return JsonResponse({"ok": False, "error": "Unsupported action"}, status=400)

    context = {
        **admin.site.each_context(request),
        "title": "Email Templates Studio",
        "templates_json": json.dumps(templates),
        "default_keys_json": json.dumps(list(DEFAULT_EMAIL_TEMPLATES.keys())),
    }
    return render(request, "admin/schools/email_templates_studio.html", context)


def _broadcast_recipients(audience="both", state="", city=""):
    emails = {}
    if audience in ("owners", "both"):
        qs = SchoolAccount.objects.select_related("user", "school").all()
        if state:
            qs = qs.filter(Q(school__state__iexact=state) | Q(requested_school__state__iexact=state))
        if city:
            qs = qs.filter(Q(school__city__iexact=city) | Q(requested_school__city__iexact=city))
        for sa in qs:
            em = ((sa.user.email if sa.user else "") or "").strip().lower()
            if em:
                emails[em] = {
                    "email": em,
                    "name": getattr(sa, "owner_name", "") or getattr(sa, "contact_name", "") or (sa.user.get_full_name() if sa.user else "") or "School Partner",
                    "school_name": (sa.school.name if sa.school else "") or getattr(sa, "requested_school_name", "") or "Your School",
                    "role": "Owner",
                }
        # Also include Owner emails
        o_qs = Owner.objects.exclude(email="")
        for ow in o_qs:
            em = ow.email.strip().lower()
            if em and em not in emails:
                emails[em] = {"email": em, "name": ow.name or "School Partner", "school_name": "Your School", "role": "Owner"}

    if audience in ("parents", "both"):
        p_qs = ParentProfile.objects.select_related("user").all()
        if state:
            p_qs = p_qs.filter(preferred_city__iexact=city) if city else p_qs
        if city:
            p_qs = p_qs.filter(preferred_city__iexact=city)
        for pp in p_qs:
            em = (pp.email or (pp.user.email if pp.user else "") or "").strip().lower()
            if em and em not in emails:
                emails[em] = {
                    "email": em,
                    "name": getattr(pp, "full_name", "") or getattr(pp, "name", "") or (pp.user.get_full_name() if pp.user else "") or "Parent",
                    "school_name": "",
                    "role": "Parent",
                }
    return list(emails.values())


def broadcast_studio_view(request):
    _, templates = get_email_templates()
    _, site_cfg = get_site_settings()
    es = site_cfg.get("emailSettings") or {}

    if request.method == "GET" and request.GET.get("mode") == "preview_count":
        aud = request.GET.get("audience") or "both"
        st = (request.GET.get("state") or "").strip()
        ct = (request.GET.get("city") or "").strip()
        recips = _broadcast_recipients(aud, st, ct)
        return JsonResponse({"ok": True, "count": len(recips), "sample": recips[:5]})

    if request.method == "POST":
        try:
            payload = json.loads(request.body.decode("utf-8"))
        except Exception:
            return JsonResponse({"ok": False, "error": "Invalid JSON"}, status=400)

        tpl_key = (payload.get("templateKey") or "").strip()
        if not tpl_key or tpl_key not in templates:
            return JsonResponse({"ok": False, "error": "Please select an email template before sending."}, status=400)

        aud = payload.get("audience") or "both"
        st = (payload.get("state") or "").strip()
        ct = (payload.get("city") or "").strip()
        recips = _broadcast_recipients(aud, st, ct)
        if not recips:
            return JsonResponse({"ok": False, "error": "No recipients matched the selected filters."}, status=400)

        tpl = templates[tpl_key]
        from_email = es.get("fromEmail") or getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@vidyavista.in")
        sent = 0
        for r in recips:
            subj = _render_str(tpl.get("subject", ""), r)
            html_body = _render_str(tpl.get("body", ""), r)
            plain_body = strip_tags(re.sub(r"<br\s*/?>|</p>|</div>|</tr>", "\n", html_body))
            try:
                msg = EmailMultiAlternatives(subject=subj, body=plain_body, from_email=from_email, to=[r["email"]])
                if "<" in html_body and ">" in html_body:
                    msg.attach_alternative(html_body, "text/html")
                msg.send(fail_silently=True)
                sent += 1
            except Exception:
                pass
        return JsonResponse({"ok": True, "message": f"Broadcast queued/sent to {sent} of {len(recips)} recipients!", "sent": sent, "total": len(recips)})

    states = list(School.objects.filter(isActive=True).exclude(state="").values_list("state", flat=True).distinct().order_by("state"))
    cities = list(School.objects.filter(isActive=True).exclude(city="").values_list("city", flat=True).distinct().order_by("city"))
    init_recips = _broadcast_recipients("both", "", "")

    context = {
        **admin.site.each_context(request),
        "title": "Broadcast (Promotion Emails Studio)",
        "templates_json": json.dumps(templates),
        "states_json": json.dumps(states),
        "cities_json": json.dumps(cities),
        "init_count": len(init_recips),
        "email_settings_json": json.dumps(es),
    }
    return render(request, "admin/schools/broadcast_studio.html", context)
