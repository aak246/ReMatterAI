from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.deps import get_db
from app.models import TelemetryMessage
from app.models import RunSession
from pydantic import BaseModel
from typing import Dict, Any
from app.schemas import RunStartIn, RunStopIn
from datetime import datetime, timezone




from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models import Event
from app.schemas import EventIn
from app.websoc import hub

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post("")
async def create_event(payload: EventIn, db: Session = Depends(get_db)):
    event = Event(
        device_id=payload.device_id,
        run_session_id=payload.run_session_id,
        event_type=payload.event_type,
        severity=payload.severity,
        status=payload.status,
        title=payload.title,
        message=payload.message,
    )

    db.add(event)
    db.commit()
    db.refresh(event)

    await hub.broadcast(
        event.device_id,
        {
            "kind": "event",
            "event_type": event.event_type,
            "severity": event.severity,
            "status": event.status,
            "title": event.title,
            "message": event.message,
            "device_id": event.device_id,
            "run_id": str(event.run_session_id) if event.run_session_id else None,
            "run_session_id": str(event.run_session_id) if event.run_session_id else None,
            "occurred_at": event.occurred_at.isoformat() if event.occurred_at else None,
        },
    )

    return {
        "ok": True,
        "event_id": str(event.id),
    }


@router.get("")
def get_events(
    run_session_id: str | None = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(Event)

    if run_session_id:
        query = query.filter(Event.run_session_id == run_session_id)

    events = query.order_by(Event.occurred_at.desc()).all()

    return {
        "ok": True,
        "events": [
            {
                "id": str(e.id),
                "device_id": e.device_id,
                "run_session_id": str(e.run_session_id) if e.run_session_id else None,
                "event_type": e.event_type,
                "severity": e.severity,
                "status": e.status,
                "title": e.title,
                "message": e.message,
                "occurred_at": e.occurred_at,
            }
            for e in events
        ]
    }

