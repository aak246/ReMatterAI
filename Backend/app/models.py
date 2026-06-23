import uuid
from sqlalchemy import Column, String, Boolean, DateTime, Integer, ForeignKey, Text, BigInteger, Float
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship, Mapped, mapped_column
from .database import Base
from datetime import datetime

'''
class User(Base):
    __tablename__ = "Users"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(Text, nullable=False)
    role = Column(String(20), nullable=False, default="viewer")  # admin|viewer
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())'''

class User(Base):
    __tablename__ = "Users"
    id : Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email : Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash : Mapped[str] = mapped_column(Text, nullable=False)
    role : Mapped[str] = mapped_column(String(20), nullable=False, default="viewer")  # admin|viewer
    is_active : Mapped[bool] = mapped_column(Boolean, default=True)
    created_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


'''
class TelemetryMessage(Base):
    __tablename__ = "telemetry_messages"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    device_id = Column(Text, nullable=False)
    ts_epoch = Column(BigInteger, nullable=False)
    recorded_at = Column(DateTime(timezone=True), nullable=False)
    hot_c = Column(Float, nullable=True)
    cold_c = Column(Float, nullable=True)
    delta_t = Column(Float, nullable=True)
    teg_v = Column(Float, nullable=True)
    teg_a = Column(Float, nullable=True)
    teg_w = Column(Float, nullable=True)
    heater_pwm = Column(Float, nullable=True)
    fan_pwm = Column(Float, nullable=True)
    battery_v = Column(Float, nullable=True)
    status = Column(Text, nullable=True)
    fault = Column(Text, nullable=True)
    raw = Column(JSONB, nullable=False, server_default="{}")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

class RunSession(Base):
    __tablename__ = "run_sessions"
    id = Column(UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid())
    device_id = Column(Text, nullable=False)
    status = Column(Text, nullable=False, server_default="RUNNING")
    started_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    ended_at = Column(DateTime(timezone=True), nullable=True)
    config_snapshot = Column(JSONB, nullable=False, server_default="{}")
    duration_s = Column(Integer, nullable=True)
    peak_hot_c = Column(Float, nullable=True)
    peak_delta_t = Column(Float, nullable=True)
    peak_power_w = Column(Float, nullable=True)
    total_energy_wh = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

class Event(Base):
    __tablename__ = "events"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    device_id = Column(Text, nullable=False)
    run_session_id = Column(UUID(as_uuid=True), nullable=True)
    event_type = Column(Text, nullable=False)
    occurred_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    severity = Column(Text, nullable=True)
    status = Column(Text, nullable=True)
    title = Column(Text, nullable=True)
    message = Column(Text, nullable=True)
    payload = Column(JSONB, nullable=False, server_default=text("'{}'::jsonb"))
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
'''


class TelemetryMessage(Base):
    __tablename__ = "telemetry_messages"
    id : Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    device_id : Mapped[Text] = mapped_column(Text, nullable=False)
    ts_epoch : Mapped[BigInteger] = mapped_column(BigInteger, nullable=False, index=True)
    recorded_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    hot_c : Mapped[float] = mapped_column(Float, nullable=True)
    cold_c : Mapped[float] = mapped_column(Float, nullable=True)
    delta_t : Mapped[float] = mapped_column(Float, nullable=True)
    teg_v : Mapped[float] = mapped_column(Float, nullable=True)
    teg_a : Mapped[float] = mapped_column(Float, nullable=True)
    teg_w : Mapped[float] = mapped_column(Float, nullable=True)
    heater_pwm : Mapped[float] = mapped_column(Float, nullable=True)
    fan_pwm : Mapped[float] = mapped_column(Float, nullable=True)
    battery_v : Mapped[float] = mapped_column(Float, nullable=True)
    status : Mapped[str] = mapped_column(String, nullable=True)
    fault : Mapped[str] = mapped_column(String, nullable=True)
    raw : Mapped[JSONB] = mapped_column(JSONB, nullable=False, server_default="{}")
    created_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

class RunSession(Base):
    __tablename__ = "run_sessions"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=func.gen_random_uuid(), index=True)
    device_id : Mapped[Text] = mapped_column(Text, nullable=False)
    status : Mapped[Text] = mapped_column(Text, nullable=False, server_default="RUNNING")
    started_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    ended_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    config_snapshot : Mapped[JSONB] = mapped_column(JSONB, nullable=False, server_default="{}")
    duration_s : Mapped[Integer] = mapped_column(Integer, nullable=True)
    peak_hot_c : Mapped[float] = mapped_column(Float, nullable=True)
    peak_delta_t : Mapped[float] = mapped_column(Float, nullable=True)
    peak_power_w : Mapped[float] = mapped_column(Float, nullable=True)
    total_energy_wh : Mapped[float] = mapped_column(Float, nullable=True)
    created_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

class Event(Base):
    __tablename__ = "events"

    id : Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=str("gen_random_uuid()"))
    device_id : Mapped[Text] = mapped_column(Text, nullable=False)
    run_session_id : Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=True, index=True)
    event_type : Mapped[Text] = mapped_column(Text, nullable=False)
    occurred_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    severity : Mapped[Text] = mapped_column(Text, nullable=True)
    status : Mapped[Text] = mapped_column(Text, nullable=True)
    title : Mapped[Text] = mapped_column(Text, nullable=True)
    message : Mapped[Text] = mapped_column(Text, nullable=True)
    payload : Mapped[JSONB] = mapped_column(JSONB, nullable=False, server_default=str("'{}'::jsonb"))
    created_at : Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
