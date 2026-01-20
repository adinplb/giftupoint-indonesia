"""
Email Service using Resend
For sending transactional emails (password reset, email verification, etc.)
"""

import resend
from ..core.config import settings
import logging

logger = logging.getLogger(__name__)


def init_resend():
    """Initialize Resend with API key"""
    if settings.RESEND_API_KEY:
        resend.api_key = settings.RESEND_API_KEY
        return True
    logger.warning("RESEND_API_KEY not configured. Email sending disabled.")
    return False


async def send_email(
    to: str,
    subject: str,
    html: str,
    from_email: str = None,
    from_name: str = None
) -> dict:
    """
    Send an email using Resend
    
    Args:
        to: Recipient email address
        subject: Email subject
        html: HTML content of the email
        from_email: Sender email (defaults to config)
        from_name: Sender name (defaults to config)
    
    Returns:
        dict with 'success' and 'id' or 'error'
    """
    if not init_resend():
        logger.error("Email service not configured")
        return {"success": False, "error": "Email service not configured"}
    
    sender = f"{from_name or settings.EMAIL_FROM_NAME} <{from_email or settings.EMAIL_FROM}>"
    
    try:
        result = resend.Emails.send({
            "from": sender,
            "to": to,
            "subject": subject,
            "html": html
        })
        logger.info(f"Email sent successfully to {to}, id: {result.get('id')}")
        return {"success": True, "id": result.get("id")}
    except Exception as e:
        logger.error(f"Failed to send email to {to}: {str(e)}")
        return {"success": False, "error": str(e)}


async def send_password_reset_email(to: str, reset_token: str) -> dict:
    """
    Send password reset email
    
    Args:
        to: Recipient email
        reset_token: Password reset token
    
    Returns:
        Result dict with success status
    """
    reset_link = f"{settings.FRONTEND_URL}/reset-password?token={reset_token}"
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                <!-- Logo/Header -->
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="font-size: 28px; font-weight: 900; color: #0f172a; margin: 0;">
                        🎁 GiftuPoint
                    </h1>
                </div>
                
                <!-- Content -->
                <div style="text-align: center;">
                    <div style="width: 64px; height: 64px; background: #EDE9FE; border-radius: 50%; margin: 0 auto 24px; display: flex; align-items: center; justify-content: center;">
                        <span style="font-size: 32px;">🔐</span>
                    </div>
                    
                    <h2 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 16px;">
                        Reset Password
                    </h2>
                    
                    <p style="font-size: 16px; color: #64748b; line-height: 1.6; margin: 0 0 32px;">
                        Kami menerima permintaan untuk reset password akun Anda. 
                        Klik tombol di bawah untuk membuat password baru.
                    </p>
                    
                    <a href="{reset_link}" 
                       style="display: inline-block; background: #8B5CF6; color: white; font-size: 16px; font-weight: 700; padding: 16px 48px; border-radius: 12px; text-decoration: none; margin-bottom: 32px;">
                        Reset Password
                    </a>
                    
                    <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 24px 0 0;">
                        Link ini akan kadaluarsa dalam <strong>1 jam</strong>.
                        <br>
                        Jika Anda tidak meminta reset password, abaikan email ini.
                    </p>
                </div>
                
                <!-- Footer -->
                <div style="margin-top: 40px; padding-top: 24px; border-top: 1px solid #e2e8f0; text-align: center;">
                    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                        © 2025 GiftuPoint. Platform Loyalti untuk UMKM Indonesia.
                    </p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    return await send_email(
        to=to,
        subject="Reset Password - GiftuPoint",
        html=html
    )


