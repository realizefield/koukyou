"""テキスト本冊と確認テスト（問題）のPDFを、単元ごと・部分ごとに分けて nagare/print/ に置く。
   使い方: python3 nagare/src/make_print.py 公共テキスト_本冊.pdf 公共_確認テスト_問題.pdf
   解答のPDFは生徒に見えるので、ここには入れない。必要なもの: pypdf"""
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


def main():
    os.makedirs(OUT, exist_ok=True)
    names = titles()
    # 本冊は下の「公共 単元n」、確認テストは上の「確認テスト単元n」で見分ける
    for key, label, path, pattern in (
        ("t", "テキスト", sys.argv[1], r"江原予備校公共単元(\d+)"),
        ("k", "確認テスト", sys.argv[2], r"確認テスト単元(\d+)"),
    ):
        reader = PdfReader(path)
        pages = unit_pages(reader, pattern)
        if sorted(pages) != list(range(1, 30)):
            sys.exit(f"{label}: 読み取れない単元があります {sorted(pages)}")
        for u in pages:
            save(reader, pages, [u], f"{key}{u:02}", f"公共 {label} 単元{u} {names[u]}", names)
        for part, part_label, a, b in PARTS:
            save(reader, pages, range(a, b + 1), f"{key}-{part}", f"公共 {label} {part_label}（単元{a}〜{b}）", names)
        print(label, {u: len(p) for u, p in pages.items()})


main()
