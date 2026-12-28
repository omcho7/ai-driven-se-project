import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import ProtectedHome from "./pages/ProtectedHome";
import ProtectedRoute from "./pages/ProtectedRoute";
import RegisterPage from "./pages/RegisterPage";
import TrainingBlocksPage from "./pages/TrainingBlocksPage";
import WorkoutDetailPage from "./pages/WorkoutDetailPage";
import WorkoutFormPage from "./pages/WorkoutFormPage";
import WorkoutsPage from "./pages/WorkoutsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/app" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<ProtectedHome />} />
          <Route
            path="/app/training-blocks"
            element={<TrainingBlocksPage />}
          />
          <Route
            path="/app/training-blocks/:trainingBlockId/workouts"
            element={<WorkoutsPage />}
          />
          <Route
            path="/app/training-blocks/:trainingBlockId/workouts/new"
            element={<WorkoutFormPage />}
          />
          <Route
            path="/app/training-blocks/:trainingBlockId/workouts/:workoutId"
            element={<WorkoutDetailPage />}
          />
          <Route
            path="/app/training-blocks/:trainingBlockId/workouts/:workoutId/edit"
            element={<WorkoutFormPage />}
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
