from datetime import UTC, datetime


def utcnow_naive() -> datetime:
    """Return UTC wall time without tzinfo for the existing naive DB columns."""
    return datetime.now(UTC).replace(tzinfo=None)
