from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from pydantic import ValidationError
import json
from backend.services.state_manager import state_manager
from backend.models import MetricPayload, MetricHistory
from backend.database import get_db

router = APIRouter()

@router.websocket("/ws/dashboard")
async def websocket_dashboard(websocket: WebSocket):
    await state_manager.connect_dashboard(websocket)
    try:
        while True:
            # Dashboard doesn't send data, just listen
            await websocket.receive_text()
    except WebSocketDisconnect:
        state_manager.disconnect_dashboard(websocket)

@router.websocket("/ws/agent/{node_id}")
async def websocket_agent(websocket: WebSocket, node_id: str, db: Session = Depends(get_db)):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            try:
                payload_dict = json.loads(data)
                # Parse to Pydantic model
                payload = MetricPayload(**payload_dict)
                
                # Update in-memory state
                await state_manager.update_node_metrics(payload)
                
                # Store history asynchronously (or synchronously depending on SQLAlchemy setup, keeping it simple for now)
                # It's better to process this in a background task for high-throughput, but this is fine for the scale
                history = MetricHistory(
                    node_id=payload.node_id,
                    timestamp=datetime.fromisoformat(payload.timestamp),
                    cpu_percent=payload.cpu,
                    ram_percent=payload.ram,
                    disk_percent=payload.disk,
                    net_sent_mbps=payload.net_sent_mbps,
                    net_recv_mbps=payload.net_recv_mbps
                )
                db.add(history)
                db.commit()

            except ValidationError as e:
                print(f"Validation error from {node_id}: {e}")
            except Exception as e:
                print(f"Error processing agent message: {e}")
                
    except WebSocketDisconnect:
        print(f"Agent {node_id} disconnected")
        # Let the state manager background task handle timeouts, or mark offline immediately.
        # Marking offline immediately is faster.
        if node_id in state_manager.nodes:
            state_manager.nodes[node_id].status = "offline"
            await state_manager._broadcast_to_dashboards({"type": "node_status_change", "data": {"node_id": node_id, "status": "offline"}})
