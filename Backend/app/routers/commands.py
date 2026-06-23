"""
REST endpoint that accepts machine commands from the dashboard.

Supported actions:
  - start_run      : begin a processing run
  - stop_run       : stop the current run
  - set_mode       : change operating mode (Manual / PID_TEMP / Optimize Power)
  - e_stop         : emergency stop
  - set_heater     : set heater duty  0-100 (clamped to HEATER_MAX)
  - set_pid_target : set PID target temperature in °C (clamped to PID_MAX)
  - set_fan        : set fan speed 0-100
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import logging, datetime

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["commands"])

VALID_MODES = {"Manual", "PID_TEMP", "Optimize Power"}
HEATER_MAX  = 80   # hard clamp – never allow > 80 %
PID_TEMP_MIN = 20
PID_TEMP_MAX = 300
FAN_MAX      = 100

# ── in-memory state (replace with DB / hardware bridge later) ────────
_machine_state: dict = {
    "running": False,
    "mode": "Manual",
    "heater_duty": 0,        # 0-80
    "pid_target": 150.0,     # °C
    "fan_speed": 50,          # 0-100
    "last_command_at": None,
}


# ── schemas ──────────────────────────────────────────────────────────
class CommandIn(BaseModel):
    action: str                       # start_run | stop_run | set_mode | e_stop | set_heater | set_pid_target | set_fan
    mode: Optional[str] = None        # only for set_mode
    value: Optional[float] = None     # numeric payload for sliders / inputs


class CommandOut(BaseModel):
    ok: bool
    message: str
    state: dict


# ── route ────────────────────────────────────────────────────────────
@router.post("/command", response_model=CommandOut)
def send_command(cmd: CommandIn):
    action = cmd.action.lower().strip()
    now = datetime.datetime.now().isoformat()

    if action == "start_run":
        _machine_state["running"] = True
        _machine_state["last_command_at"] = now
        logger.info("[CMD] start_run")
        return CommandOut(ok=True, message="Run started", state=_machine_state)

    if action == "stop_run":
        _machine_state["running"] = False
        _machine_state["last_command_at"] = now
        logger.info("[CMD] stop_run")
        return CommandOut(ok=True, message="Run stopped", state=_machine_state)

    if action == "set_mode":
        if cmd.mode not in VALID_MODES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid mode '{cmd.mode}'. Must be one of {VALID_MODES}",
            )
        _machine_state["mode"] = cmd.mode
        _machine_state["last_command_at"] = now
        logger.info("[CMD] set_mode → %s", cmd.mode)
        return CommandOut(ok=True, message=f"Mode set to {cmd.mode}", state=_machine_state)

    if action == "e_stop":
        _machine_state["running"] = False
        _machine_state["heater_duty"] = 0
        _machine_state["fan_speed"] = 0
        _machine_state["last_command_at"] = now
        logger.warning("[CMD] *** E-STOP ***")
        return CommandOut(ok=True, message="Emergency stop activated", state=_machine_state)

    # ── heater duty (clamped to HEATER_MAX) ──
    if action == "set_heater":
        if cmd.value is None:
            raise HTTPException(status_code=400, detail="Missing 'value' for set_heater")
        clamped = int(max(0, min(HEATER_MAX, cmd.value)))
        _machine_state["heater_duty"] = clamped
        _machine_state["last_command_at"] = now
        logger.info("[CMD] set_heater → %d%%", clamped)
        return CommandOut(ok=True, message=f"Heater duty set to {clamped}%", state=_machine_state)

    # ── PID target temperature ──
    if action == "set_pid_target":
        if cmd.value is None:
            raise HTTPException(status_code=400, detail="Missing 'value' for set_pid_target")
        clamped = round(max(PID_TEMP_MIN, min(PID_TEMP_MAX, cmd.value)), 1)
        _machine_state["pid_target"] = clamped
        _machine_state["last_command_at"] = now
        logger.info("[CMD] set_pid_target → %.1f°C", clamped)
        return CommandOut(ok=True, message=f"PID target set to {clamped}°C", state=_machine_state)

    # ── fan speed ──
    if action == "set_fan":
        if cmd.value is None:
            raise HTTPException(status_code=400, detail="Missing 'value' for set_fan")
        clamped = int(max(0, min(FAN_MAX, cmd.value)))
        _machine_state["fan_speed"] = clamped
        _machine_state["last_command_at"] = now
        logger.info("[CMD] set_fan → %d%%", clamped)
        return CommandOut(ok=True, message=f"Fan speed set to {clamped}%", state=_machine_state)

    raise HTTPException(status_code=400, detail=f"Unknown action '{action}'")


@router.get("/state")
def get_state():
    """Return current machine state."""
    return _machine_state
