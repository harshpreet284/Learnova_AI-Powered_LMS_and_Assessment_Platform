import { AlertCircle, RotateCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function ErrorState({
  title = "Unable to load content",
  description = "Something went wrong while loading this section. Please try again.",
  onRetry,
  retryLabel = "Try again",
  urgent = false,
  className,
}) {
  return (
    <Alert
      variant="destructive"
      role={urgent ? "alert" : "status"}
      className={cn("p-5", className)}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div>
            <AlertTitle>{title}</AlertTitle>
            {description && <AlertDescription>{description}</AlertDescription>}
          </div>
        </div>
        {typeof onRetry === "function" && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="shrink-0 border-destructive-border bg-surface text-destructive hover:bg-destructive-subtle"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            {retryLabel}
          </Button>
        )}
      </div>
    </Alert>
  );
}

export { ErrorState };
