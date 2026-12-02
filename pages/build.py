"""Build the public, browser-only GitHub Pages version into .work/pages-site."""

from pathlib import Path
import shutil


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
OUTPUT = ROOT / ".work" / "pages-site"
SCRIPTS = ("app.js", "buddies.js", "exercises.js", "focus.js", "mastery.js", "mock.js",
           "race.js", "sound.js", "study-data.js", "teacher-original.js", "transfer.js")


def read(path):
    return path.read_text(encoding="utf-8-sig")


def write(path, value):
    (OUTPUT / path).write_text(value, encoding="utf-8", newline="\n")


def build():
    if OUTPUT.resolve() != OUTPUT:
        raise ValueError("Pages build output must resolve inside the project.")
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    OUTPUT.mkdir(parents=True)
    (OUTPUT / "images").mkdir()
    (OUTPUT / "materials").mkdir()
    for image in (*DIST.joinpath("images").glob("*.png"), DIST / "images" / "study-buddies.webp"):
        shutil.copyfile(image, OUTPUT / "images" / image.name)
    for name in ("工程估价A-习题.pptx", "teacher-exercises.json"):
        shutil.copyfile(DIST / "materials" / name, OUTPUT / "materials" / name)
    shutil.copytree(DIST / "materials" / "teacher-exercises", OUTPUT / "materials" / "teacher-exercises")
    shutil.copyfile(ROOT / "mock-exam.json", OUTPUT / "mock-exam.json")
    shutil.copyfile(DIST / "style.css", OUTPUT / "style.css")
    for name in ("pages-api.js", "pages-login.js", "pages-mock.js", "pages-backup.js"):
        shutil.copyfile(ROOT / "pages" / name, OUTPUT / name)
    for name in SCRIPTS:
        script = read(DIST / name).replace("fetch('/api/", "pagesRequest('/api/")
        if name == "race.js":
            script = script.replace("请通过本地备考赛服务打开网站，再输入姓名进入。", "复习站暂时无法加载。请刷新，并确认浏览器允许保存网站数据。")
        if name == "transfer.js":
            script = script.replace("保留本机记录", "保留当前浏览器中的记录")
        write(name, script)
    index = read(DIST / "index.html").replace('<script src="race.js"', '\n  '.join([
        '<script src="pages-mock.js" defer></script>', '<script src="pages-backup.js" defer></script>',
        '<script src="pages-api.js" defer></script>', '<script src="race.js"']))
    index = index.replace('method="post" action="/logout"', 'data-pages-logout')
    index = index.replace('按已登录的姓名保存', '按所选姓名保存在当前浏览器')
    index = index.replace('备份学习记录</a></footer>', '备份学习记录</a> · 公开版，进度保存在当前浏览器</footer>')
    write("index.html", index)
    login = read(DIST / "login.html").replace('href="/style.css"', 'href="style.css"').replace('src="/login.js"', 'src="pages-login.js"')
    login = login.replace('method="post" action="/login"', 'data-pages-login')
    login = login.replace('用你的姓名接着复习。', '选择你的学习档案。题目和答案公开，进度与赛况只保存在当前浏览器。')
    write("login.html", login)
    write(".nojekyll", "")
    print(OUTPUT)


if __name__ == "__main__":
    build()
