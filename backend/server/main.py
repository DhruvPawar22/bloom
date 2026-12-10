import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv      
from server.routers import api_router
load_dotenv()

def allowed_origins() -> list[str]:
    """CORS_ORIGINS (comma separated) plus FRONTEND_URL. With neither set (local dev) allow any origin."""
    origins = [o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
    frontend = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    if os.getenv("CORS_ORIGINS", "").strip() and frontend and frontend not in origins:
        origins.append(frontend)
    return origins or ["*"]


ORIGINS = allowed_origins()
app = FastAPI(title="Bloom API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_credentials=ORIGINS != ["*"],  # auth uses a Bearer header, but cookies stay possible for named origins
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(api_router)

@app.get("/health")
async def health_check():
    return {"status": "healthy"}