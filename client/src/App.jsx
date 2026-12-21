import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from "./components/ProtectedRoute";
import { AuthProvider, getDashboardPathForRole } from "./context/AuthContext";
import { useAuth } from "./hooks/useAuth";
import InstructorLayout from "./layouts/InstructorLayout";
import StudentLayout from "./layouts/StudentLayout";
import InstructorHomePage from "./pages/instructor/InstructorHomePage";
import InstructorPlaceholderPage from "./pages/instructor/InstructorPlaceholderPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentHomePage from "./pages/student/StudentHomePage";
import StudentPlaceholderPage from "./pages/student/StudentPlaceholderPage";

function HomeRedirect() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            path="/instructor"
            element={
              <ProtectedRoute allowedRoles={["instructor"]}>
                <InstructorLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<InstructorHomePage />} />
            <Route
              path="courses"
              element={
                <InstructorPlaceholderPage
                  section="courses"
                  title="Courses"
                  description="Create courses, manage drafts, upload study materials, and publish courses to students."
                  phaseLabel="Planned: Phase 4–5"
                  emptyTitle="Course management is not enabled yet"
                  emptyDescription="This placeholder confirms the instructor Courses route and navigation. Course creation, editing, and publishing will be connected in Phase 4."
                />
              }
            />
            <Route
              path="questions"
              element={
                <InstructorPlaceholderPage
                  section="questions"
                  title="Question Bank"
                  description="Generate grounded multiple-choice questions with Gemini and review, edit, approve, or reject them before publishing."
                  phaseLabel="Planned: Phase 6–7"
                  emptyTitle="Question review is not enabled yet"
                  emptyDescription="Generated questions will be stored independently for instructor approval before quiz creation once Phases 6 and 7 are implemented."
                />
              }
            />
            <Route
              path="results"
              element={
                <InstructorPlaceholderPage
                  section="results"
                  title="Results"
                  description="Review student quiz attempts and server-calculated scores for courses you own."
                  phaseLabel="Planned: Phase 9"
                  emptyTitle="Results reporting is not enabled yet"
                  emptyDescription="Once student assessments are implemented in Phase 9, submission results for your courses will appear here."
                />
              }
            />
          </Route>

          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentHomePage />} />
            <Route
              path="courses"
              element={
                <StudentPlaceholderPage
                  section="courses"
                  title="Browse Courses"
                  description="Discover published courses and enroll to access study materials and assessments."
                  phaseLabel="Planned: Phase 8"
                  emptyTitle="Course catalog is not enabled yet"
                  emptyDescription="Published courses and enrollment controls will appear here once Phase 8 is implemented."
                />
              }
            />
            <Route
              path="attempts"
              element={
                <StudentPlaceholderPage
                  section="attempts"
                  title="Attempts"
                  description="View your in-progress quiz sessions, submitted attempts, and server-calculated scores."
                  phaseLabel="Planned: Phase 9"
                  emptyTitle="Attempt history is not enabled yet"
                  emptyDescription="Your timed quiz attempts and results will appear here once Phase 9 is implemented."
                />
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
