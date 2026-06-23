"""
WebSocket endpoint that streams the latest telemetry row to every
connected dashboard client once per second.

Clients just connect – no messages required from the browser side.
If no database is configured the endpoint sends **simulated** telemetry
so the dashboard can be developed / demoed without a real DB.
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.database import SessionLocal
from app.models import TelemetryMessage
import asyncio, json, datetime, traceback, logging, math, random, time

logger = logging.getLogger(__name__)

router = APIRouter(tags=["telemetry-ws"])

# ── simulated-telemetry generator ────────────────────────────────────
_SIM_START = time.time()


def _simulated_telemetry() -> dict:
    """Generate realistic-looking telemetry that drifts over time."""
    t = time.time() - _SIM_START          # seconds since server boot
    noise = random.gauss(0, 1)

    hot_c   = round(165 + 20 * math.sin(t / 30) + noise * 2, 1)
    cold_c  = round(32 + 6 * math.sin(t / 45 + 1) + noise * 0.5, 1)
    delta_t = round(hot_c - cold_c, 1)

    teg_v   = round(3.8 + 0.6 * math.sin(t / 25) + noise * 0.05, 3)
    teg_a   = round(0.9 + 0.3 * math.sin(t / 20 + 2) + noise * 0.02, 3)
    teg_w   = round(teg_v * teg_a, 2)

    heater_pwm = round(max(0, min(1, 0.65 + 0.1 * math.sin(t / 35) + noise * 0.02)), 3)
    fan_pwm    = round(max(0, min(1, 0.50 + 0.15 * math.sin(t / 40 + 3) + noise * 0.02)), 3)
    battery_v  = round(12.4 + 0.3 * math.sin(t / 60) + noise * 0.05, 2)

    return {
        "device_id": "sim-01",
        "ts": int(time.time()),
        "hot_c": hot_c,
        "cold_c": cold_c,
        "delta_t": delta_t,
        "teg_v": teg_v,
        "teg_a": teg_a,
        "teg_w": teg_w,
        "heater_pwm": heater_pwm,
        "fan_pwm": fan_pwm,
        "battery_v": battery_v,
        "status": "simulated",
        "fault": None,
        "recorded_at": datetime.datetime.utcnow().isoformat(),
    }


# ── helpers ──────────────────────────────────────────────────────────
def _serialize_row(row: TelemetryMessage) -> dict:
    """Convert a SQLAlchemy row to a plain JSON-safe dict."""
    return {
        "device_id": row.device_id,
        "ts": row.ts_epoch,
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
        "recorded_at": row.recorded_at.isoformat() if row.recorded_at else None,
    }


def _latest_telemetry() -> dict:
    """Pull the newest telemetry row from the DB, or fall back to simulation."""
    if SessionLocal is None:
        return _simulated_telemetry()
    try:
        db = SessionLocal()
        try:
            row = (
                db.query(TelemetryMessage)
                .order_by(TelemetryMessage.ts_epoch.desc())
                .first()
            )
            if row:
                return _serialize_row(row)
            # DB exists but is empty → use simulated data
            return _simulated_telemetry()
        finally:
            db.close()
    except Exception:
        logger.warning("DB query failed — falling back to simulation:\n%s", traceback.format_exc())
        return _simulated_telemetry()


# ── websocket route ──────────────────────────────────────────────────
@router.websocket("/ws/telemetry")
async def telemetry_ws(ws: WebSocket):
    await ws.accept()
    try:
        while True:
            data = _latest_telemetry() # connect to databse to get results for frontend
            await ws.send_json(data)
            await asyncio.sleep(1)          # ~1 Hz refresh
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        logger.error("WS error: %s", exc)
        try:
            await ws.close()
        except Exception:
            pass
