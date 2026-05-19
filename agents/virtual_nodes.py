import asyncio
import os
from node_agent import NodeAgent

async def run_virtual_nodes(num_nodes: int):
    print(f"Starting {num_nodes} virtual nodes...")
    
    tasks = []
    for i in range(1, num_nodes + 1):
        node_id = f"Node-{i}"
        # Start each agent with a slightly staggered start to prevent overwhelming the server all at once
        agent = NodeAgent(node_id=node_id, interval=2)
        
        async def start_delayed_agent(agent_instance, delay):
            await asyncio.sleep(delay)
            await agent_instance.start()
            
        tasks.append(start_delayed_agent(agent, i * 0.5))
        
    await asyncio.gather(*tasks)

if __name__ == "__main__":
    # Allow configuring node count via env var
    num_nodes = int(os.getenv("NUM_VIRTUAL_NODES", 4))
    
    try:
        asyncio.run(run_virtual_nodes(num_nodes))
    except KeyboardInterrupt:
        print("Virtual nodes stopped.")
