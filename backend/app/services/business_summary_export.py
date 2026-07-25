"""
Business Summary export (Primadona/Enterprise "Export Data Terverifikasi").

Renders a self-contained, printable HTML document a merchant can hand to a bank or
government partner as evidence of business activity — built entirely from data already
captured by GiftuPoint (Business Health Score, transaction volume, customer count), not
merchant-entered claims. The merchant prints/saves it as PDF from their browser (Ctrl+P),
so this has no PDF-rendering dependency at all. Each document carries a verification ID
checkable at GET /verify/{export_id} with no login required, so the recipient doesn't have
to take the document on faith.
"""

import html
from datetime import datetime
from typing import Dict, Optional

BAND_LABELS = {
    "sehat": "Sehat",
    "berkembang": "Berkembang",
    "perlu_perhatian": "Perlu Perhatian",
    "belum_cukup_data": "Belum Cukup Data",
}
BAND_COLORS = {
    "sehat": "#3F7A5C",
    "berkembang": "#A17A2E",
    "perlu_perhatian": "#A34438",
    "belum_cukup_data": "#6B7280",
}


def _fmt_number(n: int) -> str:
    return f"{n:,}".replace(",", ".")


def generate_business_summary_html(
    export_id: str,
    business_name: str,
    store_category: Optional[str],
    account_created_at: Optional[datetime],
    total_customers: int,
    total_transactions_6mo: int,
    total_volume_6mo: int,
    health_score: Dict,
    verify_url: str,
) -> str:
    """Render the Business Summary as a standalone, print-ready HTML document."""
    # business_name/store_category are merchant-editable (store profile) — escape before
    # interpolating into raw HTML to prevent stored XSS in a document meant to be opened by
    # a third party (bank/gov partner) who never logged into GiftuPoint.
    business_name = html.escape(business_name or "")
    store_category = html.escape(store_category) if store_category else None
    score = health_score.get("score")
    band = health_score.get("band", "belum_cukup_data")
    band_label = BAND_LABELS.get(band, band)
    band_color = BAND_COLORS.get(band, "#6B7280")
    components = health_score.get("components") or {}

    joined_at = account_created_at.strftime("%d %B %Y") if account_created_at else "-"
    issued_at = datetime.utcnow().strftime("%d %B %Y, %H:%M") + " WIB"

    if health_score.get("data_sufficient") and score is not None:
        score_block = f"""
        <div class="score-row">
          <div class="score-number" style="color:{band_color}">{score}<span class="score-max">/100</span></div>
          <div class="score-detail">
            <p class="status-line">Status: <strong style="color:{band_color}">{band_label}</strong></p>
            <ul>
              <li>Konsistensi Omset: {components.get('consistency_score', '-')}</li>
              <li>Repeat-Order: {components.get('repeat_order_score', '-')}</li>
              <li>Retensi Pelanggan: {components.get('retention_score', '-')}</li>
              <li>Rekam Jejak: {components.get('data_quality_score', '-')}</li>
            </ul>
          </div>
        </div>
        """
    else:
        score_block = '<p class="body-text">Belum cukup data transaksi untuk menghitung skor (minimum 60 hari riwayat).</p>'

    return f"""<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Ringkasan Bisnis Terverifikasi - {business_name}</title>
<style>
  @page {{ size: A4; margin: 20mm; }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: 'Helvetica Neue', Arial, sans-serif;
    color: #1C1B19;
    max-width: 720px;
    margin: 32px auto;
    padding: 0 16px;
  }}
  h1 {{ font-size: 22px; margin: 0 0 2px; }}
  .subtitle {{ font-size: 12px; color: #6B7280; margin: 0 0 16px; }}
  hr {{ border: none; border-top: 1px solid #E5E7EB; margin: 16px 0; }}
  h2 {{ font-size: 14px; margin: 20px 0 8px; }}
  table {{ width: 100%; border-collapse: collapse; font-size: 12px; }}
  td {{ padding: 7px 0; border-bottom: 1px solid #F3F4F6; }}
  td.label {{ color: #6B7280; width: 45%; }}
  td.value {{ color: #1C1B19; font-weight: 700; }}
  .score-row {{ display: flex; gap: 20px; align-items: flex-start; }}
  .score-number {{ font-size: 40px; font-weight: 800; line-height: 1; white-space: nowrap; }}
  .score-max {{ font-size: 13px; color: #6B7280; font-weight: 400; }}
  .score-detail ul {{ margin: 6px 0 0; padding-left: 18px; font-size: 12px; color: #374151; }}
  .status-line {{ font-size: 12px; margin: 0; }}
  .body-text {{ font-size: 12px; color: #374151; }}
  .disclaimer {{ font-size: 10px; color: #9CA3AF; line-height: 1.5; margin-top: 8px; }}
  .footer {{ text-align: center; font-size: 10.5px; color: #6B7280; margin-top: 28px; padding-top: 10px; border-top: 1px solid #E5E7EB; }}
  .footer p {{ margin: 2px 0; }}
  .print-btn {{
    display: inline-block; margin-bottom: 20px; padding: 10px 18px; font-size: 13px; font-weight: 700;
    background: #8B5CF6; color: #fff; border: none; border-radius: 10px; cursor: pointer;
  }}
  @media print {{ .print-btn {{ display: none; }} }}
</style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">Cetak / Simpan sebagai PDF</button>
  <h1>Ringkasan Bisnis Terverifikasi</h1>
  <p class="subtitle">Diterbitkan oleh GiftuPoint &mdash; Platform Loyalty-as-a-Service</p>
  <hr>

  <h2>Identitas Bisnis</h2>
  <table>
    <tr><td class="label">Nama Bisnis</td><td class="value">{business_name}</td></tr>
    <tr><td class="label">Kategori</td><td class="value">{store_category or '-'}</td></tr>
    <tr><td class="label">Bergabung Sejak</td><td class="value">{joined_at}</td></tr>
    <tr><td class="label">Jumlah Pelanggan Terdaftar</td><td class="value">{total_customers}</td></tr>
  </table>

  <h2>Business Health Score</h2>
  {score_block}

  <h2>Aktivitas Transaksi (6 Bulan Terakhir)</h2>
  <table>
    <tr><td class="label">Total Transaksi Tercatat</td><td class="value">{_fmt_number(total_transactions_6mo)}</td></tr>
    <tr><td class="label">Total Volume Transaksi</td><td class="value">Rp {_fmt_number(total_volume_6mo)}</td></tr>
  </table>
  <p class="disclaimer">
    *Volume transaksi di atas adalah transaksi yang tercatat melalui platform GiftuPoint, bukan omset penuh
    bisnis. Skor dan data ini adalah indikator internal GiftuPoint, bukan penilaian kredit resmi dari
    OJK/SLIK atau lembaga keuangan manapun.
  </p>

  <div class="footer">
    <p>ID Verifikasi: <strong>{export_id}</strong></p>
    <p>Verifikasi keaslian dokumen ini di: {verify_url}</p>
    <p>Diterbitkan: {issued_at}</p>
  </div>
</body>
</html>"""
