from pydantic import BaseModel
from uuid import UUID



class LeaderboardEntryResponse(BaseModel):
    id: UUID
    name: str
    points: int