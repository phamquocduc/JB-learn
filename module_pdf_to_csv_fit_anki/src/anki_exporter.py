from __future__ import annotations

from abc import ABC, abstractmethod
import csv
import os
from typing import Any, Dict, Iterable, List

from .text_cleaner import TextCleaner


class BaseDeckFormatStrategy(ABC):
    """Strategy interface formatting records into Basic Anki, Detailed Anki, and Table CSV rows."""

    tag_prefix: str = "JLPT_N3"

    @staticmethod
    def build_tags(prefix: str, lesson: str) -> str:
        lesson_tag = lesson.strip().replace(" ", "_").replace("-", "_")
        return f"JLPT_N3 {prefix} {lesson_tag}".strip()

    @abstractmethod
    def format_basic_row(self, record: Dict[str, Any]) -> List[Any] | None:
        ...

    @abstractmethod
    def detailed_headers(self) -> List[str]:
        ...

    @abstractmethod
    def format_detailed_row(self, record: Dict[str, Any]) -> List[Any]:
        ...

    @abstractmethod
    def table_headers(self) -> List[str]:
        ...

    @abstractmethod
    def format_table_row(self, idx: int, record: Dict[str, Any]) -> List[Any]:
        ...


class GrammarDeckFormatStrategy(BaseDeckFormatStrategy):
    def format_basic_row(self, r: Dict[str, Any]) -> List[Any] | None:
        grammar_clean = TextCleaner.clean_grammar(r.get("grammar", ""))
        if not grammar_clean:
            return None
        tag_str = self.build_tags("Shinkanzen_N3", r.get("lesson", ""))
        front_html = (
            f'<div style="font-size: 1.2em; font-weight: bold; text-align: center; color: #1a202c; padding: 6px;">'
            f'{grammar_clean}'
            f'</div>'
            f'<div style="text-align: center; color: #718096; font-size: 0.8em;">'
            f'[{r.get("lesson", "")}]'
            f'</div>'
        )
        return [front_html, TextCleaner.format_html_back(r), tag_str]

    def detailed_headers(self) -> List[str]:
        return ["Lesson", "Grammar", "Meaning", "Conjugation", "Usage_Notes", "Examples", "Tags"]

    def format_detailed_row(self, r: Dict[str, Any]) -> List[Any]:
        return [
            r.get("lesson", ""),
            TextCleaner.clean_grammar(r.get("grammar", "")),
            TextCleaner.clean_meaning(r.get("meaning", "")),
            TextCleaner.clean_general(r.get("conjugation", "")).replace("\n", "<br>"),
            TextCleaner.clean_usage(r).replace("\n", "<br>"),
            TextCleaner.get_enriched_examples(r).replace("\n", "<br>"),
            self.build_tags("Shinkanzen_N3", r.get("lesson", "")),
        ]

    def table_headers(self) -> List[str]:
        return ["STT", "Bài", "Cấu Trúc Ngữ Pháp", "Ý Nghĩa", "Cách Chia / Nối Thể", "Phạm Vi Sử Dụng & Chú Ý", "Ví Dụ Minh Họa", "Nguồn"]

    def format_table_row(self, idx: int, r: Dict[str, Any]) -> List[Any]:
        return [
            idx,
            r.get("lesson", ""),
            TextCleaner.clean_grammar(r.get("grammar", "")),
            TextCleaner.clean_meaning(r.get("meaning", "")),
            TextCleaner.clean_general(r.get("conjugation", "")),
            TextCleaner.clean_usage(r),
            TextCleaner.get_enriched_examples(r),
            f"{r.get('source_file', '')} (Trang {r.get('page', '')})",
        ]


