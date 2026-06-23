#Note to self: This is the auth endpoints selection portion so check full stack for examples and whatever.
from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database import Base, engine, SessionLocal
from app.deps import get_db
from app.models import User
from app.schemas import RegisterIn, LoginIn
from app.auth import hash_password, verify_password, create_token, require_role
from app.routers.intake import router as intake_router
from app.routers.telemetry import router as telemetry_router
from app.routers.runs import router as runs_router
from fastapi.middleware.cors import CORSMiddleware
from app.routers.telemetry import router as telemetry_router
from app.routers.ws_telemetry import router as ws_telemetry_router
from app.routers.commands import router as commands_router
from app.websoc import hub
from app.routers.runs import router as runs_router
from app.routers.events import router as events_router
import asyncio
from app.routers.arduino import router as device_router
# Note to self: This dds routers for facilities runs and alerts

app = FastAPI()
if engine is not None:
    Base.metadata.create_all(bind=engine)

@app.get("/health")
def health():
    return{"ok": True}

@app.post("/auth/bootstrap")
def bootstrap_admin(payload: RegisterIn, db: Session = Depends(get_db)):
    # Note to self: This part should only allowed if NO users exist
    if db.query(User).first():
        raise HTTPException(status_code=403, detail="Bootstrap already completed")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="admin",
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"ok": True, "email": user.email, "role": user.role}
    #return {"message": "Admin created"}

@app.post("/auth/users", dependencies=[Depends(require_role("admin"))])
def create_user(payload: RegisterIn, db: Session = Depends(get_db)):
    
    # registerIn doesn't have role attribute
    # registerIn doesn't have role attribute
    role = payload.role or "viewer" 
    # registerIn doesn't have role attribute
    # registerIn doesn't have role attribute
    
    if role not in ("admin", "viewer"):
        raise HTTPException(status_code=400, detail="Invalid role")

    user = User(email=payload.email, password_hash=hash_password(payload.password), role=role)
    db.add(user)
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(status_code=400, detail="Email already exists")
    return {"message": "User created"}
#Note to self: Finish a login payload before taking a nap. Check full stack examples
@app.post("/auth/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, str(user.password_hash)):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="User disabled")

    token = create_token(str(user.id), str(user.role))
    return {"token": token, "role": user.role}
async def ws_telemetry(ws: WebSocket, device_id: str = Query()):
    await hub.connect(device_id, ws)
    try:
        while True:
            #Note to self: keeps connection alive
            await ws.receive_text()
    except WebSocketDisconnect:
        await hub.disconnect(device_id, ws)
    except Exception:
        await hub.disconnect(device_id, ws)
@app.websocket("/ws/events")
async def ws_events(websocket: WebSocket, device_id: str = Query(...)):
    await hub.connect(device_id, websocket)
    try:
        while True:
            await asyncio.sleep(30)
    except WebSocketDisconnect:
        await hub.disconnect(device_id, websocket)
    except Exception:
        await hub.disconnect(device_id, websocket)
        
allow_origins = ["http://localhost:3000","http://localhost:8080","http://localhost:5173","https://frontend-service-production-6dc4.up.railway.app", "https://frontend-service-production-9497.up.railway.app"]
app.add_middleware(
    CORSMiddleware, 
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(intake_router)
app.include_router(telemetry_router)
app.include_router(ws_telemetry_router)
app.include_router(commands_router)
app.include_router(runs_router)
app.include_router(events_router)
















