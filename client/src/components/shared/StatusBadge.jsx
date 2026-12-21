import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  Globe,
  PlayCircle,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_CONFIG = {
  draft: { label: "Draft", variant: "secondary", icon: FileEdit },
  published: { label: "Published", variant: "success", icon: Globe },
  pending: { label: "Pending review", variant: "warning", icon: Clock },
  approved: { label: "Approved", variant: "success", icon: CheckCircle2 },
  rejected: { label: "Rejected", variant: "destructive", icon: XCircle },
  active: { label: "Active", variant: "default", icon: PlayCircle },
  in_progress: { label: "In progress", variant: "default", icon: PlayCircle },
  completed: { label: "Completed", variant: "success", icon: CheckCircle2 },
  submitted: { label: "Submitted", variant: "success", icon: CheckCircle2 },
  expired: { label: "Expired", variant: "destructive", icon: AlertTriangle },
  processed: { label: "Processed", variant: "success", icon: CheckCircle2 },
  failed: { label: "Failed", variant: "destructive", icon: XCircle },
};

function formatUnknownStatus(status) {
  if (typeof status !== "string" || !status.trim()) {
    return "Unknown";
  }
  const normalized = status.trim().replaceAll("_", " ").toLowerCase();
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function StatusBadge({ status, label, showIcon = true, className }) {
  const key = typeof status === "string" ? status.trim().toLowerCase() : "";
  const config = STATUS_CONFIG[key];

  const resolvedVariant = config?.variant || "outline";
  const resolvedLabel = label || config?.label || formatUnknownStatus(status);
  const Icon = config?.icon;

  return (
    <Badge variant={resolvedVariant} className={cn(className)}>
      {showIcon && Icon && (
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {resolvedLabel}
    </Badge>
  );
}

export { StatusBadge, STATUS_CONFIG };
