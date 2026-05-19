import psutil
import asyncio
import websockets
import json
import os
import time
import platform
from datetime import datetime, timezone

# Server configuration
SERVER_IP = os.getenv("SERVER_IP", "localhost")
SERVER_PORT = os.getenv("SERVER_PORT", "8000")
SERVER_WS_URL = f"ws://{SERVER_IP}:{SERVER_PORT}/ws/agent"

class NodeAgent:
    def __init__(self, node_id: str, interval: int = 2):
        self.node_id = node_id
        self.interval = interval
        self.ws_url = f"{SERVER_WS_URL}/{self.node_id}"
        self.last_net_io = psutil.net_io_counters()
        self.last_net_time = time.time()
        
    def get_metrics(self) -> dict:
        cpu = psutil.cpu_percent(interval=0)
        ram = psutil.virtual_memory().percent
        disk_path = 'C:\\' if platform.system() == 'Windows' else '/'
        disk = psutil.disk_usage(disk_path).percent
        
        current_net_io = psutil.net_io_counters()
        current_time = time.time()
        time_delta = current_time - self.last_net_time
        
        if time_delta > 0:
            # Convert bytes to Mbps (Megabits per second)
            net_sent_mbps = ((current_net_io.bytes_sent - self.last_net_io.bytes_sent) * 8) / (1_000_000 * time_delta)
            net_recv_mbps = ((current_net_io.bytes_recv - self.last_net_io.bytes_recv) * 8) / (1_000_000 * time_delta)
        else:
            net_sent_mbps = 0.0
            net_recv_mbps = 0.0
            
        self.last_net_io = current_net_io
        self.last_net_time = current_time
        
        return {
            "node_id": self.node_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "cpu": cpu,
            "ram": ram,
            "disk": disk,
            "net_sent_mbps": round(net_sent_mbps, 2),
            "net_recv_mbps": round(net_recv_mbps, 2),
            "status": "online"
        }

    async def start(self):
        print(f"Agent {self.node_id} starting. Connecting to {self.ws_url}")
        while True:
            try:
                async with websockets.connect(self.ws_url) as ws:
                    print(f"[{self.node_id}] Connected to server.")
                    while True:
                        metrics = self.get_metrics()
                        await ws.send(json.dumps(metrics))
                        await asyncio.sleep(self.interval)
            except websockets.exceptions.ConnectionClosed:
                print(f"[{self.node_id}] Connection closed. Reconnecting in 3 seconds...")
                await asyncio.sleep(3)
            except ConnectionRefusedError:
                print(f"[{self.node_id}] Connection refused. Is the server running? Retrying in 3 seconds...")
                await asyncio.sleep(3)
            except Exception as e:
                print(f"[{self.node_id}] Unexpected error: {e}. Retrying...")
                await asyncio.sleep(3)

if __name__ == "__main__":
    node_id = os.getenv("NODE_ID", "Node-Single")
    interval = int(os.getenv("INTERVAL", 2))
    
    agent = NodeAgent(node_id, interval)
    asyncio.run(agent.start())
