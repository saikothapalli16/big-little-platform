from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.api.events import router as events_router
from backend.app.api.challenge import router as challenge_router
from backend.app.api.family import router as family_router
from backend.app.api.submissions import router as submissions_router
from backend.app.api.organization import router as organization_router
from backend.app.api.leaderboard import router as leaderboard_router
import backend.app.models


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok"}

app.include_router(leaderboard_router)
app.include_router(organization_router)
app.include_router(events_router)
app.include_router(family_router)
app.include_router(challenge_router)
app.include_router(submissions_router)
