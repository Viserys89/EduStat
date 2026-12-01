
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import InputPage from "./pages/InputPage";
import ValidatePage from "./pages/ValidatePage";
import ResultsPage from "./pages/ResultsPage";

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{
          duration: 0.25,
          ease: "easeInOut",
        }}
      >
        <Routes location={location}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/input" element={<InputPage />} />
          <Route path="/validate" element={<ValidatePage />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AnimatedRoutes />
    </MotionConfig>
  );
}