class KanjiDeckFormatStrategy(BaseDeckFormatStrategy):
    def format_basic_row(self, r: Dict[str, Any]) -> List[Any] | None:
        kanji = r.get("kanji", "").strip()
        if not kanji:
            return None
        reading = r.get("reading", "").strip()
        han_viet = r.get("han_viet", "").strip()
        meaning = r.get("meaning", "").strip()
        lesson = r.get("lesson", "").strip()
        tag_str = self.build_tags("Kanji_N3", lesson)
        front_html = (
            f'<div style="font-size: 2em; font-weight: bold; text-align: center; color: #1a202c; padding: 12px;">'
            f'{kanji}'
            f'</div>'
        )
        back_html = (
            f'<div style="text-align: left; line-height: 1.6; font-size: 15px;">'
            f'<div style="font-size: 1.5em; font-weight: bold; color: #0f172a; margin-bottom: 6px;">'
            f'<ruby>{kanji}<rt>{reading}</rt></ruby> <span style="font-size: 0.65em; color: #64748b;">[{lesson}]</span>'
            f'</div>'
            f'<p style="margin: 4px 0;"><b style="color: #0369a1;">Cách đọc (Từ vựng):</b> {reading}</p>'
            f'<p style="margin: 4px 0;"><b style="color: #0f766e;">Âm Hán Việt:</b> {han_viet}</p>'
            f'<p style="margin: 4px 0;"><b style="color: #b91c1c;">Ý nghĩa:</b> {meaning}</p>'
            f'</div>'
        )
        return [front_html, back_html, tag_str]

    def detailed_headers(self) -> List[str]:
        return ["Lesson", "Kanji", "Reading", "Han_Viet", "Meaning", "Tags"]

    def format_detailed_row(self, r: Dict[str, Any]) -> List[Any]:
        lesson = r.get("lesson", "").strip()
        return [
            lesson,
            r.get("kanji", "").strip(),
            r.get("reading", "").strip(),
            r.get("han_viet", "").strip(),
            r.get("meaning", "").strip(),
            self.build_tags("Kanji_N3", lesson),
        ]

    def table_headers(self) -> List[str]:
        return ["STT", "Bài", "Hán Tự", "Từ Vựng", "Hán Việt", "Ý Nghĩa", "Cách Đọc / Âm Hán Việt", "Ghi Chú", "Nguồn"]

    def format_table_row(self, idx: int, r: Dict[str, Any]) -> List[Any]:
        reading = r.get("reading", "").strip()
        han_viet = r.get("han_viet", "").strip()
        conj = f"{reading} • {han_viet}" if reading and han_viet else (reading or han_viet)
        notes = f"Âm Hán Việt: {han_viet} — Từ vựng / Cách đọc: {reading}"
        return [
            idx,
            r.get("lesson", "").strip(),
            r.get("kanji", "").strip(),
            reading,
            han_viet,
            r.get("meaning", "").strip(),
            conj,
            notes,
            r.get("source", "").strip(),
        ]


class VocabDeckFormatStrategy(BaseDeckFormatStrategy):
    def format_basic_row(self, r: Dict[str, Any]) -> List[Any] | None:
        word = r.get("word", "").strip()
        if not word:
            return None
        reading = r.get("reading", "").strip()
        meaning = r.get("meaning", "").strip()
        note = r.get("note", "").strip()
        lesson = r.get("lesson", "").strip()
        tag_str = self.build_tags("Vocab_N3", lesson)
        ruby_front = f"<ruby>{word}<rt>{reading}</rt></ruby>" if reading else word
        front_html = (
            f'<div style="font-size: 1.8em; font-weight: bold; text-align: center; color: #1a202c; padding: 12px;">'
            f'{ruby_front}'
            f'</div>'
        )
        back_html = (
            f'<div style="text-align: left; line-height: 1.6; font-size: 15px;">'
            f'<div style="font-size: 1.5em; font-weight: bold; color: #0f172a; margin-bottom: 6px;">'
            f'{ruby_front} <span style="font-size: 0.65em; color: #64748b;">[{lesson}]</span>'
            f'</div>'
            f'<p style="margin: 4px 0;"><b style="color: #b91c1c;">Ý nghĩa:</b> {meaning}</p>'
            f'<p style="margin: 4px 0; color: #475569;">{note}</p>'
            f'</div>'
        )
        return [front_html, back_html, tag_str]

    def detailed_headers(self) -> List[str]:
        return ["Lesson", "Vocabulary", "Reading", "Meaning", "Note", "Tags"]

    def format_detailed_row(self, r: Dict[str, Any]) -> List[Any]:
        lesson = r.get("lesson", "").strip()
        return [
            lesson,
            r.get("word", "").strip(),
            r.get("reading", "").strip(),
            r.get("meaning", "").strip(),
            r.get("note", "").strip(),
            self.build_tags("Vocab_N3", lesson),
        ]

    def table_headers(self) -> List[str]:
        return ["STT", "Bài", "Từ Vựng", "Cách Đọc", "Ý Nghĩa", "Cách Chia / Nối Thể", "Ghi Chú", "Nguồn"]

    def format_table_row(self, idx: int, r: Dict[str, Any]) -> List[Any]:
        word = r.get("word", "").strip()
        reading = r.get("reading", "").strip()
        meaning = r.get("meaning", "").strip()
        note = r.get("note", "").strip()
        conj = reading
        if "Từ đồng nghĩa:" in note:
            syn_part = note.split("—")[0].replace("Từ đồng nghĩa:", "").strip()
            conj = f"{reading} • = {syn_part}" if reading else f"= {syn_part}"
        return [
            idx,
            r.get("lesson", "").strip(),
            word,
            reading,
            meaning,
            conj,
            note,
            r.get("source", "").strip(),
        ]


