from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.deps import get_db
from app.models import RunSession, TelemetryMessage
from pydantic import BaseModel
from typing import Dict, Any
from app.schemas import RunStartIn, RunStopIn
from datetime import datetime, timezone

router = APIRouter(prefix="/api/runs", tags=["runs"])

'''
class RunStartIn(BaseModel):
    device_id: str
    config_snapshot: Dict[str, Any] | None = {}
'''
@router.post("/start")
def start_run(payload: RunStartIn, db: Session = Depends(get_db)):

    run = RunSession(
        device_id=payload.device_id,
        config_snapshot=payload.config_snapshot,
        status="RUNNING"
    )

    db.add(run)
    db.commit()
    db.refresh(run)

    return {
        "ok": True,
        "run_session_id": str(run.id),
        "device_id": run.device_id,
        "started_at": run.started_at
    }
@router.post("/stop")
def stop_run(payload: RunStopIn, db: Session = Depends(get_db)):
    run = db.query(RunSession).filter(RunSession.id == payload.run_session_id).first()

    if not run:
        raise HTTPException(status_code=404, detail="Run session not found")

    if run.status != "RUNNING":
        raise HTTPException(status_code=400, detail="Run is not active")

    ended_at = datetime.now(timezone.utc)

    telemetry_rows = (
        db.query(TelemetryMessage)
        .filter(TelemetryMessage.run_session_id == run.id)
        .order_by(TelemetryMessage.recorded_at.asc())
        .all()
    )

    if not telemetry_rows:
        run.ended_at = ended_at
        run.status = "STOPPED"
        run.duration_s = int((ended_at - run.started_at).total_seconds())
        run.updated_at = ended_at

        db.commit()
        db.refresh(run)

        return {
            "ok": True,
            "run_session_id": str(run.id),
            "ended_at": run.ended_at,
            "duration_s": run.duration_s,
            "peak_hot_c": None,
            "peak_delta_t": None,
            "peak_power_w": None,
            "total_energy_wh": 0.0
        }

    peak_hot_c = max((row.hot_c or 0) for row in telemetry_rows)
    peak_delta_t = max((row.delta_t or 0) for row in telemetry_rows)
    peak_power_w = max((row.teg_w or 0) for row in telemetry_rows)

    total_energy_wh = 0.0
    for i in range(1, len(telemetry_rows)):
        prev = telemetry_rows[i - 1]
        curr = telemetry_rows[i]

        prev_t = prev.recorded_at
        curr_t = curr.recorded_at

        if prev_t and curr_t:
            dt_hours = (curr_t - prev_t).total_seconds() / 3600.0
            power_w = prev.teg_w or 0.0
            total_energy_wh += power_w * dt_hours

    run.ended_at = ended_at
    run.status = "STOPPED"
    run.duration_s = int((ended_at - run.started_at).total_seconds())
    run.peak_hot_c = peak_hot_c
    run.peak_delta_t = peak_delta_t
    run.peak_power_w = peak_power_w
    run.total_energy_wh = round(total_energy_wh, 3)
    run.updated_at = ended_at

    db.commit()
    db.refresh(run)

    return {
        "ok": True,
        "run_session_id": str(run.id),
        "ended_at": run.ended_at,
        "duration_s": run.duration_s,
        "peak_hot_c": run.peak_hot_c,
        "peak_delta_t": run.peak_delta_t,
        "peak_power_w": run.peak_power_w,
        "total_energy_wh": run.total_energy_wh
    }

@router.get("/{run_session_id}")
def get_run(run_session_id: str, db: Session = Depends(get_db)):
    run = db.query(RunSession).filter(RunSession.id == run_session_id).first()

    if not run:
        raise HTTPException(status_code=404, detail="Run session not found")

    return {
        "ok": True,
        "run": {
            "id": str(run.id),
            "device_id": run.device_id,
            "status": run.status,
            "started_at": run.started_at,
            "ended_at": run.ended_at,
            "duration_s": run.duration_s,
            "peak_hot_c": run.peak_hot_c,
            "peak_delta_t": run.peak_delta_t,
            "peak_power_w": run.peak_power_w,
            "total_energy_wh": run.total_energy_wh,
            "config_snapshot": run.config_snapshot,
        }
    }

@router.get("")
def list_runs(db: Session = Depends(get_db)):
    runs = db.query(RunSession).order_by(RunSession.started_at.desc()).all()

    return {
        "ok": True,
        "runs": [
            {
                "id": str(run.id),
                "device_id": run.device_id,
                "status": run.status,
                "started_at": run.started_at,
                "ended_at": run.ended_at,
                "duration_s": run.duration_s,
                "peak_hot_c": run.peak_hot_c,
                "peak_delta_t": run.peak_delta_t,
                "peak_power_w": run.peak_power_w,
                "total_energy_wh": run.total_energy_wh,
            }
            for run in runs
        ]
    }
