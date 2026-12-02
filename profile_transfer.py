from datetime import datetime, timezone

from mock_exam import OBJECTIVE, QUESTIONS, REVISION, blank_attempt, current_attempt, update_attempt
from mastery import validated_recall_records


BACKUP_FORMAT = "cost-study"
BACKUP_VERSION = 1
BACKUP_LIMIT = 200 * 1024


def make_backup(name, profile):
    return {
        "format": BACKUP_FORMAT,
        "version": BACKUP_VERSION,
        "name": name,
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "profile": profile,
    }


def require_dict(value):
    if not isinstance(value, dict):
        raise ValueError("备份内容不完整或已损坏。")
    return value


def valid_ids(value, allowed):
    if not isinstance(value, list) or any(not isinstance(key, str) or key not in allowed for key in value):
        raise ValueError("备份含有当前版本无法识别的学习记录。")
    return sorted(set(value))


def read_backup(data, name, note_ids, exercise_ids, challenges):
    data = require_dict(data)
    if data.get("format") != BACKUP_FORMAT or type(data.get("version")) is not int or data["version"] != BACKUP_VERSION:
        raise ValueError("请选择本站导出的第 1 版 JSON 备份。")
    if data.get("name") != name:
        raise ValueError("这份备份属于另一个姓名，请先换成相应的账号。")
    incoming = require_dict(data.get("profile"))
    mastered = valid_ids(incoming.get("mastered"), note_ids)
    done = valid_ids(incoming.get("done"), exercise_ids)
    last = incoming.get("last")
    if last is not None and (not isinstance(last, str) or last not in exercise_ids):
        raise ValueError("备份中的教师习题进度有误。")
    attempts = {}
    for key, raw in require_dict(incoming.get("attempts")).items():
        record = require_dict(raw)
        if key not in challenges or any(type(record.get(field)) is not bool for field in ("first", "last")):
            raise ValueError("备份中的练习判定记录有误。")
        attempts[key] = {field: record[field] for field in ("first", "last")}

    raw_mock = require_dict(incoming.get("mock"))
    mock = verified_mock(raw_mock)
    revision = raw_mock.get("revision")
    if revision is None:
        mock["revision"] = None
        mock = current_attempt(mock)
    elif type(revision) is not int or revision != REVISION:
        raise ValueError("备份中的模拟卷版本暂不支持。")
    elif "archive" in raw_mock:
        old = verified_mock(require_dict(raw_mock["archive"]))
        mock["archive"] = {key: old[key] for key in ("answers", "scores", "submitted")}
    recall = validated_recall_records(incoming.get("mastery", {}), challenges)
    return {"mastered": mastered, "done": done, "last": last, "attempts": attempts, "mastery": recall, "mock": mock}


def verified_mock(raw_mock):
    mock = blank_attempt()
    if type(raw_mock.get("submitted")) is not bool:
        raise ValueError("备份中的模拟卷状态有误。")
    try:
        for key, value in require_dict(raw_mock.get("answers")).items():
            update_attempt(mock, {"action": "save", "id": key, "value": value})
        if raw_mock["submitted"]:
            update_attempt(mock, {"action": "submit"})
        for key, value in require_dict(raw_mock.get("scores")).items():
            if key in QUESTIONS and QUESTIONS[key][0] not in OBJECTIVE and key not in mock["answers"] and type(value) is int and value == 0 and mock["submitted"]:
                continue
            if type(value) is not int:
                raise ValueError
            update_attempt(mock, {"action": "score", "id": key, "value": value})
    except ValueError as error:
        raise ValueError("备份中的模拟卷答案或自评分有误。") from error
    return mock


def merge_backup(local, incoming):
    recall = local.get("mastery", {})
    incoming_recall = {key: value for key, value in incoming.get("mastery", {}).items() if
                       key not in local["attempts"] or local["attempts"][key] == incoming["attempts"].get(key)}
    merged = {**local,
              "mastered": sorted(set(local["mastered"]) | set(incoming["mastered"])),
              "done": sorted(set(local["done"]) | set(incoming["done"])),
              "attempts": {**incoming["attempts"], **local["attempts"]},
              "mastery": {**incoming_recall, **recall},
              "last": local["last"] or incoming["last"]}
    current_paper, other_paper = local["mock"], incoming["mock"]
    result = "unchanged"
    if not current_paper["submitted"] and not current_paper["answers"]:
        if other_paper["submitted"] or other_paper["answers"]:
            merged["mock"] = other_paper
            result = "submitted" if other_paper["submitted"] else "draft"
    elif not current_paper["submitted"] and not other_paper["submitted"]:
        answers = {**other_paper["answers"], **current_paper["answers"]}
        if answers != current_paper["answers"]:
            merged["mock"] = {**current_paper, "answers": answers}
            result = "draft"
    elif current_paper["submitted"] and other_paper["submitted"] and current_paper["answers"] == other_paper["answers"]:
        scores = {**other_paper["scores"], **current_paper["scores"]}
        if scores != current_paper["scores"]:
            merged["mock"] = {**current_paper, "scores": scores}
            result = "review"
    elif other_paper["answers"] or other_paper["submitted"]:
        result = "kept-local"
    archive = current_paper.get("archive") or other_paper.get("archive")
    if archive:
        merged["mock"] = {**merged["mock"], "archive": archive}

    summary = {
        "mastered": len(merged["mastered"]) - len(local["mastered"]),
        "done": len(merged["done"]) - len(local["done"]),
        "attempts": len(merged["attempts"]) - len(local["attempts"]),
        "kept_attempts": sum(key in local["attempts"] and local["attempts"][key] != attempt
                             for key, attempt in incoming["attempts"].items()),
        "mastery": len(merged["mastery"]) - len(recall),
        "mock": result,
    }
    return merged, summary
