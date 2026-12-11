"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiClientError } from "@/lib/api-client";
import { cancelBorrowRequest } from "@/lib/borrowing-api";
import { useState } from "react";

interface CancelRequestDialogProps {
  requestId: string | null;
  equipmentName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancelled: () => void;
}

export function CancelRequestDialog({
  requestId,
  equipmentName,
  open,
  onOpenChange,
  onCancelled,
}: CancelRequestDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (!requestId || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await cancelBorrowRequest(requestId);
      onOpenChange(false);
      onCancelled();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to cancel this request. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!submitting) {
          setError(null);
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AppIcon icon="withicons-suite:alert-circle" size="md" />
            Cancel Borrowing Request
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to cancel your request
            {equipmentName ? ` for ${equipmentName}` : ""}? This action cannot
            be undone.
          </DialogDescription>
        </DialogHeader>

        {submitting ? (
          <p className="rounded-[var(--radius)] bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            Cancelling your borrowing request...
          </p>
        ) : null}

        {error ? (
          <Alert variant="destructive" className="rounded-[var(--radius)]">
            <AppIcon icon="withicons-suite:alert-circle" size="sm" />
            <AlertTitle>Cancellation failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
            className="rounded-[var(--radius)]"
          >
            Keep Request
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={submitting}
            className="rounded-[var(--radius)] font-bold"
          >
            {submitting ? "Cancelling..." : "Confirm Cancellation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}