import { useEffect, useState } from "react";
import { API_BASE_URL, checkApiHealth } from "./services/api";

export default function App() {
  const [status, setStatus] = useState({
    loading: true,
    ok: false,
    message: "",
    database: "unknown",
  });

  useEffect(() => {
    let active = true;

    checkApiHealth()
      .then((res) => {
        if (!active) return;
        setStatus({
          loading: false,
          ok: true,
          message: res.message,
          database: res.data?.database || "unknown",
        });
      })
      .catch((err) => {
        if (!active) return;
        setStatus({
          loading: false,
          ok: false,
          message: err.message || "Unable to reach backend API",
          database: "unavailable",
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase">
          Phase 1 Foundation
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Learnova
        </h1>
        <p className="mt-1 text-slate-600">Learn Smarter. Assess Better.</p>

        <div className="mt-6 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">API Base URL</span>
            <code className="font-mono text-xs text-slate-800">
              {API_BASE_URL}
            </code>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Backend Status</span>
            {status.loading ? (
              <span className="text-slate-500">Checking...</span>
            ) : status.ok ? (
              <span className="font-medium text-emerald-700">Online</span>
            ) : (
              <span className="font-medium text-rose-700">Offline</span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Database</span>
            <span className="font-medium text-slate-800 capitalize">
              {status.loading ? "Checking..." : status.database}
            </span>
          </div>
        </div>

        {!status.loading && status.message && (
          <p className="mt-4 text-xs text-slate-500">{status.message}</p>
        )}
      </section>
    </main>
  );
}
