"""create partner_shares table

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-12-10 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'partner_shares',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('owner_id', sa.UUID(), nullable=False),
        sa.Column('partner_email', sa.String(), nullable=False),
        sa.Column('partner_id', sa.UUID(), nullable=True),
        sa.Column('invite_token', sa.String(), nullable=False),
        sa.Column('accepted', sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('accepted_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['owner_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['partner_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('invite_token'),
        sa.UniqueConstraint('owner_id', 'partner_email', name='uq_partner_share_owner_email'),
    )
    op.create_index(op.f('ix_partner_shares_owner_id'), 'partner_shares', ['owner_id'], unique=False)
    op.create_index(op.f('ix_partner_shares_partner_id'), 'partner_shares', ['partner_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_partner_shares_partner_id'), table_name='partner_shares')
    op.drop_index(op.f('ix_partner_shares_owner_id'), table_name='partner_shares')
    op.drop_table('partner_shares')
