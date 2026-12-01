
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import Logo from "../components/Logo";

const POINTS = [
  [3, 87],
  [66, 46],
  [131, 70],
  [194, 3],
  [265, 25],
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      delayChildren: 0.3,
      staggerChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 28,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

function ChartDecoration({ className = "" }) {
  return (
    <svg
      viewBox="0 0 268 90"
      className={`pointer-events-none absolute hidden w-[268px] md:block ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <motion.polyline
        points={POINTS.map((p) => p.join(",")).join(" ")}
        stroke="#38BDF8"
        strokeOpacity="0.25"
        strokeWidth="1.5"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          pathLength: {
            duration: 1.4,
            ease: "easeInOut",
            delay: 0.5,
          },
          opacity: { duration: 0.3, delay: 0.5 },
        }}
      />

      {POINTS.map(([x, y], index) => (
        <motion.circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="3"
          fill="#38BDF8"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 0.6, scale: 1 }}
          transition={{
            delay: 1 + index * 0.12,
            duration: 0.35,
          }}
        />
      ))}
    </svg>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <motion.section
        className="glass-hero relative flex min-h-[620px] w-full max-w-[1104px] flex-col items-center justify-center overflow-hidden px-6 py-16 text-center md:min-h-[700px]"
        initial={{ opacity: 0, scale: 0.97, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{
          duration: 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <ChartDecoration className="right-6 top-10" />
        <ChartDecoration className="bottom-14 left-7" />

        <motion.div
          className="relative flex flex-col items-center"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Logo */}
          <motion.div variants={itemVariants}>
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Logo />
            </motion.div>
          </motion.div>

          {/* Brand name */}
          <motion.span
            variants={itemVariants}
            className="mt-2 font-heading text-[32px] font-semibold leading-none text-white"
          >
            EduStat
          </motion.span>

          {/* Main heading */}
          <motion.h1
            variants={itemVariants}
            className="mt-10 font-heading text-4xl font-bold leading-[1.15] tracking-[-0.03em] text-white sm:text-5xl lg:text-[64px]"
          >
            Understand Your Data.
            <span className="block text-sky">
              Discover Your Insights.
            </span>
          </motion.h1>

          {/* Description */}
          <motion.p
            variants={itemVariants}
            className="mt-5 max-w-xl text-base text-ink-soft sm:text-lg"
          >
            Transform educational data into meaningful statistical insights.
          </motion.p>

          {/* CTA */}
          <motion.button
            variants={itemVariants}
            type="button"
            onClick={() => navigate("/input")}
            whileHover={{
              y: -4,
              scale: 1.035,
              boxShadow: "0 16px 40px rgba(37, 99, 235, 0.45)",
            }}
            whileTap={{ scale: 0.96 }}
            className="btn-primary mt-12"
          >
            Mulai Analisis
          </motion.button>
        </motion.div>
      </motion.section>
    </main>
  );
}
