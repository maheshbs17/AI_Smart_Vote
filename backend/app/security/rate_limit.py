from collections import defaultdict, deque
from threading import Lock
from time import monotonic

_lock = Lock()
_events: dict[str, deque[float]] = defaultdict(deque)


def allow_request(key: str, limit: int, window_seconds: int) -> bool:
    now = monotonic()
    with _lock:
        events = _events[key]
        while events and now - events[0] >= window_seconds:
            events.popleft()
        if len(events) >= limit:
            return False
        events.append(now)
        return True
