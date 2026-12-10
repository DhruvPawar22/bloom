import uuid
from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, UniqueConstraint, false
from sqlalchemy.dialects.postgresql import UUID

from server.database import Base


class PartnerShare(Base):
    __tablename__ = "partner_shares"
    __table_args__ = (UniqueConstraint("owner_id", "partner_email", name="uq_partner_share_owner_email"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    partner_email = Column(String, nullable=False)  # stored lower-cased
    partner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    invite_token = Column(String, nullable=False, unique=True)
    accepted = Column(Boolean, nullable=False, default=False, server_default=false())
    created_at = Column(DateTime, default=datetime.utcnow)
    accepted_at = Column(DateTime, nullable=True)
