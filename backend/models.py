from sqlalchemy import Column, Integer, String, Float, DateTime
from pydantic import BaseModel, ConfigDict
from backend.database import Base
from datetime import datetime, timezone

# SQLAlchemy Models
class MetricHistory(Base):
    __tablename__ = "metric_history"

    id = Column(Integer, primary_key=True, index=True)
    node_id = Column(String, index=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    cpu_percent = Column(Float)
    ram_percent = Column(Float)
    disk_percent = Column(Float)
    net_sent_mbps = Column(Float, default=0.0)
    net_recv_mbps = Column(Float, default=0.0)

# Pydantic Schemas
class MetricPayload(BaseModel):
    node_id: str
    timestamp: str
    cpu: float
    ram: float
    disk: float
    net_sent_mbps: float = 0.0
    net_recv_mbps: float = 0.0
    status: str = "online"
    
class NodeStatus(BaseModel):
    node_id: str
    status: str
    last_seen: float
    latest_metrics: MetricPayload | None = None
    
    model_config = ConfigDict(from_attributes=True)
