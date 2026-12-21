import {
  BookOpen,
  GraduationCap,
  Presentation,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

const SPLIT_FEATURES = [
  {
    title: "For Students",
    description:
      "Explore courses, access study materials, take assessments, and track your learning progress.",
    icon: BookOpen,
  },
  {
    title: "For Instructors",
    description:
      "Create courses, upload learning resources, generate AI-assisted questions, and evaluate student performance.",
    icon: Presentation,
  },
  {
    title: "Smarter Assessments",
    description:
      "Bring learning and assessment together with AI-powered question generation and timed quizzes.",
    icon: Sparkles,
  },
];

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  splitScreen = false,
}) {
  const { connectionError } = useAuth();

  const formContent = (
    <div className="mx-auto w-full max-w-[440px]">
      <div className="mb-7 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-card)]">
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-3 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
          Learnova
        </p>
        <h1 className="mt-2 text-2xl font-semibold leading-8 tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-1.5 text-sm leading-5 text-muted-foreground">
          {subtitle}
        </p>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-7">
          {connectionError && (
            <Alert variant="warning" role="alert" className="mb-5">
              <div className="flex items-start gap-2.5">
                <WifiOff
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <AlertDescription className="mt-0">
                  {connectionError}
                </AlertDescription>
              </div>
            </Alert>
          )}
          {children}
        </CardContent>
      </Card>

      {footer && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footer}
        </p>
      )}
    </div>
  );

  if (!splitScreen) {
    return (
      <main className="flex min-h-screen flex-col justify-center overflow-x-clip bg-background px-4 py-10 sm:px-6 lg:py-14">
        {formContent}
      </main>
    );
  }

  return (
    <main className="grid min-h-screen overflow-x-clip bg-background md:grid-cols-2">
      {/* Left branding & product introduction panel (hidden on mobile) */}
      <section
        aria-label="About Learnova"
        className="hidden flex-col justify-between bg-[#172554] px-8 py-10 text-white md:flex lg:px-14 lg:py-12 xl:px-20"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A8A] text-[#A5B4FC]">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-base font-semibold tracking-tight text-white">
            Learnova
          </span>
        </div>

        <div className="my-auto max-w-lg py-10">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white lg:text-4xl">
            One Platform. Every Step of Learning.
          </h2>
          <p className="mt-3 text-base font-medium leading-6 text-[#A5B4FC] lg:text-lg">
            Learn, teach, and grow together.
          </p>
          <p className="mt-3 text-sm leading-6 text-[#CBD5E1] lg:text-[15px]">
            A smarter way to connect learning, teaching, course management, and
            assessments — all in one place.
          </p>

          <ul className="mt-8 space-y-4">
            {SPLIT_FEATURES.map(({ title: featureTitle, description, icon: Icon }) => (
              <li
                key={featureTitle}
                className="flex items-start gap-3.5 rounded-xl border p-4"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.06)",
                  borderColor: "rgba(255, 255, 255, 0.12)",
                }}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] text-[#A5B4FC]">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-5 text-white">
                    {featureTitle}
                  </p>
                  <p className="mt-0.5 text-sm leading-5 text-[#CBD5E1]">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[#CBD5E1]">
          AI-Powered LMS &amp; Assessment Platform
        </p>
      </section>

      {/* Right login form panel */}
      <section className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:px-12 lg:py-14">
        {formContent}
      </section>
    </main>
  );
}
