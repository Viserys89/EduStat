"""Pembuat laporan PDF (FR-023, FR-024).

Isi laporan: informasi dataset, metode, statistik deskriptif, histogram, korelasi, regresi
(beserta scatter plot + garis regresi), interpretasi, serta catatan keterbatasan.
PDF dibuat sepenuhnya di memori (tidak ada file yang disimpan -> sesuai NFR-014).
"""
import io
from datetime import datetime, timedelta, timezone
from pathlib import Path
from xml.sax.saxutils import escape

import matplotlib
from matplotlib.figure import Figure
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image, KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

from .statistics.labels import LABELS, PREDICTORS, RESPONSE, fmt, p_text

# --- Font: DejaVu Sans ikut terpasang bersama matplotlib, jadi tidak perlu unduh font lain.
# Dibutuhkan agar simbol seperti R², ρ, α, ≥ tampil benar di PDF.
_FONT_DIR = Path(matplotlib.get_data_path()) / "fonts" / "ttf"
for _name, _file in (
    ("DejaVu", "DejaVuSans.ttf"),
    ("DejaVu-Bold", "DejaVuSans-Bold.ttf"),
    ("DejaVu-Italic", "DejaVuSans-Oblique.ttf"),
    ("DejaVu-BoldItalic", "DejaVuSans-BoldOblique.ttf"),
):
    pdfmetrics.registerFont(TTFont(_name, str(_FONT_DIR / _file)))
pdfmetrics.registerFontFamily(
    "DejaVu", normal="DejaVu", bold="DejaVu-Bold", italic="DejaVu-Italic", boldItalic="DejaVu-BoldItalic",
)

NAVY = colors.HexColor("#14213D")
BLUE = colors.HexColor("#2563EB")
GRID = colors.HexColor("#CBD5E1")
ZEBRA = colors.HexColor("#F1F5F9")
HEADER_BG = colors.HexColor("#E2E8F0")

STYLES = {
    "title": ParagraphStyle("title", fontName="DejaVu-Bold", fontSize=20, leading=25, textColor=NAVY, alignment=TA_CENTER),
    "subtitle": ParagraphStyle("subtitle", fontName="DejaVu", fontSize=10, leading=14, textColor=colors.HexColor("#475569"), alignment=TA_CENTER),
    "h1": ParagraphStyle("h1", fontName="DejaVu-Bold", fontSize=13, leading=17, textColor=NAVY, spaceBefore=14, spaceAfter=6),
    "h2": ParagraphStyle("h2", fontName="DejaVu-Bold", fontSize=10.5, leading=14, textColor=BLUE, spaceBefore=8, spaceAfter=4),
    "body": ParagraphStyle("body", fontName="DejaVu", fontSize=9, leading=13.5, textColor=colors.HexColor("#1E293B")),
    "small": ParagraphStyle("small", fontName="DejaVu-Italic", fontSize=8, leading=11, textColor=colors.HexColor("#64748B")),
    "cell": ParagraphStyle("cell", fontName="DejaVu", fontSize=8.5, leading=11),
    "cell_b": ParagraphStyle("cell_b", fontName="DejaVu-Bold", fontSize=8.5, leading=11),
}

MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
          "Agustus", "September", "Oktober", "November", "Desember"]
WIB = timezone(timedelta(hours=7))
PREVIEW_ROWS = 10
PAGE_WIDTH = A4[0] - 4 * cm  # lebar area konten


# ----------------------------------------------------------------------------- helper teks
def P(text, style="body") -> Paragraph:
    """Paragraph dengan teks yang di-escape (pesan backend memuat karakter '<' seperti 'p < 0,0001')."""
    return Paragraph(escape(str(text)), STYLES[style])


def _date_id(iso: str) -> str:
    try:
        d = datetime.fromisoformat(iso).astimezone(WIB)
    except ValueError:
        return iso
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}, {d:%H.%M} WIB"


