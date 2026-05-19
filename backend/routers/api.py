from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.models import MetricHistory
from backend.services.state_manager import state_manager

router = APIRouter()

@router.get("/api/nodes")
def get_nodes():
    return [node.model_dump() for node in state_manager.nodes.values()]

@router.get("/api/history/{node_id}")
def get_history(node_id: str, limit: int = 100, db: Session = Depends(get_db)):
    # Returns the most recent metrics for the given node
    history = db.query(MetricHistory).filter(MetricHistory.node_id == node_id).order_by(MetricHistory.timestamp.desc()).limit(limit).all()
    # Reverse to have chronological order for charts
    history = list(reversed(history))
    
    return [
        {
            "timestamp": h.timestamp.isoformat(),
            "cpu": h.cpu_percent,
            "ram": h.ram_percent,
            "disk": h.disk_percent,
            "net_sent_mbps": h.net_sent_mbps,
            "net_recv_mbps": h.net_recv_mbps
        }
        for h in history
    ]
