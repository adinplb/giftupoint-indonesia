def redact_phone(phone: str) -> str:
    """
    Redact a WhatsApp number for safe logging: keep enough of the prefix to
    tell which region/store a log line relates to, mask the rest so a raw
    log read (or a leaked log) doesn't hand over a customer's full number.

    e.g. "6281234567890" -> "6281****890"
    """
    if not phone:
        return phone
    if len(phone) <= 7:
        return "*" * len(phone)
    return f"{phone[:4]}****{phone[-3:]}"
