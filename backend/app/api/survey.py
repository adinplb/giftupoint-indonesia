"""
Survey API — Pre-Registration Survey
Public: POST   /survey             — submit survey data
Admin:  GET    /survey/admin       — list paginated responses
Admin:  GET    /survey/admin/export — download CSV
Admin:  DELETE /survey/admin/{id}  — delete a response
"""

import csv
import io
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from typing import List
from ..models.schemas import SurveyResponseCreate, SurveyResponseOut
from ..core.security import require_role
from ..services.mongodb import db

router = APIRouter(prefix="/survey", tags=["Survey"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def submit_survey(survey_data: SurveyResponseCreate):
    """Public — simpan data survey ke collection survey_responses"""
    doc = survey_data.model_dump()
    if not doc.get("submitted_at"):
        doc["submitted_at"] = datetime.utcnow()
    inserted_id = await db.create("survey_responses", doc)
    return {"id": inserted_id, "message": "Survey submitted successfully"}


@router.get("/admin", response_model=List[SurveyResponseOut])
async def list_survey_responses(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    current_user: dict = Depends(require_role(["admin"])),
):
    """Admin — list semua survey responses (paginated, newest first).

    For responses already linked to a completed registration (owner_id/store_id set —
    see registration.py's post-registration link step), whatsapp_number and address are
    overridden with LIVE data from users/stores instead of the frozen survey-submission
    snapshot, so edits an owner makes later on their profile/store (PUT /auth/profile,
    PUT /stores/{id}) are reflected here too. Responses not yet linked to an account keep
    their original submission-time values.
    """
    skip = (page - 1) * page_size
    responses = await db.query(
        "survey_responses",
        filters=[],
        order_by="-created_at",
        limit=page_size,
        skip=skip,
    )

    for r in responses:
        owner_id = r.get("owner_id")
        store_id = r.get("store_id")
        if owner_id:
            user = await db.get("users", owner_id)
            if user and user.get("whatsapp_number"):
                r["whatsapp_number"] = user["whatsapp_number"]
        if store_id:
            store = await db.get("stores", store_id)
            if store:
                r["address"] = store.get("address") or r.get("address")

    return [SurveyResponseOut(**r) for r in responses]


@router.get("/admin/export")
async def export_survey_csv(
    current_user: dict = Depends(require_role(["admin"])),
):
    """Admin — export semua survey responses sebagai file CSV"""
    responses = await db.query(
        "survey_responses",
        filters=[],
        order_by="-created_at",
        limit=10000,
    )

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Submitted At", "Business Name", "WhatsApp", "Email", "Category", "Business Age",
        "Monthly Revenue", "Avg Transaction Value", "Peak Hours",
        "Customer Segment", "Previous Loyalty", "POS System",
        "Promotion Activity", "Goals", "Loyalty Target",
        "Revenue Expectation", "Referral Source", "Additional Notes",
    ])

    for r in responses:
        goals_str = " | ".join(r.get("goals") or [])
        submitted = r.get("submitted_at") or r.get("created_at", "")
        if hasattr(submitted, "isoformat"):
            submitted = submitted.isoformat()
        writer.writerow([
            submitted,
            r.get("business_name", ""),
            r.get("whatsapp_number", ""),
            r.get("email", ""),
            r.get("business_category", ""),
            r.get("business_age", ""),
            r.get("monthly_revenue", ""),
            r.get("avg_transaction_value", ""),
            r.get("peak_hours", ""),
            r.get("customer_segment", ""),
            r.get("previous_loyalty", ""),
            r.get("pos_system", ""),
            r.get("promotion_activity", ""),
            goals_str,
            r.get("loyalty_target", ""),
            r.get("revenue_expectation", ""),
            r.get("referral_source", ""),
            r.get("additional_notes", ""),
        ])

    output.seek(0)
    filename = f"survey_responses_{datetime.utcnow().strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.delete("/admin/{response_id}", status_code=status.HTTP_200_OK)
async def delete_survey_response(
    response_id: str,
    current_user: dict = Depends(require_role(["admin"])),
):
    """Admin — delete a single survey response row."""
    deleted = await db.delete("survey_responses", response_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Survey response not found")
    return {"message": "Survey response deleted"}
