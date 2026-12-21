import { useAuth } from "../hooks/useAuth";

export function AuthLayout({ title, subtitle, children, footer }) {
  const { connectionError } = useAuth();

  return (
    <main className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold tracking-[0.18em] text-indigo-700 uppercase">
            Learnova
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          {connectionError && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
            >
              {connectionError}
            </div>
          )}
          {children}
        </section>

        {footer && (
          <p className="mt-6 text-center text-sm text-slate-600">{footer}</p>
        )}
      </div>
    </main>
  );
}
