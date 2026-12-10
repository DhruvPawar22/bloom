from fastapi import APIRouter

from server.routers import auth, logs, cycle, sharing

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(logs.router)
api_router.include_router(cycle.router)
api_router.include_router(sharing.router)