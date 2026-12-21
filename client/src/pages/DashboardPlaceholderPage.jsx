import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function DashboardPlaceholderPage({ role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const isInstructor = role === "instructor";

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-indigo-700 uppercase">
              Learnova
            </p>
            <p className="text-sm font-medium text-slate-900">
              {isInstructor ? "Instructor Workspace" : "Student Workspace"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <p className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 capitalize">
            {user?.role} account
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isInstructor
              ? "Your instructor workspace is ready. Course authoring, material uploads, AI question review, and results will appear here in upcoming phases."
              : "Your student workspace is ready. Published courses, enrollments, timed quizzes, and results will appear here in upcoming phases."}
          </p>

          <dl className="mt-6 grid gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Email</dt>
              <dd className="mt-0.5 text-slate-900">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Role</dt>
              <dd className="mt-0.5 text-slate-900 capitalize">{user?.role}</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
