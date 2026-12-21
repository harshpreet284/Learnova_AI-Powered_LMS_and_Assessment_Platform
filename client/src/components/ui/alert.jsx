import { forwardRef } from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-xl border px-4 py-3 text-sm leading-5",
  {
    variants: {
      variant: {
        default:
          "border-border bg-surface text-foreground",
        success:
          "border-success-border bg-success-subtle text-success",
        warning:
          "border-warning-border bg-warning-subtle text-warning",
        destructive:
          "border-destructive-border bg-destructive-subtle text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

const Alert = forwardRef(function Alert(
  { className, variant = "default", role, ...props },
  ref
) {
  const resolvedRole =
    role ?? (variant === "destructive" ? "alert" : "status");

  return (
    <div
      ref={ref}
      role={resolvedRole}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
});

const AlertTitle = forwardRef(function AlertTitle(
  { className, ...props },
  ref
) {
  return (
    <h5
      ref={ref}
      className={cn("font-medium leading-5 tracking-tight", className)}
      {...props}
    />
  );
});

const AlertDescription = forwardRef(function AlertDescription(
  { className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn("mt-0.5 text-sm leading-5 opacity-95", className)}
      {...props}
    />
  );
});

export { Alert, AlertTitle, AlertDescription, alertVariants };
