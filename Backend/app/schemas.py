from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, Dict, Any
from uuid import UUID
from pydantic import BaseModel

class RegisterIn(BaseModel):
    email: EmailStr
    password: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class TelemetryIn(BaseModel):
    device_id: str
    ts: int

    hot_c:Optional[float] = None
    cold_c: Optional[float] = None
    delta_t: Optional[float] = None
    teg_v: Optional[float] = None
    teg_a: Optional[float] = None
    teg_w: Optional[float] = None
    heater_pwm: Optional[float] = None
    fan_pwm: Optional[float] = None
    battery_v: Optional[float] = None
    status: Optional[str] = None
    fault:Optional[str] = None
class RunStartIn(BaseModel):
    device_id: str
    config_snapshot: Dict[str, Any] | None = {}
    
class RunStopIn(BaseModel):
    run_session_id: str

class EventIn(BaseModel):
    device_id: str
    event_type: str
    severity: str | None = None
    status: str | None = None
    title: str | None = None
    message: str | None = None
    run_session_id: str | None = None