async def send_email_verification(to: str, verification_token: str, name: str = "") -> dict:
    """
    Send email verification email
    
    Args:
        to: Recipient email
        verification_token: Email verification token
        name: User's name for personalization
    
    Returns:
        Result dict with success status
    """
    verify_link = f"{settings.FRONTEND_URL}/verify-email?token={verification_token}"
    greeting = f"Halo {name}," if name else "Halo,"
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                <!-- Logo/Header -->
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="font-size: 28px; font-weight: 900; color: #0f172a; margin: 0;">
                        🎁 GiftuPoint
                    </h1>
                </div>
                
                <!-- Content -->
                <div style="text-align: center;">
                    <div style="width: 64px; height: 64px; background: #EDE9FE; border-radius: 50%; margin: 0 auto 24px; display: flex; align-items: center; justify-content: center;">
                        <span style="font-size: 32px;">✉️</span>
                    </div>
                    
                    <h2 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 16px;">
                        Verifikasi Email Anda
                    </h2>
                    
                    <p style="font-size: 16px; color: #64748b; line-height: 1.6; margin: 0 0 8px;">
                        {greeting}
                    </p>
                    
                    <p style="font-size: 16px; color: #64748b; line-height: 1.6; margin: 0 0 32px;">
                        Terima kasih sudah mendaftar di GiftuPoint! 
                        Silakan verifikasi email Anda untuk mengaktifkan akun.
                    </p>
                    
                    <a href="{verify_link}" 
                       style="display: inline-block; background: #8B5CF6; color: white; font-size: 16px; font-weight: 700; padding: 16px 48px; border-radius: 12px; text-decoration: none; margin-bottom: 32px;">
                        Verifikasi Email
                    </a>
                    
                    <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 24px 0 0;">
                        Link ini akan kadaluarsa dalam <strong>24 jam</strong>.
                    </p>
                </div>
                
                <!-- Footer -->
                <div style="margin-top: 40px; padding-top: 24px; border-top: 1px solid #e2e8f0; text-align: center;">
                    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                        © 2025 GiftuPoint. Platform Loyalti untuk UMKM Indonesia.
                    </p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    return await send_email(
        to=to,
        subject="Verifikasi Email - GiftuPoint",
        html=html
    )


async def send_welcome_email(to: str, name: str, business_name: str) -> dict:
    """
    Send welcome email after registration
    
    Args:
        to: Recipient email
        name: User's name
        business_name: Business name
    
    Returns:
        Result dict with success status
    """
    dashboard_link = f"{settings.FRONTEND_URL}/login"
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                <!-- Logo/Header -->
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="font-size: 28px; font-weight: 900; color: #0f172a; margin: 0;">
                        🎁 GiftuPoint
                    </h1>
                </div>
                
                <!-- Content -->
                <div style="text-align: center;">
                    <div style="width: 64px; height: 64px; background: #EDE9FE; border-radius: 50%; margin: 0 auto 24px; display: flex; align-items: center; justify-content: center;">
                        <span style="font-size: 32px;">🎉</span>
                    </div>
                    
                    <h2 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 16px;">
                        Selamat Datang, {name}!
                    </h2>
                    
                    <p style="font-size: 16px; color: #64748b; line-height: 1.6; margin: 0 0 24px;">
                        Akun untuk <strong style="color: #0f172a;">{business_name}</strong> sudah siap digunakan! 
                        Mulai bangun loyalitas pelanggan Anda dengan GiftuPoint.
                    </p>
                    
                    <div style="background: #f8fafc; border-radius: 12px; padding: 24px; margin: 0 0 32px; text-align: left;">
                        <p style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 12px;">
                            ✅ Langkah selanjutnya:
                        </p>
                        <ul style="font-size: 14px; color: #64748b; margin: 0; padding-left: 20px; line-height: 2;">
                            <li>Atur aturan poin (earn & redeem)</li>
                            <li>Tambahkan hadiah/rewards menarik</li>
                            <li>Bagikan kode kasir ke tim Anda</li>
                            <li>Mulai daftarkan pelanggan!</li>
                        </ul>
                    </div>
                    
                    <a href="{dashboard_link}" 
                       style="display: inline-block; background: #8B5CF6; color: white; font-size: 16px; font-weight: 700; padding: 16px 48px; border-radius: 12px; text-decoration: none;">
                        Masuk ke Dashboard
                    </a>
                </div>
                
                <!-- Footer -->
                <div style="margin-top: 40px; padding-top: 24px; border-top: 1px solid #e2e8f0; text-align: center;">
                    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                        © 2025 GiftuPoint. Platform Loyalti untuk UMKM Indonesia.
                    </p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    return await send_email(
        to=to,
        subject=f"Selamat Datang di GiftuPoint, {name}! 🎉",
        html=html
    )


