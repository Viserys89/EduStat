
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CircleCheck,
  FileDown,
  LoaderCircle,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";

import Stepper from "../components/Stepper";
import Tabs from "../components/Results/Tabs";
import DescriptiveTab from "../components/Results/DescriptiveTab";
import CorrelationTab from "../components/Results/CorrelationTab";
import RegressionTab from "../components/Results/RegressionTab";

import { useDataset } from "../context/dataset-context";
import { downloadReport, runAnalysis } from "../services/analysisService";
import { getErrorMessage } from "../services/datasetService";
import { PREDICTORS } from "../config/analysis";
import { fmtDateTime } from "../utils/format";

const panelVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

export default function ResultsPage() {
  const navigate = useNavigate();
  const { validation, analysis, setAnalysis } = useDataset();

  const [tab, setTab] = useState("descriptive");
  const [predictor, setPredictor] = useState(PREDICTORS[0]);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState(null);

  const rows = validation?.valid ? validation.rows : null;

  useEffect(() => {
    if (!rows || analysis) return;

    let cancelled = false;

    runAnalysis(rows)
      .then((data) => {
        if (!cancelled) setAnalysis(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });

    return () => {
      cancelled = true;
    };
  }, [rows, analysis, attempt, setAnalysis]);

  if (!rows) return <Navigate to="/input" replace />;

  const retry = () => {
    setError("");
    setAttempt((a) => a + 1);
  };

  const goToStep = (n) => navigate(n === 1 ? "/input" : "/validate");

  const handleExport = async () => {
    setExporting(true);
    setExportMsg(null);

    try {
      await downloadReport(rows);
      setExportMsg({
        type: "success",
        text: "Laporan PDF berhasil dibuat dan diunduh.",
      });
    } catch (err) {
      setExportMsg({
        type: "error",
        text: getErrorMessage(err),
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1120px] flex-col gap-6 px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Stepper current={3} onStepClick={goToStep} />
      </motion.div>

      <AnimatePresence mode="wait">
        {!analysis && !error && (
          <motion.section
            key="loading"
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, scale: 0.98 }}
            role="status"
            className="glass-card flex flex-col items-center gap-4 px-6 py-24 text-center"
          >
            <LoaderCircle
              size={36}
              className="animate-spin text-sky"
              aria-hidden="true"
            />
            <p className="font-heading text-xl font-semibold text-white">
              Menghitung analisis statistik...
            </p>
            <p className="text-sm text-ink-soft">
              Statistik deskriptif, korelasi, dan regresi sedang diproses.
            </p>
          </motion.section>
        )}

        {error && (
          <motion.section
            key="error"
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, y: -10 }}
            role="alert"
            className="glass-card flex flex-col items-center gap-4 px-6 py-20 text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
            >
              <TriangleAlert
                size={36}
                className="text-error"
                aria-hidden="true"
              />
            </motion.div>

            <p className="font-heading text-xl font-semibold text-white">
              Analisis tidak dapat diselesaikan
            </p>

            <p className="max-w-md text-sm text-ink-soft">{error}</p>

            <div className="mt-2 flex gap-3">
              <button
                type="button"
                className="btn-secondary h-12 gap-2 px-5"
                onClick={() => navigate("/validate")}
              >
                <ArrowLeft size={16} /> Kembali ke Validasi
              </button>

              <motion.button
                type="button"
                className="btn-primary h-12 min-w-0 px-6"
                onClick={retry}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
              >
                Coba Lagi
              </motion.button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {analysis && (
        <motion.div
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.12 } },
          }}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={panelVariants}>
            <Tabs value={tab} onChange={setTab} />
          </motion.div>

          <motion.div
            variants={panelVariants}
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            className="mt-5"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {tab === "descriptive" && (
                  <DescriptiveTab
                    analysis={analysis}
                    rows={rows}
                    predictor={predictor}
                    onPredictorChange={setPredictor}
                  />
                )}

                {tab === "correlation" && (
                  <CorrelationTab analysis={analysis} rows={rows} />
                )}

                {tab === "regression" && (
                  <RegressionTab
                    analysis={analysis}
                    rows={rows}
                    predictor={predictor}
                    onPredictorChange={setPredictor}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>

          <motion.div
            variants={panelVariants}
            className="mt-6 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="min-h-5">
              <AnimatePresence mode="wait">
                {exportMsg && (
                  <motion.p
                    key={exportMsg.type}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    role={exportMsg.type === "error" ? "alert" : "status"}
                    className={`flex items-center gap-2 text-sm ${
                      exportMsg.type === "error"
                        ? "text-error"
                        : "text-emerald-400"
                    }`}
                  >
                    {exportMsg.type === "error" ? (
                      <TriangleAlert size={16} />
                    ) : (
                      <CircleCheck size={16} />
                    )}
                    {exportMsg.text}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <p className="flex items-center gap-2 text-sm text-slate-400">
              <ShieldCheck size={16} aria-hidden="true" />
              Laporan dibuat pada {fmtDateTime(analysis.generated_at)}
            </p>

            <div className="flex flex-wrap gap-3">
              <motion.button
                type="button"
                className="btn-secondary h-14 gap-2 px-6 text-base"
                onClick={() => navigate("/validate")}
                whileHover={{ x: -3 }}
                whileTap={{ scale: 0.97 }}
              >
                <ArrowLeft size={18} /> Kembali ke Validasi
              </motion.button>

              <motion.button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                whileHover={!exporting ? { y: -3, scale: 1.02 } : undefined}
                whileTap={!exporting ? { scale: 0.97 } : undefined}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-sky px-6 text-base font-semibold text-navy transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
              >
                {exporting ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <FileDown size={18} aria-hidden="true" />
                )}

                {exporting ? "Membuat laporan..." : "Ekspor Laporan PDF"}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}

      <p className="text-center text-xs text-slate-400">
        Dataset Anda diproses sementara dan tidak disimpan secara permanen.
      </p>
    </main>
  );
}
