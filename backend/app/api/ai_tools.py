"""AI-powered tools API endpoints"""
from fastapi import APIRouter, HTTPException, status, Depends
from ..models.schemas import AIMessageGenerateRequest, AIMessageGenerateResponse
from ..core.security import get_current_user
from ..services.mongodb import db
from ..services.ai_generator import ai_generator
from ..services.whatsapp_service import whatsapp_service

router = APIRouter(prefix="/ai-tools", tags=["AI Tools"])


@router.post("/generate-message", response_model=AIMessageGenerateResponse)
async def generate_customer_message(
    request: AIMessageGenerateRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Generate an AI-powered personalized message for a customer
    Available to both Owner and Cashier
    """

    # Verify customer exists
    customer = await db.get("customers", request.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Check if customer is active
    if not customer.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer account is deactivated."
        )

    # Generate AI message
    try:
        ai_message = await ai_generator.generate_customer_notification(
            customer_name=customer["full_name"],
            customer_tier=customer.get("tier", "bronze"),
            total_points=customer.get("total_points", 0),
            total_visits=customer.get("total_visits", 0),
            context=request.context,
            additional_info={"extra_context": request.additional_info} if request.additional_info else None
        )

        return AIMessageGenerateResponse(
            message=ai_message,
            customer_name=customer["full_name"],
            customer_tier=customer.get("tier", "bronze"),
            ai_generated=ai_generator.enabled
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate message: {str(e)}"
        )


@router.post("/send-ai-message/{customer_id}", status_code=status.HTTP_200_OK)
async def send_ai_generated_message(
    customer_id: str,
    request: AIMessageGenerateRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Generate and send an AI-powered message to a customer via WhatsApp
    Available to both Owner and Cashier
    """

    # Verify customer exists
    customer = await db.get("customers", customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found"
        )

    # Check if customer is active
    if not customer.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer account is deactivated."
        )

    # Generate AI message
    try:
        ai_message = await ai_generator.generate_customer_notification(
            customer_name=customer["full_name"],
            customer_tier=customer.get("tier", "bronze"),
            total_points=customer.get("total_points", 0),
            total_visits=customer.get("total_visits", 0),
            context=request.context,
            additional_info={"extra_context": request.additional_info} if request.additional_info else None
        )

        # Send via WhatsApp
        result = await whatsapp_service.send_message(
            customer["whatsapp_number"],
            ai_message
        )

        return {
            "status": "sent",
            "message": ai_message,
            "customer_name": customer["full_name"],
            "whatsapp_result": result
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to send message: {str(e)}"
        )
