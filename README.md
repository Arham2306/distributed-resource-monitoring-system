# Distributed Real-Time CPU Load Monitoring System

A highly scalable, distributed hardware monitoring platform that tracks CPU, RAM, Disk, and Network I/O metrics across multiple machines in real-time. Designed with a decoupled architecture, it streams sub-second telemetry data via WebSockets to a sleek, responsive React dashboard.

## 🌟 Key Features

- **Distributed Agent Architecture**: Lightweight Python agents run on target machines, silently collecting hardware metrics.
- **Sub-Second Real-Time Streaming**: Agents stream metrics directly to the backend via WebSockets for instantaneous UI updates.
- **Historical Data Persistence**: Metrics are asynchronously stored in a SQLite database for trend analysis and historical graphing.
- **Cross-Platform Compatibility**: Agents can run on Windows, macOS, or Linux simultaneously.
- **Agency-Grade UI**: A beautiful, minimal React dashboard built with Tailwind CSS v4 and Recharts. Includes real-time sparkline graphs, live network speed indicators, and seamless Light/Dark mode toggling.
- **Simulation Mode**: Includes a virtual node generator (`virtual_nodes.py`) to simulate high-scale clusters on a single machine.

## 🛠️ Technology Stack

- **Backend**: Python 3, FastAPI, SQLAlchemy, SQLite, Uvicorn, WebSockets.
- **Agents**: Python 3, `psutil`, `websockets`.
- **Frontend**: React 19 (Vite), Tailwind CSS v4, Recharts, Lucide React.

---

## 🚀 Quick Start Guide

### 1. Start the Backend Server

The backend manages the WebSocket connections and the SQLite database.

```bash
# Clone the repository
git clone <your-repo-url>
cd distributed-resource-monitoring-system

# Create and activate a virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the FastAPI server (Listens on all network interfaces for multi-PC support)
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Start the Frontend Dashboard

Open a **new terminal** (leave the backend running).

```bash
cd frontend
npm install
npm run dev
```

Your dashboard will be available at `http://localhost:5173`.

### 3. Connect Agents (Nodes)

You have two options for generating data. Open a new terminal and activate the `venv` for either approach.

#### Option A: Monitor your real computer
To monitor the machine you are currently working on:
```bash
# Windows
$env:NODE_ID="Main-PC"
python agents\node_agent.py

# Mac/Linux
NODE_ID="Main-PC" python agents/node_agent.py
```

#### Option B: Run the High-Scale Simulation
To simulate a cluster of nodes generating randomized but realistic telemetry data:
```bash
# Windows
$env:NUM_VIRTUAL_NODES="6"
python agents\virtual_nodes.py

# Mac/Linux
NUM_VIRTUAL_NODES="6" python agents/virtual_nodes.py
```

---

## 🌍 Monitoring Multiple Physical Computers (LAN)

To monitor a *different* computer on your local network:
1. Ensure the Backend Server is running on your main PC (`--host 0.0.0.0`).
2. Find your main PC's local IP address (e.g., `192.168.1.50`).
3. On the *second* computer, clone this repo, install Python and `psutil`/`websockets`.
4. Run the agent and point it to the main server:

```bash
# On the second computer (Windows)
$env:SERVER_IP="192.168.1.50"
$env:NODE_ID="Laptop-2"
python agents\node_agent.py
```

*Note: You may need to allow port `8000` through the firewall on your main PC.*

---

## 📁 Project Structure

```
├── agents/                 # Lightweight telemetry collectors
│   ├── node_agent.py       # Real hardware monitoring agent
│   └── virtual_nodes.py    # Cluster simulation script
├── backend/                # FastAPI application
│   ├── routers/            # API and WebSocket endpoints
│   ├── services/           # State management & background tasks
│   ├── models.py           # SQLAlchemy & Pydantic schemas
│   └── main.py             # Server entry point
├── frontend/               # React Dashboard (Vite)
│   ├── src/App.jsx         # Main UI and layout
│   ├── src/index.css       # Tailwind v4 theme variables
│   └── src/hooks/          # Custom WebSocket hooks
├── requirements.txt        # Python backend dependencies
└── README.md               # Documentation
```
