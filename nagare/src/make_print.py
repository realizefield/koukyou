"""テキストと確認テスト、それぞれの解答のPDFを、単元ごと・部分ごとに分けて nagare/print/ に置く。
   使い方: python3 nagare/src/make_print.py 本冊.pdf 確認テスト問題.pdf 解答別冊.pdf 解答別冊_1単元1ページ.pdf 確認テスト解答.pdf
   解答別冊は1ページに3単元ずつなので、単元ごとの分は「1単元1ページ」の版から取り、
   まとめの分は紙が少なくてすむ、もとの別冊から取る。必要なもの: pypdf"""
import os, re, sys
from pypdf import PdfReader, PdfWriter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "print")
PARTS = [("rinri", "倫理", 1, 9), ("seikei", "政治・経済", 10, 29)]


def unit_pages(reader, pattern):
    """ページの文字から単元番号を読み取り、{単元: [ページ番号]} を返す"""
    pages = {}
    for i, page in enumerate(reader.pages):
        text = re.sub(r"\s+", "", page.extract_text())
        m = re.search(pattern, text)
        if m:
            pages.setdefault(int(m[1]), []).append(i)
    return pages


def titles():
    src = os.path.dirname(os.path.abspath(__file__))
    found = {}
    for name in "abc":
        with open(os.path.join(src, "units", name + ".txt"), encoding="utf-8") as f:
            for line in f:
                if line.startswith("# "):
                    no, title = line[2:].split("|")[:2]
                    found[int(no)] = title
    return found


def save(reader, pages, units, name, title, names):
    writer = PdfWriter()
    for u in units:
        first = len(writer.pages)
        for i in pages[u]:
            writer.add_page(reader.pages[i])
        writer.add_outline_item(f"単元{u} {names[u]}", first)
    writer.add_metadata({"/Title": title, "/Author": "江原予備校"})
    writer.compress_identical_objects()
    writer.write(os.path.join(OUT, name + ".pdf"))


def parts(reader, pages, key, label, names):
    for part, part_label, a, b in PARTS:
        save(reader, pages, range(a, b + 1), f"{key}-{part}", f"公共 {label} {part_label}（単元{a}〜{b}）", names)


def units(reader, pages, key, label, names):
    for u in pages:
        save(reader, pages, [u], f"{key}{u:02}", f"公共 {label} 単元{u} {names[u]}", names)


def read(path, pattern, label):
    reader = PdfReader(path)
    pages = unit_pages(reader, pattern)
    if sorted(pages) != list(range(1, 30)):
        sys.exit(f"{label}: 読み取れない単元があります {sorted(pages)}")
    print(label, {u: len(p) for u, p in pages.items()})
    return reader, pages


def main():
    os.makedirs(OUT, exist_ok=True)
    names = titles()
    text, test, booklet, answers, test_answers = sys.argv[1:6]
    # 本冊は下の「公共 単元n」、確認テストは上の「確認テスト単元n」で見分ける
    for key, label, path, pattern in (
        ("t", "テキスト", text, r"江原予備校公共単元(\d+)"),
        ("k", "確認テスト", test, r"確認テスト単元(\d+)"),
        ("ka", "確認テストの解答", test_answers, r"解答・解説単元(\d+)"),
    ):
        reader, pages = read(path, pattern, label)
        units(reader, pages, key, label, names)
        parts(reader, pages, key, label, names)

    label = "テキストの解答"
    reader = PdfReader(answers)
    pages = {u: [u] for u in range(1, 30)}  # 0ページ目は表紙
    for u, (i,) in pages.items():
        found = re.sub(r"\s+", "", reader.pages[i].extract_text())
        if f"単元{u}{names[u]}".replace(" ", "") not in found:
            sys.exit(f"{label}: 単元{u} のページが合いません")
    units(reader, pages, "ta", label, names)

    reader = PdfReader(booklet)
    where = {}
    for i, page in enumerate(reader.pages):
        if i:
            for m in re.finditer(r"単元(\d+)", page.extract_text()):
                where[int(m[1])] = i
    for part, part_label, a, b in PARTS:
        writer = PdfWriter()
        nums = sorted({where[u] for u in range(a, b + 1)})
        if any(where[u] in nums for u in where if not a <= u <= b):
            sys.exit(f"{label}: {part_label}の境目がページの途中にあります")
        for i in nums:
            writer.add_page(reader.pages[i])
        for u in range(a, b + 1):
            writer.add_outline_item(f"単元{u} {names[u]}", nums.index(where[u]))
        writer.add_metadata({"/Title": f"公共 {label} {part_label}（単元{a}〜{b}）", "/Author": "江原予備校"})
        writer.compress_identical_objects()
        writer.write(os.path.join(OUT, f"ta-{part}.pdf"))


main()
