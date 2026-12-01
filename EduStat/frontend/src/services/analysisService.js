import api from "./api";

/**
 * POST /api/analysis  body { rows: [{ id, study_hours, attendance, exam_score }] }
 * Respons: { generated_at, n, descriptive, histograms, correlation, regression,
 *            insights, warnings, disclaimer }
 * API stateless: dataset yang sudah tervalidasi dikirim ulang pada setiap analisis.
 */
export async function runAnalysis(rows) {
  const { data } = await api.post("/api/analysis", { rows });
  return data;
}
/**
 * POST /api/analysis/report -> unduh laporan PDF.
 * responseType "blob" dipakai karena responsnya berkas biner, bukan JSON.
 */
export async function downloadReport(rows) {
  const { data } = await api.post("/api/analysis/report", { rows }, { responseType: "blob" });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `laporan-edustat-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}