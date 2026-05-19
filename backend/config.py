import os

# Server configuration
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", 8000))

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./metrics.db")

# Agent configuration
NODE_TIMEOUT_SECONDS = int(os.getenv("NODE_TIMEOUT_SECONDS", 10))
