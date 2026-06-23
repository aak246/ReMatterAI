from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.database import SessionLocal
from app.models import TelemetryMessage
import asyncio, json, datetime, traceback, logging, math, random, time
from app.websoc import hub



router = APIRouter(prefix="/ws", tags=["ESP32"])
'''device_id: str = Query(...)'''

@router.websocket("/esp32")
async def ws_events(websocket: WebSocket, device_id: str ="1"):
    await hub.connect(device_id, websocket)
    try:
        while True:
            await asyncio.sleep(30)
    except WebSocketDisconnect:
        await hub.disconnect(device_id, websocket)
    except Exception:
        await hub.disconnect(device_id, websocket)
        
 
 
'''     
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
'''  