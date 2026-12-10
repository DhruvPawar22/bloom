"""unique log per user per date

Revision ID: a1b2c3d4e5f6
Revises: 9c8d491c9ddf
Create Date: 2026-12-10 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '9c8d491c9ddf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

CHILD_TABLES = ("log_flow_entries", "log_moods", "log_sexual_activity", "log_medications")

# Logs that lose to a newer log for the same (user_id, date).
DOOMED = """
    SELECT d.id FROM daily_logs d
    JOIN daily_logs n
      ON n.user_id = d.user_id AND n.date = d.date
     AND (n.created_at > d.created_at
          OR (n.created_at = d.created_at AND n.id > d.id))
"""


def upgrade() -> None:
    """Remove duplicate logs (keep newest), then add the unique constraint."""
    for table in CHILD_TABLES:
        op.execute(f"DELETE FROM {table} WHERE log_id IN ({DOOMED})")
    op.execute(f"DELETE FROM daily_logs WHERE id IN ({DOOMED})")
    op.create_unique_constraint("uq_daily_logs_user_date", "daily_logs", ["user_id", "date"])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint("uq_daily_logs_user_date", "daily_logs", type_="unique")
