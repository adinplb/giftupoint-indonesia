from fastapi import APIRouter, HTTPException, status, Depends, Query, BackgroundTasks
from typing import List, Optional
from ..models.schemas import BroadcastCreate, BroadcastResponse
from ..core.security import get_current_user, require_role
from ..services.mongodb import db
from ..services.whatsapp_service import whatsapp_service

router = APIRouter(prefix="/broadcasts", tags=["Broadcasts"])


async def send_broadcast_task(broadcast_id: str, recipients: List[dict], message: str, image_url: Optional[str]):
    """Background task to send broadcast messages"""
    try:
        # Filter recipients based on notification preferences
        # Only send to customers who have opted in for promotions
        opted_in_recipients = []
        for recipient in recipients:
            preferences = recipient.get("notification_preferences", {
                "points": True,
                "rewards": True,
                "promotions": False  # Default is False for promotions
            })

            # Check if customer has opted in for promotions
            if preferences.get("promotions", False):
                opted_in_recipients.append(recipient["whatsapp_number"])

        if not opted_in_recipients:
            await db.update("broadcasts", broadcast_id, {
                "status": "completed",
                "sent_count": 0,
                "failed_count": 0,
                "error": "No customers have opted in for promotional messages"
            })
            return

        # Update broadcast status to sending
        await db.update("broadcasts", broadcast_id, {"status": "sending"})

        # Send bulk messages only to opted-in customers
        result = await whatsapp_service.send_bulk_message(
            recipients=opted_in_recipients,
            message=message,
            image_url=image_url
        )

        # Update broadcast with results
        # Use "sent" status so webhook can filter for it (status == "sent")
        await db.update("broadcasts", broadcast_id, {
            "status": "sent",  # Changed from "completed" to "sent" for webhook filtering
            "sent_count": result["success"],
            "failed_count": result["failed"],
            "total_recipients": len(recipients),
            "opted_in_count": len(opted_in_recipients)
        })

    except Exception as e:
        # Mark broadcast as failed
        await db.update("broadcasts", broadcast_id, {
            "status": "failed",
            "error": str(e)
        })
        print(f"Broadcast failed: {str(e)}")


@router.post("", response_model=BroadcastResponse, status_code=status.HTTP_201_CREATED)
async def create_broadcast(
    broadcast_data: BroadcastCreate,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Create and send a broadcast message (Owner only)"""

    # Get target store IDs
    if broadcast_data.target_store_ids:
        # Verify all stores belong to the owner
        for store_id in broadcast_data.target_store_ids:
            store = await db.get("stores", store_id)
            if not store:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Store {store_id} not found"
                )
            if store["owner_id"] != current_user["user_id"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied to store {store_id}"
                )
        target_store_ids = broadcast_data.target_store_ids
    else:
        # Get all owner's stores
        stores = await db.get_stores_by_owner(current_user["user_id"])
        target_store_ids = [store["id"] for store in stores]

    # Get recipients
    if broadcast_data.customer_ids:
        # Send to specific customers
        recipients = []
        for customer_id in broadcast_data.customer_ids:
            customer = await db.get("customers", customer_id)
            if customer:
                recipients.append(customer)
    else:
        # Send to all customers in target stores
        recipients = await db.get_broadcast_recipients(
            owner_id=current_user["user_id"],
            store_ids=target_store_ids
        )

    if not recipients:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No recipients found for this broadcast"
        )

    # Create broadcast record
    broadcast_dict = {
        "title": broadcast_data.title or "Promosi",  # Default title if not provided
        "message": broadcast_data.message,
        "target_store_ids": target_store_ids,
        "image_url": broadcast_data.image_url,
        "sent_count": 0,
        "failed_count": 0,
        "status": "pending",
        "created_by": current_user["user_id"],
        "owner_id": current_user["user_id"]  # Critical for webhook filtering
    }

    broadcast_id = await db.create("broadcasts", broadcast_dict)

    # Send messages in background
    background_tasks.add_task(
        send_broadcast_task,
        broadcast_id,
        recipients,
        broadcast_data.message,
        broadcast_data.image_url
    )

    created_broadcast = await db.get("broadcasts", broadcast_id)
    return BroadcastResponse(**created_broadcast)


@router.get("", response_model=List[BroadcastResponse])
async def get_broadcasts(
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(require_role(["owner"]))
):
    """Get broadcast history (Owner only)"""

    broadcasts = await db.query(
        "broadcasts",
        filters=[("created_by", "==", current_user["user_id"])],
        order_by="-created_at",
        limit=limit
    )

    return [BroadcastResponse(**broadcast) for broadcast in broadcasts]


@router.get("/{broadcast_id}", response_model=BroadcastResponse)
async def get_broadcast(
    broadcast_id: str,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Get broadcast by ID (Owner only)"""

    broadcast = await db.get("broadcasts", broadcast_id)
    if not broadcast:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Broadcast not found"
        )

    # Verify access
    if broadcast["created_by"] != current_user["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    return BroadcastResponse(**broadcast)


@router.post("/test", status_code=status.HTTP_200_OK)
async def test_broadcast(
    message: str,
    test_number: str,
    image_url: Optional[str] = None,
    current_user: dict = Depends(require_role(["owner"]))
):
    """Send a test broadcast message to a single number (Owner only)"""

    try:
        result = await whatsapp_service.send_message(
            to=test_number,
            message=message,
            image_url=image_url
        )

        return {
            "success": result.get("success", False),
            "message": "Test message sent successfully" if result.get("success") else "Failed to send test message",
            "details": result
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to send test message: {str(e)}"
        )
