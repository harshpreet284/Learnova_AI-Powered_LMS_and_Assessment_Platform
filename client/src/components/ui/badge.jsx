import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4 transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary-subtle text-primary",
        secondary:
          "border-transparent bg-surface-subtle text-muted-foreground",
        outline:
          "border-border-strong bg-surface text-foreground",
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

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