class AnkiExporter:
    """
    Template-Method CSV exporter parameterized by BaseDeckFormatStrategy
    (Grammar, Kanji, Vocabulary).
    """

    _GRAMMAR_STRATEGY = GrammarDeckFormatStrategy()
    _KANJI_STRATEGY = KanjiDeckFormatStrategy()
    _VOCAB_STRATEGY = VocabDeckFormatStrategy()

    def __init__(self, output_dir: str = "output"):
        self.output_dir = output_dir
        os.makedirs(self.output_dir, exist_ok=True)

    def _write_csv(self, filename: str, headers: List[str], rows: Iterable[List[Any]]) -> str:
        filepath = os.path.join(self.output_dir, filename)
        with open(filepath, mode="w", encoding="utf-8-sig", newline="") as f:
            writer = csv.writer(f, quoting=csv.QUOTE_ALL)
            writer.writerow(headers)
            for row in rows:
                if row is not None:
                    writer.writerow(row)
        return filepath

    def _export_basic(self, records: List[Dict[str, Any]], strategy: BaseDeckFormatStrategy, filename: str) -> str:
        return self._write_csv(
            filename,
            ["Front", "Back", "Tags"],
            (strategy.format_basic_row(r) for r in records),
        )

    def _export_detailed(self, records: List[Dict[str, Any]], strategy: BaseDeckFormatStrategy, filename: str) -> str:
        return self._write_csv(
            filename,
            strategy.detailed_headers(),
            (strategy.format_detailed_row(r) for r in records),
        )

    def _export_table(self, records: List[Dict[str, Any]], strategy: BaseDeckFormatStrategy, filename: str) -> str:
        return self._write_csv(
            filename,
            strategy.table_headers(),
            (strategy.format_table_row(idx, r) for idx, r in enumerate(records, start=1)),
        )

    def export_all(self, records: List[Dict[str, Any]]) -> Dict[str, str]:
        return {
            "basic_anki": self.export_basic_cards(records),
            "detailed_anki": self.export_detailed_cards(records),
            "table_csv": self.export_table_csv(records),
        }

    def export_basic_cards(self, records: List[Dict[str, Any]], filename: str = "shinkanzen_n3_anki_basic.csv") -> str:
        return self._export_basic(records, self._GRAMMAR_STRATEGY, filename)

    def export_detailed_cards(self, records: List[Dict[str, Any]], filename: str = "shinkanzen_n3_anki_detailed.csv") -> str:
        return self._export_detailed(records, self._GRAMMAR_STRATEGY, filename)

    def export_table_csv(self, records: List[Dict[str, Any]], filename: str = "shinkanzen_n3_grammar_table.csv") -> str:
        return self._export_table(records, self._GRAMMAR_STRATEGY, filename)

    def export_kanji_all(self, records: List[Dict[str, Any]]) -> Dict[str, str]:
        return {
            "kanji_basic_anki": self.export_kanji_basic_cards(records),
            "kanji_detailed_anki": self.export_kanji_detailed_cards(records),
            "kanji_table_csv": self.export_kanji_table_csv(records),
        }

    def export_kanji_basic_cards(self, records: List[Dict[str, Any]], filename: str = "kanji_n3_anki_basic.csv") -> str:
        return self._export_basic(records, self._KANJI_STRATEGY, filename)

    def export_kanji_detailed_cards(self, records: List[Dict[str, Any]], filename: str = "kanji_n3_anki_detailed.csv") -> str:
        return self._export_detailed(records, self._KANJI_STRATEGY, filename)

    def export_kanji_table_csv(self, records: List[Dict[str, Any]], filename: str = "kanji_n3_table.csv") -> str:
        return self._export_table(records, self._KANJI_STRATEGY, filename)

    def export_vocab_all(self, records: List[Dict[str, Any]]) -> Dict[str, str]:
        return {
            "vocab_basic_anki": self.export_vocab_basic_cards(records),
            "vocab_detailed_anki": self.export_vocab_detailed_cards(records),
            "vocab_table_csv": self.export_vocab_table_csv(records),
        }

    def export_vocab_basic_cards(self, records: List[Dict[str, Any]], filename: str = "vocab_n3_anki_basic.csv") -> str:
        return self._export_basic(records, self._VOCAB_STRATEGY, filename)

    def export_vocab_detailed_cards(self, records: List[Dict[str, Any]], filename: str = "vocab_n3_anki_detailed.csv") -> str:
        return self._export_detailed(records, self._VOCAB_STRATEGY, filename)

    def export_vocab_table_csv(self, records: List[Dict[str, Any]], filename: str = "vocab_n3_table.csv") -> str:
        return self._export_table(records, self._VOCAB_STRATEGY, filename)
