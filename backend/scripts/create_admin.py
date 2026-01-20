"""
Script to create admin user for GiftuPoint
Admin credentials:
Email: admin@giftupoint.com
Password: 764S39oBJ9gR9D3Xgdx
"""

import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent))

from app.services.mongodb import db
from app.core.security import get_password_hash
from datetime import datetime


async def create_admin_user():
    """Create admin user if doesn't exist"""
    
    # Connect to database
    await db.connect()
    
    try:
        # Check if admin already exists
        admin_email = "admin@giftupoint.com"
        existing_admin = await db.get_user_by_email(admin_email)
        
        if existing_admin:
            print("=" * 60)
            print("✅ Admin user already exists")
            print("=" * 60)
            print(f"Email: {admin_email}")
            print(f"User ID: {existing_admin['user_id']}")
            print("=" * 60)
            return
        
        # Create admin user
        admin_password = "764S39oBJ9gR9D3Xgdx"
        hashed_password = get_password_hash(admin_password)
        
        admin_data = {
            "email": admin_email,
            "full_name": "GiftuPoint Admin",
            "role": "admin",
            "hashed_password": hashed_password,
            "is_active": True,
            "email_verified": True,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        admin_id = await db.create("users", admin_data)
        
        print("=" * 60)
        print("✅ ADMIN USER CREATED SUCCESSFULLY")
        print("=" * 60)
        print(f"Email: {admin_email}")
        print(f"Password: {admin_password}")
        print(f"User ID: {admin_id}")
        print("=" * 60)
        print("⚠️  IMPORTANT: Keep these credentials secure!")
        print("=" * 60)
        
    except Exception as e:
        print("=" * 60)
        print("❌ ERROR CREATING ADMIN USER")
        print("=" * 60)
        print(f"Error: {str(e)}")
        print("=" * 60)
        raise e
    
    finally:
        # Disconnect from database
        await db.disconnect()


if __name__ == "__main__":
    asyncio.run(create_admin_user())