def _table(data, col_widths, header=True, align_right_from=1) -> Table:
    table = Table(data, colWidths=col_widths, repeatRows=1 if header else 0)
    style = [
        ("FONT", (0, 0), (-1, -1), "DejaVu", 8.5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, GRID),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("ALIGN", (align_right_from, 0), (-1, -1), "RIGHT"),
    ]
    if header:
        style += [("BACKGROUND", (0, 0), (-1, 0), HEADER_BG), ("FONT", (0, 0), (-1, 0), "DejaVu-Bold", 8.5)]
    for r in range(2 if header else 1, len(data), 2):
        style.append(("BACKGROUND", (0, r), (-1, r), ZEBRA))
    table.setStyle(TableStyle(style))
    return table


# ----------------------------------------------------------------------------- grafik (matplotlib)
def _png(fig: Figure, width_cm: float) -> Image:
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=200, bbox_inches="tight")
    buf.seek(0)
    w, h = fig.get_size_inches()
    width = width_cm * cm
    return Image(buf, width=width, height=width * h / w)


def _style_axes(ax):
    ax.grid(True, color="#E2E8F0", linewidth=0.6)
    ax.set_axisbelow(True)
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    ax.tick_params(labelsize=7)


def _histograms(histograms) -> Image:
    keys = list(histograms)
    fig = Figure(figsize=(9, 2.6))
    for i, key in enumerate(keys, start=1):
        ax = fig.add_subplot(1, len(keys), i)
        bins = histograms[key]
        ax.bar([b["start"] for b in bins], [b["count"] for b in bins],
               width=[b["end"] - b["start"] for b in bins], align="edge",
               color="#2563EB", edgecolor="white", linewidth=0.6)
        ax.set_title(LABELS[key], fontsize=9)
        ax.set_ylabel("Frekuensi", fontsize=7)
        ax.yaxis.get_major_locator().set_params(integer=True)
        _style_axes(ax)
    fig.tight_layout()
    return _png(fig, 17)


def _scatter(rows, x_key, y_key, line=None, x_label=None, y_label=None) -> Image:
    fig = Figure(figsize=(6.4, 3.6))
    ax = fig.add_subplot(1, 1, 1)
    ax.scatter([r[x_key] for r in rows], [r[y_key] for r in rows], s=22, color="#2563EB", alpha=0.7, zorder=3)
    if line:
        ax.plot([p["x"] for p in line], [p["y"] for p in line], color="#DC2626", linewidth=1.8, zorder=4,
                label="Garis regresi")
        ax.legend(fontsize=7, frameon=False)
    ax.set_xlabel(x_label or LABELS[x_key], fontsize=8)
    ax.set_ylabel(y_label or LABELS[y_key], fontsize=8)
    _style_axes(ax)
    fig.tight_layout()
    return _png(fig, 12.5)


# ----------------------------------------------------------------------------- bagian laporan
def _section_dataset(result, rows):
    out = [P("1. Informasi Dataset", "h1")]
    out.append(P(
        f"Dataset terdiri atas {result['n']} observasi dengan 4 variabel: id (identitas anonim), "
        "study_hours (durasi belajar per hari dalam jam), attendance (persentase kehadiran), "
        "dan exam_score (nilai ujian)."
    ))
    out.append(Spacer(1, 6))
    data = [["ID", "Jam Belajar", "Kehadiran (%)", "Nilai Ujian"]]
    for r in rows[:PREVIEW_ROWS]:
        data.append([r["id"], fmt(r["study_hours"], 1), fmt(r["attendance"], 1), fmt(r["exam_score"], 1)])
    out.append(_table(data, [PAGE_WIDTH * 0.31] + [PAGE_WIDTH * 0.23] * 3))
    out.append(Spacer(1, 3))
    out.append(P(f"Menampilkan {min(len(rows), PREVIEW_ROWS)} dari {len(rows)} observasi.", "small"))
    return out


