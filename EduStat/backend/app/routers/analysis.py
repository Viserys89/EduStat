import numpy as np
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.config import REQUIRED_COLUMNS
from app.schemas.analysis import AnalysisRequest, AnalysisResponse
from app.services.report import build_report_pdf
from app.services.statistics import analyze_dataset
from app.services.validation import validate_rows

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


def _prepare(payload: AnalysisRequest):
    """Validasi ulang dataset lalu ubah menjadi array numerik."""
    check = validate_rows([row.model_dump() for row in payload.rows])
    if not check.valid:
        raise HTTPException(
            status_code=422,
            detail="Dataset tidak valid. Validasi ulang dataset Anda sebelum menjalankan analisis.",
        )
    columns = {
        key: np.array([getattr(row, key) for row in check.rows], dtype=float)
        for key in REQUIRED_COLUMNS
        if key != "id"
    }
    return check, columns


@router.post("", response_model=AnalysisResponse)
def run_analysis(payload: AnalysisRequest):
    _, columns = _prepare(payload)
    return analyze_dataset(columns)


@router.post("/report")
def download_report(payload: AnalysisRequest):
    check, columns = _prepare(payload)
    result = analyze_dataset(columns)
    try:
        pdf = build_report_pdf(result, [row.model_dump() for row in check.rows])
    except Exception:
        raise HTTPException(status_code=500, detail="Laporan PDF gagal dibuat. Silakan coba lagi.")
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="laporan-edustat.pdf"'},
    )