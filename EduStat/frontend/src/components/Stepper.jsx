
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Check, X } from "lucide-react";

const STEPS = ["Input", "Validasi", "Hasil"];

function tone({ done, active, failed }) {
  if (failed) {
    return {
      circle: "border-error/60 bg-error/15 text-error",
      label: "text-error",
    };
  }

  if (done) {
    return {
      circle: "border-success/50 bg-success/15 text-success",
      label: "text-success",
    };
  }

  if (active) {
    return {
      circle: "border-sky/60 bg-sky/15 text-sky",
      label: "text-sky",
    };
  }

  return {
    circle: "border-white/10 bg-white/5 text-slate-400",
    label: "text-slate-400",
  };
}

export default function Stepper({
  current = 1,
  error = false,
  onStepClick,
}) {
  return (
    <ol
      className="flex items-center justify-center"
      aria-label="Tahapan analisis"
    >
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        const failed = active && error;
        const t = tone({ done, active, failed });
        const clickable = done && Boolean(onStepClick);
        const Tag = clickable ? motion.button : "div";

        return (
          <motion.li
            key={label}
            className="flex items-center"
            aria-current={active ? "step" : undefined}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: i * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Tag
              {...(clickable
                ? {
                    type: "button",
                    onClick: () => onStepClick(n),
                    title: `Kembali ke ${label}`,
                    whileHover: { scale: 1.04 },
                    whileTap: { scale: 0.96 },
                  }
                : {})}
              className={`flex items-center ${
                clickable
                  ? "cursor-pointer rounded-full transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-sky"
                  : ""
              }`}
            >
              <motion.span
                animate={{
                  scale: active ? 1.08 : 1,
                }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 20,
                }}
                className={`flex h-8 w-8 items-center justify-center rounded-full border text-sm ${t.circle}`}
              >
                {failed ? (
                  <X size={14} />
                ) : done ? (
                  <Check size={14} />
                ) : (
                  n
                )}
              </motion.span>

              <span className={`ml-3 text-sm ${t.label}`}>
                {label}
              </span>
            </Tag>

            {n < STEPS.length && (
              <motion.span
                className="mx-4 h-px w-8 sm:w-12"
                initial={{ opacity: 0.3 }}
                animate={{
                  opacity: 1,
                  backgroundColor: done
                    ? "rgba(34, 197, 94, 0.4)"
                    : "rgba(255, 255, 255, 0.15)",
                }}
                transition={{ duration: 0.35 }}
              />
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}