def _section_methods():
    items = [
        "<b>Statistik deskriptif</b>: rata-rata, median, varians dan simpangan baku (definisi sampel, n − 1), "
        "nilai minimum dan maksimum. Histogram memakai aturan Sturges.",
        "<b>Korelasi Pearson</b>: mengukur kekuatan dan arah hubungan linear dua variabel numerik.",
        "<b>Korelasi Spearman</b>: mengukur hubungan monotonik berdasarkan peringkat data.",
        "<b>Regresi linear sederhana</b>: satu prediktor (jam belajar atau kehadiran) dan satu respons "
        "(nilai ujian), diuji dengan uji F. Asumsi diperiksa dengan Shapiro-Wilk (normalitas residual), "
        "Breusch-Pagan (homoskedastisitas), dan Cook's distance (titik berpengaruh).",
        "Taraf signifikansi yang digunakan adalah α = 0,05. Kategori kekuatan korelasi mengacu pada Sugiyono.",
    ]
    return [P("2. Metode Analisis", "h1")] + [
        Paragraph(f"• {t}", ParagraphStyle("b", parent=STYLES["body"], leftIndent=10, firstLineIndent=-8, spaceAfter=3))
        for t in items
    ]


def _section_descriptive(result):
    out = [P("3. Statistik Deskriptif", "h1")]
    stats = result["descriptive"]
    header = ["Metrik"] + [s["label"] for s in stats]
    rows = [
        ("Rata-rata (Mean)", "mean"), ("Median", "median"), ("Varians", "variance"),
        ("Standar Deviasi", "std_dev"), ("Minimum", "min"), ("Maksimum", "max"),
    ]
    data = [header] + [[label] + [fmt(s[key]) for s in stats] for label, key in rows]
    out.append(_table(data, [PAGE_WIDTH * 0.31] + [PAGE_WIDTH * 0.23] * 3))
    out.append(Spacer(1, 8))
    out.append(KeepTogether([P("Distribusi data", "h2"), _histograms(result["histograms"])]))
    return out


def _section_correlation(result):
    out = [P("4. Analisis Korelasi", "h1")]
    data = [["Pasangan variabel", "Metode", "Koefisien", "p-value", "Kekuatan / arah"]]
    for pair in result["correlation"]:
        for method, name in (("pearson", "Pearson (r)"), ("spearman", "Spearman (ρ)")):
            res = pair[method]
            if res["available"]:
                desc = f"{res['strength']}, {res['direction'] or 'tanpa arah'}"
                if not res["significant"]:
                    desc += " (tidak signifikan)"
                row = [f"{pair['x_label']} vs {pair['y_label']}", name, fmt(res["coefficient"], 3),
                       p_text(res["p_value"]).replace("p ", "", 1), desc]
            else:
                row = [f"{pair['x_label']} vs {pair['y_label']}", name, "—", "—", res["reason"] or "Tidak tersedia"]
            data.append([Paragraph(escape(str(c)), STYLES["cell"]) for c in row])
    w = PAGE_WIDTH
    out.append(_table(data, [w * 0.27, w * 0.16, w * 0.13, w * 0.15, w * 0.29], align_right_from=99))
    out.append(Spacer(1, 6))
    out.append(P("Interpretasi (korelasi Pearson)", "h2"))
    for pair in result["correlation"]:
        if pair["pearson"]["available"]:
            out.append(P(f"• {pair['pearson']['interpretation']}"))
            out.append(Spacer(1, 2))
    return out


def _model_table(m):
    ci = f"{fmt(m['slope_ci_low'], 3)} s.d. {fmt(m['slope_ci_high'], 3)}"
    pairs = [
        ("Persamaan regresi", m["equation"]),
        ("Intersep (a)", fmt(m["intercept"], 3)),
        ("Kemiringan (b)", fmt(m["slope"], 3)),
        ("Galat baku b", fmt(m["slope_std_error"], 4)),
        ("Interval kepercayaan 95% b", ci),
        ("R²", fmt(m["r_squared"], 4)),
        ("R² terkoreksi", fmt(m["adj_r_squared"], 4)),
        ("Statistik F", fmt(m["f_statistic"], 2)),
        ("p-value (uji F)", p_text(m["p_value"]).replace("p ", "", 1)),
        ("Galat baku residual", fmt(m["residual_std_error"], 3)),
        ("Jumlah observasi (n)", m["n"]),
    ]
    return _table([["Parameter", "Nilai"]] + [[a, str(b)] for a, b in pairs], [PAGE_WIDTH * 0.5, PAGE_WIDTH * 0.5])


