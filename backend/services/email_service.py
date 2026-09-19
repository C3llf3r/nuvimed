import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, MEDIBAND_URL

logger = logging.getLogger("mediband.email")


def send_email(to: str, subject: str, html: str) -> bool:
    if not SMTP_HOST:
        logger.warning("SMTP no configurado ??? email no enviado a %s (asunto: %s)", to, subject)
        return False
    msg = MIMEMultipart("alternative")
    msg["From"] = SMTP_FROM
    msg["To"] = to
    msg["Subject"] = subject
    msg.attach(MIMEText(html, "html", "utf-8"))
    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as s:
            if SMTP_PORT != 25:
                s.starttls()
            if SMTP_USER:
                s.login(SMTP_USER, SMTP_PASSWORD)
            s.send_message(msg)
        logger.info("Email enviado a %s", to)
        return True
    except Exception as e:
        logger.error("Error enviando email a %s: %s", to, e)
        return False


def send_verification_email(to: str, name: str, token: str):
    link = f"{MEDIBAND_URL}/verify-email/{token}"
    html = f"""<!DOCTYPE html>
<html><body style="font-family:sans-serif;padding:24px">
<h2>Verifica tu email</h2>
<p>Hola {name},</p>
<p>Gracias por registrarte en NuviMed. Para activar tu cuenta, haz clic en el siguiente enlace:</p>
<p><a href="{link}" style="display:inline-block;padding:12px 24px;background:#0891b2;color:#fff;text-decoration:none;border-radius:6px">Verificar email</a></p>
<p>O copia y pega esta URL en tu navegador:</p>
<p><code>{link}</code></p>
<p>Si no creaste una cuenta, ignora este mensaje.</p>
</body></html>"""
    return send_email(to, "NuviMed ??? Verifica tu email", html)


def send_password_reset_email(to: str, name: str, token: str):
    link = f"{MEDIBAND_URL}/reset-password/{token}"
    html = f"""<!DOCTYPE html>
<html><body style="font-family:sans-serif;padding:24px">
<h2>Restablecer contrasena</h2>
<p>Hola {name},</p>
<p>Recibimos una solicitud para restablecer tu contrasena de NuviMed. Haz clic en el enlace para continuar:</p>
<p><a href="{link}" style="display:inline-block;padding:12px 24px;background:#0891b2;color:#fff;text-decoration:none;border-radius:6px">Restablecer contrasena</a></p>
<p>O copia y pega esta URL en tu navegador:</p>
<p><code>{link}</code></p>
<p>Este enlace expira en 1 hora. Si no solicitaste este cambio, ignora este mensaje.</p>
</body></html>"""
    return send_email(to, "NuviMed ??? Restablecer contrasena", html)
