import { useState } from "react";
import { AlertCircle, Download, FileText, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatFileType(extension) {
  if (typeof extension !== "string" || !extension) return "FILE";
  return extension.replace(".", "").toUpperCase();
}

export default function MaterialList({
  materials,
  downloadingId,
  deletingId,
  onDownload,
  onDelete,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  return (
    <div className="space-y-3">
      {materials.map((material) => {
        const isDownloading = downloadingId === material.id;
        const isDeleting = deletingId === material.id;
        const isConfirming = confirmDeleteId === material.id;
        const isFailed = material.extractionStatus === "failed";

        return (
          <Card key={material.id}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-muted-foreground">
                    <FileText className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <p className="truncate text-sm font-semibold leading-5 text-foreground">
                      {material.originalFilename}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                      <Badge variant="outline" className="px-1.5 py-0 text-[11px]">
                        {formatFileType(material.extension)}
                      </Badge>
                      <span className="tabular-nums">
                        {formatBytes(material.sizeBytes)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Uploaded {formatDate(material.createdAt)}</span>
                      <StatusBadge status={material.extractionStatus} />
                      {material.textTruncated && (
                        <Badge variant="warning" className="px-1.5 py-0 text-[11px]">
                          Text capped at 50k chars
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={isDownloading}
                    disabled={isDeleting}
                    onClick={() => onDownload(material)}
                  >
                    {!isDownloading && (
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isDownloading ? "Downloading..." : "Download"}
                  </Button>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        loading={isDeleting}
                        onClick={async () => {
                          await onDelete(material);
                          setConfirmDeleteId(null);
                        }}
                      >
                        {isDeleting ? "Deleting..." : "Confirm delete"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isDeleting || isDownloading}
                      onClick={() => setConfirmDeleteId(material.id)}
                      className="text-destructive hover:bg-destructive-subtle hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>

              {isFailed && material.extractionError && (
                <Alert variant="destructive" role="status" className="mt-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                      aria-hidden="true"
                    />
                    <AlertDescription className="mt-0 text-xs">
                      {material.extractionError}
                    </AlertDescription>
                  </div>
                </Alert>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