def _assumption_rows(d):
    def p_row(label, p):
        if p is None:
            return [label, "Tidak dijalankan"]
        return [label, f"{p_text(p)} — {'terpenuhi' if p >= 0.05 else 'terindikasi dilanggar'}"]

    def n_row(label, n, ok):
        return [label, "Tidak dijalankan"] if n is None else [label, ok if n == 0 else f"{n} kasus"]

    return [
        p_row("Normalitas residual (Shapiro-Wilk)", d["residual_normality_p"]),
        p_row("Homoskedastisitas (Breusch-Pagan)", d["heteroscedasticity_p"]),
        n_row("Titik berpengaruh (Cook's distance)", d["influential_points"], "Tidak ada"),
        n_row("Prediksi di luar rentang 0–100", d["out_of_range_fitted"], "Tidak ada"),
    ]


def _section_regression(result, rows):
    out = [P("5. Analisis Regresi Linear Sederhana", "h1")]
    for i, predictor in enumerate(PREDICTORS):
        m = result["regression"][predictor]
        block = [P(f"5.{i + 1} {m['predictor_label']} terhadap {m['response_label']}", "h2")]
        if not m["available"]:
            block.append(P(m["reason"] or "Regresi tidak dapat dihitung."))
            out += block
            continue
        block.append(_scatter(rows, predictor, RESPONSE, line=m["line"],
                              x_label=m["predictor_label"], y_label=m["response_label"]))
        out.append(KeepTogether(block))
        out.append(Spacer(1, 6))
        out.append(KeepTogether([_model_table(m)]))
        out.append(Spacer(1, 6))
        out.append(P("Interpretasi", "h2"))
        out.append(P(m["interpretation"]))
        out.append(Spacer(1, 4))
        out.append(P("Pemeriksaan asumsi", "h2"))
        out.append(_table([["Pemeriksaan", "Hasil"]] + _assumption_rows(m["diagnostics"]),
                          [PAGE_WIDTH * 0.5, PAGE_WIDTH * 0.5], align_right_from=99))
    return out


def _section_notes(result):
    out = [P("6. Insight dan Keterbatasan", "h1")]
    if result["insights"]:
        out.append(P("Insight", "h2"))
        out += [P(f"• {t}") for t in result["insights"]]
    if result["warnings"]:
        out.append(P("Catatan dan peringatan", "h2"))
        for w in result["warnings"]:
            mark = "Peringatan" if w["level"] == "warning" else "Info"
            out.append(P(f"• [{mark}] {w['message']}"))
            out.append(Spacer(1, 2))
    out.append(Spacer(1, 8))
    out.append(P(result["disclaimer"], "small"))
    return out


def _footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("DejaVu", 7.5)
    canvas.setFillColor(colors.HexColor("#64748B"))
    canvas.drawString(2 * cm, 1.2 * cm, "EduStat — Laporan Analisis Kebiasaan Belajar dan Hasil Akademik")
    canvas.drawRightString(A4[0] - 2 * cm, 1.2 * cm, f"Halaman {doc.page}")
    canvas.restoreState()


# ----------------------------------------------------------------------------- API publik
def build_report_pdf(result: dict, rows: list[dict]) -> bytes:
    """result = keluaran analyze_dataset(); rows = baris dataset valid [{id, study_hours, ...}]."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=2 * cm, bottomMargin=2 * cm,
        title="Laporan Analisis EduStat", author="EduStat",
    )
    story = [
        Spacer(1, 4),
        P("Laporan Analisis EduStat", "title"),
        Spacer(1, 4),
        P("Kebiasaan Belajar dan Hasil Akademik", "subtitle"),
        P(f"Dibuat pada {_date_id(result['generated_at'])}", "subtitle"),
        Spacer(1, 6),
        *_section_dataset(result, rows),
        *_section_methods(),
        *_section_descriptive(result),
        *_section_correlation(result),
        *_section_regression(result, rows),
        *_section_notes(result),
    ]
    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return buf.getvalue()
