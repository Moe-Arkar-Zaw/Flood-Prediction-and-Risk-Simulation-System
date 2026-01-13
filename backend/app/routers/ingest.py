from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..utils.auth import get_admin_user

router = APIRouter(prefix="/admin", tags=["Admin Panel"], dependencies=[Depends(get_admin_user)])

@router.post("/ingest")
async def trigger_ingest(db: Session = Depends(get_db)):
    """Trigger ingestion of CSV data into the database (latest + history)."""
    from ..services.ingest import ingest_all

    # Run ingestion using the current DB session
    result = ingest_all(db=db)

    return {
        "message": "Ingestion completed",
        "result": result
    }
