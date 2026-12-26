#!/usr/bin/env python3
"""Print seconds to wait if a Claude run log shows a usage-limit stop, else print nothing.

Understands "...limit reached|<epoch>" and "resets 5pm" / "resets 5:30pm" / "resets 17:00" (local time).
Unknown limit wording falls back to 30 minutes.
"""
import datetime as dt
import re
import sys

FALLBACK_S = 1800
MARGIN_S = 120


def wait_seconds(text: str, now: dt.datetime) -> int | None:
    if not re.search(r"usage limit|hit your limit|rate.?limit|limit reached|resets", text, re.I):
        return None
    m = re.search(r"limit reached\|(\d{10})", text)
    if m:
        return max(int(m.group(1)) - int(now.timestamp()), 0) + MARGIN_S
    m = re.search(r"resets\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*([ap]m)?", text, re.I)
    if m:
        hour, minute, ampm = int(m.group(1)), int(m.group(2) or 0), (m.group(3) or "").lower()
        if ampm == "pm" and hour != 12:
            hour += 12
        if ampm == "am" and hour == 12:
            hour = 0
        if hour < 24 and minute < 60:
            target = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
            if target <= now:
                target += dt.timedelta(days=1)
            return int((target - now).total_seconds()) + MARGIN_S
    return FALLBACK_S


def _selftest() -> None:
    now = dt.datetime(2026, 12, 15, 14, 0, 0)
    assert wait_seconds("all good, RESULT: DONE FALL-2", now) is None
    assert wait_seconds("Claude AI usage limit reached|%d" % (int(now.timestamp()) + 600), now) == 720
    assert wait_seconds("You've hit your limit · resets 5pm (Europe/Berlin)", now) == 3 * 3600 + MARGIN_S
    assert wait_seconds("5-hour limit reached ∙ resets 1:30am", now) == 11 * 3600 + 1800 + MARGIN_S
    assert wait_seconds("limit reached, resets 13:00", now) == 23 * 3600 + MARGIN_S
    assert wait_seconds("rate limit exceeded", now) == FALLBACK_S


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        _selftest()
        print("ok")
    else:
        result = wait_seconds(open(sys.argv[1], encoding="utf-8", errors="replace").read(), dt.datetime.now())
        if result is not None:
            print(result)
