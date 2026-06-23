from fastapi import HTTPException
from .database import SessionLocal

def get_db():
    if SessionLocal is None:
        raise HTTPException(status_code=503, detail="Database isn't configured")
    db = SessionLocal()
    try:
        yield db
    finally:

        db.close()

