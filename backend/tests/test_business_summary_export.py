"""
Tests for the verified Business Summary export (backend/app/services/business_summary_export.py)
and its public verification record (mongodb.py create_export_record/get_export_record).

Includes a regression test for the stored-XSS fix: business_name/store_category are
merchant-editable fields interpolated into raw HTML, and must be escaped.

Note: conftest.py replaces `app.services.mongodb` in sys.modules with a MagicMock (the rest
of the suite only ever patches the module-level `db` singleton, never imports the real
MongoDB class). The export-record tests below load the actual module under a private alias
via importlib, bypassing the mocked sys.modules entry.
"""
import importlib.util
import sys
import pytest
from unittest.mock import AsyncMock, MagicMock
from datetime import datetime

from app.services.business_summary_export import generate_business_summary_html


def _load_real_mongodb_module():
    spec = importlib.util.spec_from_file_location(
        "app.services.mongodb_real",
        __file__.rsplit("tests", 1)[0] + "app/services/mongodb.py",
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules["app.services.mongodb_real"] = module
    spec.loader.exec_module(module)
    return module


_real_mongodb = _load_real_mongodb_module()
MongoDB = _real_mongodb.MongoDB


def make_health_score(score=67, band="berkembang", data_sufficient=True):
    return {
        "score": score,
        "band": band,
        "data_sufficient": data_sufficient,
        "components": {
            "consistency_score": 55.0,
            "repeat_order_score": 80.0,
            "retention_score": 90.0,
            "data_quality_score": 70.0,
        },
    }


def base_kwargs(**overrides):
    kwargs = dict(
        export_id="export_test123",
        business_name="Toko Kopi Sejahtera",
        store_category="coffee_bakery",
        account_created_at=datetime(2025, 1, 1),
        total_customers=42,
        total_transactions_6mo=310,
        total_volume_6mo=15_500_000,
        health_score=make_health_score(),
        verify_url="https://giftupoint.com/verify/export_test123",
    )
    kwargs.update(overrides)
    return kwargs


class TestBusinessSummaryHtmlContent:
    def test_includes_core_identity_fields(self):
        html = generate_business_summary_html(**base_kwargs())

        assert "Toko Kopi Sejahtera" in html
        assert "coffee_bakery" in html
        assert "42" in html  # total_customers
        assert "export_test123" in html
        assert "https://giftupoint.com/verify/export_test123" in html

    def test_includes_score_when_data_sufficient(self):
        html = generate_business_summary_html(**base_kwargs())
        assert "67" in html
        assert "Berkembang" in html

    def test_shows_insufficient_data_message_when_not_sufficient(self):
        html = generate_business_summary_html(
            **base_kwargs(health_score=make_health_score(score=None, band="belum_cukup_data", data_sufficient=False))
        )
        assert "Belum cukup data" in html
        # Should not render a bogus score number when there isn't one.
        assert "<div class=\"score-number\"" not in html

    def test_missing_store_category_renders_placeholder_not_none_string(self):
        html = generate_business_summary_html(**base_kwargs(store_category=None))
        assert "None" not in html

    def test_missing_account_created_at_renders_placeholder(self):
        html = generate_business_summary_html(**base_kwargs(account_created_at=None))
        assert "Bergabung Sejak" in html
        # Falls back to "-" rather than crashing on NoneType.strftime
        assert "None" not in html

    def test_formats_currency_with_thousands_separator(self):
        html = generate_business_summary_html(**base_kwargs(total_volume_6mo=15_500_000))
        assert "15.500.000" in html


class TestBusinessSummaryXssPrevention:
    """Regression tests for the stored-XSS fix: business_name and store_category are
    merchant-editable (store profile settings) and are opened by third parties (banks, gov
    partners) who never logged into GiftuPoint — they must never be able to inject markup."""

    def test_script_tag_in_business_name_is_escaped(self):
        malicious_name = '<script>alert("xss")</script>'
        html = generate_business_summary_html(**base_kwargs(business_name=malicious_name))

        assert "<script>alert(\"xss\")</script>" not in html
        assert "&lt;script&gt;" in html

    def test_img_onerror_in_business_name_is_escaped(self):
        malicious_name = '<img src=x onerror=alert(1)>'
        html = generate_business_summary_html(**base_kwargs(business_name=malicious_name))

        assert "<img src=x onerror=alert(1)>" not in html

    def test_html_injection_in_store_category_is_escaped(self):
        malicious_category = '<b onmouseover="alert(1)">coffee</b>'
        html = generate_business_summary_html(**base_kwargs(store_category=malicious_category))

        assert '<b onmouseover="alert(1)">' not in html
        assert "&lt;b" in html

    def test_ampersand_and_quotes_in_business_name_are_escaped(self):
        html = generate_business_summary_html(**base_kwargs(business_name='Toko "A & B"'))
        assert "&quot;A &amp; B&quot;" in html or "&amp;" in html

    def test_empty_business_name_does_not_crash(self):
        html = generate_business_summary_html(**base_kwargs(business_name=""))
        assert isinstance(html, str)


class TestExportRecordStorage:
    """create_export_record / get_export_record — the snapshot-at-generation-time pattern
    that makes /verify/{export_id} show what was issued, not the merchant's live numbers."""

    @pytest.mark.asyncio
    async def test_create_export_record_stores_snapshot(self):
        db = MongoDB.__new__(MongoDB)
        db.db = MagicMock()
        db.db.export_records.insert_one = AsyncMock()
        db._generate_id = MagicMock(return_value="export_abc123")
        db._serialize_doc = MagicMock(side_effect=lambda d, *_: dict(d))

        snapshot = {"business_name": "Toko A", "health_score": make_health_score()}
        result = await db.create_export_record("user_1", snapshot)

        assert result["export_id"] == "export_abc123"
        assert result["owner_id"] == "user_1"
        assert result["snapshot"] == snapshot
        db.db.export_records.insert_one.assert_called_once()

    @pytest.mark.asyncio
    async def test_get_export_record_unknown_id_returns_none(self):
        db = MongoDB.__new__(MongoDB)
        db.get = AsyncMock(return_value=None)

        result = await db.get_export_record("export_doesnotexist")

        assert result is None
