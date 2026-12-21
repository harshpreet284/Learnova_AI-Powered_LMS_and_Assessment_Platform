import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function LoadingState({
  variant = "spinner",
  message = "Loading...",
  count = 3,
  className,
}) {
  if (variant === "cards") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}
      >
        <span className="sr-only">{message}</span>
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border bg-card p-5"
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-4/5" />
            <div className="mt-5 flex items-center justify-between">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn("space-y-3", className)}
      >
        <span className="sr-only">{message}</span>
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3.5 w-3/5" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-2.5 text-center text-muted-foreground",
        variant === "page" ? "min-h-screen px-4" : "py-10 px-4",
        className
      )}
    >
      <Loader2
        className="h-5 w-5 animate-spin text-primary"
        aria-hidden="true"
      />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export { LoadingState };
