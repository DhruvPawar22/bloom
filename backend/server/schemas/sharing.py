import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr


class InviteCreate(BaseModel):
    partner_email: EmailStr


class ShareOut(BaseModel):
    id: uuid.UUID
    partner_email: str
    accepted: bool
    created_at: Optional[datetime] = None
    accepted_at: Optional[datetime] = None
    invite_token: str

    model_config = {"from_attributes": True}


class SharedWithMeOut(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    owner_email: str
    owner_display_name: Optional[str] = None
    accepted_at: Optional[datetime] = None
