"""
Email helper that sends via Resend HTTPS API when RESEND_API_KEY is configured
(works on Render Free Tier where SMTP ports 587/465 are blocked with Errno 101),
and falls back to Django SMTP settings locally.
"""
import json
import os
import urllib.request
import urllib.error
from django.conf import settings
from django.core.mail import send_mail


def send_vidyavista_email(subject: str, message: str, recipient_email: str, html_message: str = "") -> tuple[bool, str]:
    resend_key = os.getenv("RESEND_API_KEY", "").strip()
    from_email = os.getenv("DEFAULT_FROM_EMAIL", getattr(settings, "DEFAULT_FROM_EMAIL", "onboarding@resend.dev")).strip()

    # 1. Preferred on Render: HTTPS API (port 443 is never blocked)
    if resend_key:
        payload = {
            "from": from_email,
            "to": [recipient_email],
            "subject": subject,
            "text": message,
        }
        if html_message:
            payload["html"] = html_message

        req = urllib.request.Request(
            "https://api.resend.com/emails",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {resend_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                if 200 <= resp.status < 300:
                    return True, "Sent via Resend API"
                return False, f"Resend returned status {resp.status}"
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="ignore")
            return False, f"Resend API error ({e.code}): {body}"
        except Exception as exc:
            return False, f"Resend request failed: {exc}"

    # 2. Fallback: Standard Django SMTP (works locally or on paid hosts with open SMTP ports)
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=[recipient_email],
            html_message=html_message or None,
            fail_silently=False,
        )
        return True, "Sent via SMTP"
    except OSError as exc:
        if getattr(exc, "errno", None) == 101:
            return (
                False,
                "Render blocks outbound SMTP ports (587/465). Add RESEND_API_KEY in Render Environment Variables to send emails over HTTPS.",
            )
        return False, f"SMTP network error: {exc}"
    except Exception as exc:
        return False, f"Could not send email: {exc}"