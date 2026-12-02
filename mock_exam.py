import json
import unicodedata
from pathlib import Path


EXAM = json.loads(Path(__file__).with_name("mock-exam.json").read_text(encoding="utf-8-sig"))
TEACHER_ORIGINALS = json.loads(Path(__file__).with_name("dist").joinpath("materials", "teacher-exercises.json")
                               .read_text(encoding="utf-8"))["items"]
QUESTIONS = {question["id"]: (section["id"], question)
             for section in EXAM["sections"] for question in section["questions"]}
OBJECTIVE = {"choice", "fill"}
PROMPT_FIELDS = {"id", "points", "prompt", "options", "extra"}
REVISION = 2


def blank_attempt():
    return {"answers": {}, "scores": {}, "submitted": False, "revision": REVISION}


def current_attempt(attempt):
    if attempt.get("revision") == REVISION:
        return attempt
    retained = {key: value for key, value in attempt["answers"].items() if key in QUESTIONS and QUESTIONS[key][0] != "calculate"}
    current = {**blank_attempt(), "answers": retained}
    if attempt["submitted"] or len(retained) != len(attempt["answers"]):
        current["archive"] = {key: attempt[key] for key in ("answers", "scores", "submitted")}
    return current


def normalize(value):
    text = unicodedata.normalize("NFKC", value).casefold()
    text = "".join(character for character in text if not character.isspace())
    return text.strip('。，、,.;；:：！？!?“”"‘’\'')


def grade_objective(section, question, answer):
    if section == "choice":
        return question["answer"] == answer
    accepted = [question["answer"], *question.get("aliases", [])]
    return normalize(answer) in {normalize(value) for value in accepted}


def public_exam(attempt):
    sections = []
    objective_score = manual_score = 0
    manual_pending = 0
    for section in EXAM["sections"]:
        kind = section["id"]
        questions = []
        for question in section["questions"]:
            key = question["id"]
            original = TEACHER_ORIGINALS.get(question.get("teacherOriginal"))
            visible = {field: value for field, value in question.items() if field in PROMPT_FIELDS}
            if original:
                visible["originalQuestion"] = original["question"]
            if not attempt["submitted"]:
                questions.append(visible)
                continue
            review = {**question, **visible}
            review.pop("aliases", None)
            review.pop("teacherOriginal", None)
            if original:
                review["originalSolution"] = original["solution"]
            if kind in OBJECTIVE:
                review["correct"] = grade_objective(kind, question, attempt["answers"].get(key, ""))
                objective_score += question["points"] if review["correct"] else 0
            else:
                score = attempt["scores"].get(key)
                manual_pending += score is None
                manual_score += score or 0
            questions.append(review)
        sections.append({**section, "questions": questions, "points": sum(item["points"] for item in questions)})
    return {
        "title": EXAM["title"],
        "sections": sections,
        **{key: attempt[key] for key in ("answers", "scores", "submitted")},
        "hasPriorPaper": "archive" in attempt,
        "results": None if not attempt["submitted"] else {
            "objective": objective_score, "manual": manual_score, "pending": manual_pending,
        },
    }


def update_attempt(attempt, data):
    action, key, value = (data.get(field) for field in ("action", "id", "value"))
    if action == "submit":
        if not attempt["submitted"]:
            attempt["submitted"] = True
            attempt["scores"] = {key: 0 for key, (kind, _) in QUESTIONS.items()
                                 if kind not in OBJECTIVE and not attempt["answers"].get(key)}
        return
    if not isinstance(key, str) or key not in QUESTIONS:
        raise ValueError
    kind, question = QUESTIONS[key]
    if action == "save" and isinstance(value, str):
        if attempt["submitted"]:
            return
        answer = value.strip()
        if len(answer) > (120 if kind in OBJECTIVE else 1200):
            raise ValueError
        if kind == "choice" and answer not in {"", "A", "B", "C", "D"}:
            raise ValueError
        if answer:
            attempt["answers"][key] = answer
        else:
            attempt["answers"].pop(key, None)
        return
    if action == "score" and attempt["submitted"] and kind not in OBJECTIVE and attempt["answers"].get(key):
        if value is None:
            attempt["scores"].pop(key, None)
        elif type(value) is int and 0 <= value <= question["points"]:
            attempt["scores"][key] = value
        else:
            raise ValueError
        return
    raise ValueError
