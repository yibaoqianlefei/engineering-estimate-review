import time
from datetime import datetime, time as clock_time, timedelta, timezone


EXAM_TIMEZONE = timezone(timedelta(hours=8))
MIN_RECALL_GAP = 12 * 60 * 60


def next_recall(first_correct):
    first_date = datetime.fromtimestamp(first_correct, EXAM_TIMEZONE).date()
    next_day = datetime.combine(first_date + timedelta(days=1), clock_time.min, EXAM_TIMEZONE)
    return max(first_correct + MIN_RECALL_GAP, int(next_day.timestamp()))


def record_recall(records, key, correct, now=None):
    now = int(time.time()) if now is None else now
    previous = records.get(key)
    if not correct:
        records[key] = {"level": 0, "due": 0}
    elif not previous or previous["level"] == 0:
        records[key] = {"level": 1, "due": next_recall(now)}
    elif previous["level"] == 1 and now >= previous["due"]:
        records[key] = {"level": 2, "due": 0}
    return records[key]


def validated_recall_records(data, challenges):
    if not isinstance(data, dict):
        raise ValueError("备份中的掌握进度有误。")
    records = {}
    for key, item in data.items():
        if (key not in challenges or not isinstance(item, dict)
                or type(item.get("level")) is not int or item["level"] not in (0, 1, 2)
                or type(item.get("due")) is not int or not 0 <= item["due"] <= 4_294_967_295
                or (item["level"] == 1) != (item["due"] > 0)):
            raise ValueError("备份中的掌握进度有误。")
        records[key] = {"level": item["level"], "due": item["due"]}
    return records
