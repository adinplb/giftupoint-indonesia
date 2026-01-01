"""QR Code generation utilities for redemption codes"""
import qrcode
import io
import base64
from typing import Optional


def generate_qr_code_base64(data: str, size: int = 10, border: int = 4) -> str:
    """
    Generate a QR code as base64 encoded string (data URL)

    Args:
        data: The data to encode in the QR code (e.g., redemption code)
        size: Size of the QR code (default: 10)
        border: Border size in boxes (default: 4)

    Returns:
        Base64 encoded PNG image as data URL
    """
    # Create QR code instance
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=size,
        border=border,
    )

    # Add data
    qr.add_data(data)
    qr.make(fit=True)

    # Create image
    img = qr.make_image(fill_color="black", back_color="white")

    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)

    # Encode to base64
    img_base64 = base64.b64encode(buffer.getvalue()).decode()

    # Return as data URL
    return f"data:image/png;base64,{img_base64}"


def generate_qr_code_bytes(data: str, size: int = 10, border: int = 4) -> bytes:
    """
    Generate a QR code as PNG bytes

    Args:
        data: The data to encode in the QR code
        size: Size of the QR code (default: 10)
        border: Border size in boxes (default: 4)

    Returns:
        PNG image as bytes
    """
    # Create QR code instance
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=size,
        border=border,
    )

    # Add data
    qr.add_data(data)
    qr.make(fit=True)

    # Create image
    img = qr.make_image(fill_color="black", back_color="white")

    # Convert to bytes
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)

    return buffer.getvalue()
