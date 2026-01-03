# Services
from ..core.config import settings

# Database instance - initialized based on settings
_db_instance = None


def get_db():
    """
    Get database instance based on configuration.
    Uses MongoDB by default (Docker Swarm deployment).
    Can use Firestore if USE_FIRESTORE=True (for GCP or remote Firestore).
    """
    global _db_instance
    
    if _db_instance is None:
        if settings.USE_FIRESTORE:
            from .database import FirestoreDB
            _db_instance = FirestoreDB()
            print("📦 Using Firestore database")
        else:
            from .mongodb import MongoDB
            _db_instance = MongoDB()
            print("📦 Using MongoDB database")
    
    return _db_instance


# Export commonly used functions
__all__ = ["get_db"]
