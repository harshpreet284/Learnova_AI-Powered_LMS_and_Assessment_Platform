import { GraduationCap, WifiOff } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

export function AuthLayout({ title, subtitle, children, footer }) {
  const { connectionError } = useAuth();

  return (
    <main className="flex min-h-screen flex-col justify-center overflow-x-clip bg-background px-4 py-10 sm:px-6 lg:py-14">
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
    </main>
  );
}
