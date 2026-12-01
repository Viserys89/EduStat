import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Navigate, useLocation, useRoutes } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import InputPage from "./pages/InputPage";
import ValidatePage from "./pages/ValidatePage";
import ResultsPage from "./pages/ResultsPage";

const routes = [
  { path: "/", element: <LandingPage /> },
  { path: "/input", element: <InputPage /> },
  { path: "/validate", element: <ValidatePage /> },
  { path: "/results", element: <ResultsPage /> },
  { path: "*", element: <Navigate to="/" replace /> },
];

const pageVariants = {
  initial: {
    opacity: 0,
    y: 14,
    filter: "blur(5px)",
  },
  animate: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
  },
  exit: {
    opacity: 0,
    y: -10,
    filter: "blur(4px)",
  },
};

const pageTransition = {
  duration: 0.35,
  ease: [0.22, 1, 0.36, 1],
};

function App() {
  const location = useLocation();
  const currentPage = useRoutes(routes, location);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={pageTransition}
          className="min-h-screen w-full"
        >
          {currentPage}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
