"""Extract the teacher deck's original text, tables and embedded formulas."""

import hashlib
import io
import json
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parent
PPTX = ROOT.parent / "老师提供ppt" / "工程估价A-习题.pptx"
MATERIALS = ROOT / "dist" / "materials"
ART = MATERIALS / "teacher-exercises"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"

WMF_COMMAND = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$drawing = [System.Drawing.Imaging.Metafile]::new($env:STUDY_TEACHER_WMF)
$fit = [Math]::Min(1180.0 / $drawing.Width, 260.0 / $drawing.Height)
$bitmap = [System.Drawing.Bitmap]::new(1200, 280)
$canvas = [System.Drawing.Graphics]::FromImage($bitmap)
try {
    $canvas.Clear([System.Drawing.Color]::White)
    $canvas.DrawImage($drawing, 10, 10, [int]($fit * $drawing.Width), [int]($fit * $drawing.Height))
    $bitmap.Save($env:STUDY_TEACHER_PNG, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
    $canvas.Dispose()
    $bitmap.Dispose()
    $drawing.Dispose()
}
"""


def render_wmf(raw, output):
    with TemporaryDirectory() as folder:
        source = Path(folder) / "formula.wmf"
        rendered = Path(folder) / "formula.png"
        source.write_bytes(raw)
        subprocess.run(["powershell.exe", "-NoProfile", "-Command", WMF_COMMAND], check=True,
                       env={**os.environ, "STUDY_TEACHER_WMF": str(source), "STUDY_TEACHER_PNG": str(rendered)})
        with Image.open(rendered) as image:
            image = image.convert("RGB")
            bounds = ImageChops.difference(image, Image.new("RGB", image.size, "white")).getbbox()
            if bounds is None:
                raise ValueError("The original formula could not be drawn.")
            left, top, right, bottom = bounds
            image.crop((max(0, left - 8), max(0, top - 8),
                        min(image.width, right + 8), min(image.height, bottom + 8))).save(output)


def paragraphs(shape):
    result = []
    for element in shape.iter(A + "p"):
        runs = []
        for run in element:
            if run.tag == A + "br":
                runs.append({"text": "\n"})
            for text in run.findall(A + "t"):
                style = run.find(A + "rPr")
                shift = int(style.get("baseline", 0)) if style is not None else 0
                entry = {"text": text.text or ""}
                if shift:
                    entry["position"] = "sup" if shift > 0 else "sub"
                runs.append(entry)
        if any(run["text"].strip() for run in runs):
            result.append(runs)
    return [{"type": "text", "runs": runs} for runs in result]


def original_table(frame):
    table = next(frame.iter(A + "tbl"))
    columns = len(table.find(A + "tblGrid"))
    rows = []
    for row in table.findall(A + "tr"):
        cells = []
        for cell in row.findall(A + "tc")[:columns]:
            if cell.get("hMerge") == "1" or cell.get("vMerge") == "1":
                continue
            cells.append({
                "paragraphs": paragraphs(cell),
                "colspan": int(cell.get("gridSpan", 1)),
                "rowspan": int(cell.get("rowSpan", 1)),
            })
        rows.append(cells)
    return {"type": "table", "columns": columns, "rows": rows}


def extract_deck(zip_file):
    def document(path):
        return ET.fromstring(zip_file.read("ppt/" + path))

    def shapes(number):
        return [shape for shape in document(f"slides/slide{number}.xml").find(".//" + P + "spTree")
                if shape.tag in (P + "sp", P + "pic", P + "graphicFrame")]

    def drawing(number):
        root = document(f"diagrams/drawing{number}.xml")
        tree = next(element for element in root.iter() if element.tag.endswith("}spTree"))
        return [blocks for element in tree if (blocks := paragraphs(element))]

    def embedded(index):
        extension = "png" if index == 3 else "wmf"
        raw = zip_file.read(f"ppt/media/image{index}.{extension}")
        filename = f"image{index}.png"
        if extension == "wmf":
            render_wmf(raw, ART / filename)
        else:
            (ART / filename).write_bytes(raw)
        return {"type": "image", "url": f"materials/teacher-exercises/{filename}"}

    slides = {number: shapes(number) for number in range(1, 12)}
    expected = [3, 2, 2, 3, 3, 2, 2, 3, 2, 2, 3]
    if [len(parts) for parts in slides.values()] != expected:
        raise ValueError("The presentation layout differs from the audited 11-slide source.")
    items = {}

    def put(key, pages, question, solution, kind="answer"):
        items[key] = {"pages": pages, "question": question, "solution": solution, "solutionKind": kind}

    put("capacity", [1], paragraphs(slides[1][0]), [embedded(1), *paragraphs(slides[1][2])])
    for key, number, title in [("indicator", 2, 2), ("analog", 3, 4)]:
        doc, example_label, answer, answer_label = drawing(title - 1)
        put(key, [number], [*drawing(title)[0], *example_label, *doc], [*answer_label, *answer])
    doc, example_label, answer_label = drawing(6)
    put("equipment-factor", [4], [*drawing(5)[0], *example_label, *doc], [*answer_label, embedded(2)])

    put("weighted-material", [5], [*paragraphs(slides[5][0]), original_table(slides[5][1])], paragraphs(slides[5][2]))
    put("price-reserve", [6], paragraphs(slides[6][0]), paragraphs(slides[6][1]))
    put("office-cost", [7], paragraphs(slides[7][0]), paragraphs(slides[7][1]))
    put("school-budget", [8, 9], [
        *paragraphs(slides[8][0]), *paragraphs(slides[8][1]), original_table(slides[8][2]),
    ], [*paragraphs(slides[9][0]), original_table(slides[9][1])])
    put("loan-interest", [10], paragraphs(slides[10][0]), [embedded(3)], kind="formula")
    put("monthly-payment", [11], [
        *paragraphs(slides[11][0]), *paragraphs(slides[11][2]), original_table(slides[11][1]),
    ], [], kind="none")
    return items


if __name__ == "__main__":
    ART.mkdir(parents=True, exist_ok=True)
    original = PPTX.read_bytes()
    with ZipFile(io.BytesIO(original)) as deck:
        items = extract_deck(deck)
    (MATERIALS / PPTX.name).write_bytes(original)
    result = {"deck": PPTX.name, "sha256": hashlib.sha256(original).hexdigest(), "items": items}
    (MATERIALS / "teacher-exercises.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
