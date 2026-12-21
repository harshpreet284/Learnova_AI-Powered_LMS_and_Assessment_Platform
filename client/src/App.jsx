import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from "./components/ProtectedRoute";
import { AuthProvider, getDashboardPathForRole } from "./context/AuthContext";
import { useAuth } from "./hooks/useAuth";
import InstructorLayout from "./layouts/InstructorLayout";
import StudentLayout from "./layouts/StudentLayout";
import CourseMaterialsPage from "./pages/instructor/CourseMaterialsPage";
import CourseQuestionsPage from "./pages/instructor/CourseQuestionsPage";
import CourseQuizzesPage from "./pages/instructor/CourseQuizzesPage";
import CourseResultsPage from "./pages/instructor/CourseResultsPage";
import CoursesPage from "./pages/instructor/CoursesPage";
import InstructorHomePage from "./pages/instructor/InstructorHomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { getTeachingCourses } from "./services/course.service";
import CourseCatalogPage from "./pages/student/CourseCatalogPage";
import QuizInstructionsPage from "./pages/student/QuizInstructionsPage";
import QuizResultPage from "./pages/student/QuizResultPage";
import QuizRunnerPage from "./pages/student/QuizRunnerPage";
import StudentCoursePage from "./pages/student/StudentCoursePage";
import StudentHomePage from "./pages/student/StudentHomePage";
import StudentPlaceholderPage from "./pages/student/StudentPlaceholderPage";

function HomeRedirect() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

function InstructorCourseSectionRedirect({ section }) {
  const [target, setTarget] = useState(null);

  useEffect(() => {
    let active = true;
    getTeachingCourses()
      .then((res) => {
        if (!active) return;
        const courses = res?.data?.courses || [];
        if (courses.length > 0 && courses[0]?.id) {
          setTarget(`/instructor/courses/${courses[0].id}/${section}`);
        } else {
          setTarget("/instructor/courses");
        }
      })
      .catch(() => {
        if (!active) return;
        setTarget("/instructor/courses");
      });
    return () => {
      active = false;
    };
  }, [section]);

  if (!target) return null;
  return <Navigate to={target} replace />;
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
            <Route path="courses" element={<CoursesPage />} />
            <Route path="courses/:courseId" element={<CourseMaterialsPage />} />
            <Route
              path="courses/:courseId/questions"
              element={<CourseQuestionsPage />}
            />
            <Route
              path="courses/:courseId/quizzes"
              element={<CourseQuizzesPage />}
            />
            <Route
              path="courses/:courseId/results"
              element={<CourseResultsPage />}
            />
            <Route
              path="questions"
              element={<InstructorCourseSectionRedirect section="quizzes" />}
            />
            <Route
              path="results"
              element={<InstructorCourseSectionRedirect section="results" />}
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
            <Route path="courses" element={<CourseCatalogPage />} />
            <Route path="courses/:courseId" element={<StudentCoursePage />} />
            <Route path="quizzes/:quizId" element={<QuizInstructionsPage />} />
            <Route path="quizzes/:quizId/attempt" element={<QuizRunnerPage />} />
            <Route path="quizzes/:quizId/result" element={<QuizResultPage />} />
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
