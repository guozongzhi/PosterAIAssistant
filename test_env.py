import sys
import os
sys.path.insert(0, os.path.join(os.getcwd(), 'backend'))
from app.config import settings
print("MCP URL:", settings.XHS_MCP_URL)
