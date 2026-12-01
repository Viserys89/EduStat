import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CloudUpload, FileText, X } from "lucide-react";

import { MAX_FILE_SIZE_MB } from "../config/constants";

export default function UploadDropzone({ file, onSelect, onClear }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (f) => {
    if (!f) return;

    if (!f.name.toLowerCase().endsWith(".csv")) {
      setError("Hanya file berformat .csv yang diterima.");
      return;
    }

    if (f.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`Ukuran file maksimal ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    setError("");
    onSelect(f);
  };

  return (
    <div>
      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        animate={{
          scale: dragging ? 1.015 : 1,
          borderColor: dragging
            ? "rgba(56, 189, 248, 0.85)"
            : "rgba(255, 255, 255, 0.25)",
          backgroundColor: dragging
            ? "rgba(56, 189, 248, 0.10)"
            : "rgba(255, 255, 255, 0.03)",
        }}
        transition={{ duration: 0.2 }}
        className="flex h-60 flex-col items-center justify-center rounded-2xl border border-dashed px-6 text-center"
      >
        <AnimatePresence mode="wait">
          {file ? (
            <motion.div
              key="selected-file"
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="flex w-full max-w-xs items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left"
            >
              <motion.span
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 18,
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky/15 text-sky"
              >
                <FileText size={20} />
              </motion.span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-ink">
                  {file.name}
                </p>
                <p className="text-xs text-slate-400">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>

              <motion.button
                type="button"
                onClick={onClear}
                aria-label="Hapus file"
                whileHover={{ scale: 1.1, rotate: 5 }}
                whileTap={{ scale: 0.9 }}
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-error"
              >
                <X size={16} />
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="empty-dropzone"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col items-center"
            >
              <motion.span
                animate={
                  dragging
                    ? { y: -5, scale: 1.12 }
                    : { y: [0, -3, 0], scale: 1 }
                }
                transition={
                  dragging
                    ? { duration: 0.2 }
                    : {
                        duration: 2.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky/15 text-sky"
              >
                <CloudUpload size={24} />
              </motion.span>

              <p className="mt-5 text-ink-soft">
                {dragging
                  ? "Lepaskan file CSV untuk mengunggah"
                  : "Seret dan lepas file CSV di sini"}
              </p>

              <motion.button
                type="button"
                className="btn-secondary mt-5"
                onClick={() => inputRef.current?.click()}
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
              >
                Pilih File
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.p
            key="upload-error"
            role="alert"
            initial={{ opacity: 0, height: 0, y: -5 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -5 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden pt-2 text-sm text-error"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}