import time
import asyncio
from typing import Dict, List, Set
from fastapi import WebSocket
from backend.models import NodeStatus, MetricPayload
from backend.config import NODE_TIMEOUT_SECONDS

class StateManager:
    def __init__(self):
        # In-memory store for node statuses
        self.nodes: Dict[str, NodeStatus] = {}
        
        # Connected dashboard clients
        self.dashboard_clients: Set[WebSocket] = set()

    async def connect_dashboard(self, websocket: WebSocket):
        await websocket.accept()
        self.dashboard_clients.add(websocket)
        # Send current state only to the newly connected client
        try:
            await websocket.send_json({"type": "init", "data": [n.model_dump() for n in self.nodes.values()]})
        except Exception:
            self.dashboard_clients.discard(websocket)

    def disconnect_dashboard(self, websocket: WebSocket):
        if websocket in self.dashboard_clients:
            self.dashboard_clients.remove(websocket)

    async def update_node_metrics(self, payload: MetricPayload):
        node_id = payload.node_id
        is_new_or_reconnected = False
        
        if node_id not in self.nodes or self.nodes[node_id].status == "offline":
            is_new_or_reconnected = True
            
        self.nodes[node_id] = NodeStatus(
            node_id=node_id,
            status="online",
            last_seen=time.time(),
            latest_metrics=payload
        )
        
        # Broadcast the metrics to all dashboards
        await self._broadcast_to_dashboards({"type": "metrics_update", "data": payload.model_dump()})
        
        if is_new_or_reconnected:
             await self._broadcast_to_dashboards({"type": "node_status_change", "data": {"node_id": node_id, "status": "online"}})

    async def _broadcast_to_dashboards(self, message: dict):
        dead_clients = set()
        for client in self.dashboard_clients:
            try:
                await client.send_json(message)
            except Exception:
                dead_clients.add(client)
                
        for client in dead_clients:
            self.dashboard_clients.remove(client)

    async def check_offline_nodes(self):
        """Background task to mark nodes offline if they timeout"""
        while True:
            current_time = time.time()
            for node_id, node in self.nodes.items():
                if node.status == "online" and (current_time - node.last_seen > NODE_TIMEOUT_SECONDS):
                    node.status = "offline"
                    # Notify dashboards
                    await self._broadcast_to_dashboards({"type": "node_status_change", "data": {"node_id": node_id, "status": "offline"}})
            
            await asyncio.sleep(5)

# Global singleton
state_manager = StateManager()
