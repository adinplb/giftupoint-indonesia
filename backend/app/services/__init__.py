# Services
from .mongodb import MongoDB

# Database instance - MongoDB
_db_instance = None


def get_db():
    """Get MongoDB database instance."""
    global _db_instance
    
    if _db_instance is None:
        _db_instance = MongoDB()
        print("📦 Using MongoDB database")
    
    return _db_instance


# Export commonly used functions
__all__ = ["get_db"]
