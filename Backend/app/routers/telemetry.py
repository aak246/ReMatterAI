from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import desc, and_
from datetime import datetime, timezone
from app.deps import get_db
from app.schemas import TelemetryIn
from app.models import TelemetryMessage
from app.database import SessionLocal
from app.websoc import hub
import time

router = APIRouter(prefix="/api/telemetry", tags=["telemetry"])

@router.get("/latest")
def get_latest_telemetry(
    device_id: str = Query(...),
    db: Session = Depends(get_db),
):
    row = (
        db.query(TelemetryMessage)
        .filter(TelemetryMessage.device_id == device_id)
        .order_by(desc(TelemetryMessage.recorded_at))
        .first()
    )

    if not row:
        return {"ok": True, "data": None}

    return {
        "ok": True,
        "data": {
            "device_id": row.device_id,
            "ts": row.ts_epoch,
            "recorded_at": row.recorded_at.isoformat() if row.recorded_at else None,
            "hot_c": row.hot_c,
            "cold_c": row.cold_c,
            "delta_t": row.delta_t,
            "teg_v": row.teg_v,
            "teg_a": row.teg_a,
            "teg_w": row.teg_w,
            "heater_pwm": row.heater_pwm,
            "fan_pwm": row.fan_pwm,
            "battery_v": row.battery_v,
            "status": row.status,
            "fault": row.fault,
        },
    }

@router.get("/range")
def get_telemetry_range(
    device_id: str = Query(...),
    from_ts: int | None = Query(None),
    to_ts: int | None = Query(None),
    minutes: int = Query(15, ge=1, le=24 * 60),
    limit: int = Query(5000, ge=1, le=20000),
    db: Session = Depends(get_db),
):
    now = int(time.time())

    if from_ts is None or to_ts is None:
        to_ts = now
        from_ts = now - minutes * 60

    rows = (
        db.query(TelemetryMessage)
        .filter(
            and_(
                TelemetryMessage.device_id == device_id,
                TelemetryMessage.ts_epoch >= from_ts,
                TelemetryMessage.ts_epoch <= to_ts,
            )
        )
        .order_by(TelemetryMessage.ts_epoch.asc())
        .limit(limit)
        .all()
    )

    data = [
        {
            "device_id": r.device_id,
            "ts": r.ts_epoch,
            "hot_c": r.hot_c,
            "cold_c": r.cold_c,
            "delta_t": r.delta_t,
            "teg_w": r.teg_w,
            "heater_pwm": r.heater_pwm,
            "fan_pwm": r.fan_pwm,
            "battery_v": r.battery_v,
            "status": r.status,
            "fault": r.fault,
        }
        for r in rows
    ]

    return {
        "ok": True,
        "device_id": device_id,
        "from_ts": from_ts,
        "to_ts": to_ts,
        "count": len(data),
        "data": data,
    }
# takes in telemetry data
@router.post("") 
async def ingest_telemetry(payload: TelemetryIn, request: Request, db:Session = Depends(get_db)):
  if SessionLocal is None:
      raise HTTPException(status_code=503, detail="Database not configured")
  recorded_at = datetime.fromtimestamp(payload.ts, tz=timezone.utc)
  row = TelemetryMessage(
      device_id=payload.device_id,
      ts_epoch=payload.ts,
      recorded_at=recorded_at,
      hot_c=payload.hot_c,
      cold_c=payload.cold_c,
      delta_t=payload.delta_t,
      teg_v=payload.teg_v,
      teg_a=payload.teg_a,
      teg_w=payload.teg_w,
      heater_pwm=payload.heater_pwm,
      fan_pwm=payload.fan_pwm,
      battery_v=payload.battery_v,
      status=payload.status,
      fault=payload.fault,
      raw=await request.json(),
  )
  db.add(row)
  try:
      db.commit()
      await hub.broadcast(payload.device_id, payload.model_dump())
  except Exception:
      db.rollback()
      return {"ok": True, "deduped": True}

  return {"ok": True}
    
    
