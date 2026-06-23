from typing import Dict, Set
from fastapi import WebSocket
import asyncio
#A bit of a test to hold up just to carry the data over for dev team
class Hub:
    def __init__(self):
        self._conns: Dict[str, Set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, device_id: str, ws: WebSocket):
        await ws.accept()
        async with self._lock:
            self._conns.setdefault(device_id, set()).add(ws)

    async def disconnect(self, device_id: str, ws: WebSocket):
        async with self._lock:
            s = self._conns.get(device_id)
            if not s:
                return
            s.discard(ws)
            if not s:
                self._conns.pop(device_id, None)

    async def broadcast(self,device_id: str, payload: dict):
        async with self._lock:
            targets = list(self._conns.get(device_id, set()))
        dead = []
        for ws in targets:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        if dead:
            async with self._lock:
                s = self._conns.get(device_id, set())
                for ws in dead:
                    s.discard(ws)
hub = Hub()
