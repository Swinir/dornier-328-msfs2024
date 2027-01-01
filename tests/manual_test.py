"""The tables of the manual and the handbook are those that tools/make_manual.py writes today, and what the books take
in is there."""
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import datasheet  # noqa: E402
import make_manual  # noqa: E402

BOOKS = ("manual.tex", "qrh.tex")


class Tables(unittest.TestCase):
    def test_the_committed_tables_are_current(self):
        for name, text in make_manual.files().items():
            with self.subTest(name):
                self.assertEqual((ROOT / "manual" / "generated" / name).read_text(encoding="utf-8"), text,
                                 "run python tools/make_manual.py")

    def test_every_page_and_item_of_the_checklists_is_in_the_handbook(self):
        data = make_manual.check_checklists.load()
        written = make_manual.checklists(data)
        self.assertEqual(written.count(r"\subsection{"), len(data["pages"]))
        self.assertEqual(written.count(r"\hline" + "\n") - len(data["pages"]),
                         sum(len(page["items"]) for page in data["pages"]))

    def test_words_are_safe_for_latex(self):
        self.assertEqual(make_manual.tex("NP 100 % & A_B <"), r"NP 100 \% \& A\_B \textless{}")
        self.assertRaises(ValueError, make_manual.tex, "90\N{DEGREE SIGN}")

    def test_figures(self):
        sheet = datasheet.load()
        self.assertEqual(make_manual.value("weights.max_takeoff", make_manual.MASS, sheet),
                         "30,843~lb (13,990~kg)")
        self.assertEqual(make_manual.value("limits.max_operating_altitude", make_manual.HIGH, sheet),
                         "31,000~ft (9,449~m)")
        self.assertEqual(make_manual.value("limits.mmo", (), sheet), "M 0.59")
        self.assertEqual(make_manual.value("engine.np_max", (), sheet), r"102.5\%")


class Books(unittest.TestCase):
    def test_what_a_book_takes_in_is_there(self):
        for book in BOOKS:
            text = (ROOT / "manual" / book).read_text(encoding="utf-8")
            taken = re.findall(r"\\input\{([^}]+)\}", text)
            self.assertTrue(taken, book)
            for name in taken:
                self.assertTrue((ROOT / "manual" / name).exists(), "%s takes in %s" % (book, name))
            for name in re.findall(r"\\shot\{([^}]+)\}", text):
                self.assertTrue((ROOT / "docs" / "media" / name).exists(), "%s shows %s" % (book, name))
            self.assertTrue(text.isascii(), book)

    def test_every_page_of_a_book_is_safe_for_latex(self):
        """LaTeX is only run on GitHub: what most often breaks it there is caught here."""
        for path in sorted((ROOT / "manual").rglob("*.tex")):
            with self.subTest(str(path.relative_to(ROOT))):
                text = path.read_text(encoding="utf-8")
                self.assertTrue(text.isascii(), "a letter that LaTeX may not know")
                bare = re.sub(r"\\url\{[^}]*\}", "", re.sub(r"(?m)(?<!\\)%.*$", "", text))
                bare = bare.replace("\\\\", "").replace("\\{", "").replace("\\}", "")
                self.assertEqual(bare.count("{"), bare.count("}"), "braces")
                opened = re.findall(r"\\(begin|end)\{([a-z*]+)\}", bare)
                stack = []
                for word, name in opened:
                    if word == "begin":
                        stack.append(name)
                    elif path.name != "common.tex":
                        self.assertEqual(stack.pop() if stack else None, name, "begin and end")
                if path.name != "common.tex":
                    self.assertEqual(stack, [], "left open")
                    self.assertEqual(re.findall(r"[0-9] ?(?<!\\)%", text), [], "a percent sign needs a backslash")


if __name__ == "__main__":
    unittest.main()