async def send_invoice_verified_email(
    to: str,
    owner_name: str,
    month: int,
    year: int,
    amount: int
) -> dict:
    """
    Send email notification when invoice payment is verified
    """
    months_id = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ]
    month_name = months_id[month - 1] if 1 <= month <= 12 else str(month)
    formatted_amount = f"Rp {amount:,.0f}".replace(",", ".")
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                <!-- Logo/Header -->
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="font-size: 28px; font-weight: 900; color: #0f172a; margin: 0;">
                        🎁 GiftuPoint
                    </h1>
                </div>
                
                <!-- Content -->
                <div style="text-align: center;">
                    <div style="width: 64px; height: 64px; background: #D1FAE5; border-radius: 50%; margin: 0 auto 24px; display: flex; align-items: center; justify-content: center;">
                        <span style="font-size: 32px;">✅</span>
                    </div>
                    
                    <h2 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 16px;">
                        Pembayaran Terverifikasi!
                    </h2>
                    
                    <p style="font-size: 16px; color: #64748b; line-height: 1.6; margin: 0 0 24px;">
                        Halo <strong style="color: #0f172a;">{owner_name}</strong>,<br>
                        Pembayaran invoice Anda telah kami terima dan diverifikasi.
                    </p>
                    
                    <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 12px; padding: 24px; margin: 0 0 32px;">
                        <p style="font-size: 14px; color: #166534; margin: 0 0 8px;">
                            <strong>Detail Invoice:</strong>
                        </p>
                        <p style="font-size: 14px; color: #166534; margin: 0;">
                            Periode: <strong>{month_name} {year}</strong><br>
                            Jumlah: <strong>{formatted_amount}</strong><br>
                            Status: <strong style="color: #15803d;">✅ TERVERIFIKASI</strong>
                        </p>
                    </div>
                    
                    <p style="font-size: 14px; color: #64748b; line-height: 1.6; margin: 0;">
                        Terima kasih telah menggunakan GiftuPoint untuk program loyalitas bisnis Anda!
                    </p>
                </div>
                
                <!-- Footer -->
                <div style="margin-top: 40px; padding-top: 24px; border-top: 1px solid #e2e8f0; text-align: center;">
                    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                        © 2025 GiftuPoint. Platform Loyalti untuk UMKM Indonesia.
                    </p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    return await send_email(
        to=to,
        subject=f"✅ Pembayaran Invoice {month_name} {year} Terverifikasi - GiftuPoint",
        html=html
    )


async def send_invoice_rejected_email(
    to: str,
    owner_name: str,
    month: int,
    year: int,
    reason: str
) -> dict:
    """
    Send email notification when invoice payment is rejected
    """
    months_id = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ]
    month_name = months_id[month - 1] if 1 <= month <= 12 else str(month)
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
        <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
                <!-- Logo/Header -->
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="font-size: 28px; font-weight: 900; color: #0f172a; margin: 0;">
                        🎁 GiftuPoint
                    </h1>
                </div>
                
                <!-- Content -->
                <div style="text-align: center;">
                    <div style="width: 64px; height: 64px; background: #FEE2E2; border-radius: 50%; margin: 0 auto 24px; display: flex; align-items: center; justify-content: center;">
                        <span style="font-size: 32px;">❌</span>
                    </div>
                    
                    <h2 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0 0 16px;">
                        Pembayaran Ditolak
                    </h2>
                    
                    <p style="font-size: 16px; color: #64748b; line-height: 1.6; margin: 0 0 24px;">
                        Halo <strong style="color: #0f172a;">{owner_name}</strong>,<br>
                        Mohon maaf, bukti pembayaran invoice Anda tidak dapat diverifikasi.
                    </p>
                    
                    <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 24px; margin: 0 0 24px; text-align: left;">
                        <p style="font-size: 14px; color: #991b1b; margin: 0 0 8px;">
                            <strong>Alasan Penolakan:</strong>
                        </p>
                        <p style="font-size: 14px; color: #b91c1c; margin: 0;">
                            {reason}
                        </p>
                    </div>
                    
                    <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 24px; margin: 0 0 32px;">
                        <p style="font-size: 14px; color: #92400e; margin: 0;">
                            <strong>📋 Periode:</strong> {month_name} {year}<br><br>
                            <strong>🔄 Langkah selanjutnya:</strong><br>
                            Silakan login ke dashboard dan upload ulang bukti pembayaran yang valid.
                        </p>
                    </div>
                    
                    <a href="https://giftupoint.com/billing" 
                       style="display: inline-block; background: #8B5CF6; color: white; font-size: 16px; font-weight: 700; padding: 16px 48px; border-radius: 12px; text-decoration: none;">
                        Upload Bukti Pembayaran
                    </a>
                </div>
                
                <!-- Footer -->
                <div style="margin-top: 40px; padding-top: 24px; border-top: 1px solid #e2e8f0; text-align: center;">
                    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                        © 2025 GiftuPoint. Platform Loyalti untuk UMKM Indonesia.
                    </p>
                </div>
            </div>
        </div>
    </body>
    </html>
    """
    
    return await send_email(
        to=to,
        subject=f"❌ Pembayaran Invoice {month_name} {year} Ditolak - GiftuPoint",
        html=html
    )
