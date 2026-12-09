"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { FormField } from "@/components/shared/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import {
  approveBorrowRequest,
  rejectBorrowRequest,
} from "@/lib/borrowing-api";
import { useState } from "react";

export type ReviewAction = "approve" | "reject";

interface ReviewRequestDialogProps {
  requestId: string | null;
  action: ReviewAction | null;
  equipmentName?: string;
  requesterName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompleted: () => void;
}

export function ReviewRequestDialog({
  requestId,
  action,
  equipmentName,
  requesterName,
  open,
  onOpenChange,
  onCompleted,
}: ReviewRequestDialogProps) {
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isApprove = action === "approve";

  async function handleConfirm() {
    if (!requestId || !action || submitting) return;

    const trimmedNote = note.trim();
    if (trimmedNote.length > 500) {
      setError("Review note cannot exceed 500 characters.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload = trimmedNote ? { note: trimmedNote } : {};
      if (isApprove) {
        await approveBorrowRequest(requestId, payload);
      } else {
        await rejectBorrowRequest(requestId, payload);
      }
      setNote("");
      onOpenChange(false);
      onCompleted();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError(
          `Unable to ${isApprove ? "approve" : "reject"} this request. Please try again.`,
        );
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
          if (!nextOpen) setNote("");
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AppIcon
              icon={
                isApprove
                  ? "withicons-suite:check-circle"
                  : "withicons-suite:alert-circle"
              }
              size="md"
            />
            {isApprove
              ? "Approve Borrowing Request"
              : "Reject Borrowing Request"}
          </DialogTitle>
          <DialogDescription>
            {isApprove
              ? `Approve the request${equipmentName ? ` for ${equipmentName}` : ""}${requesterName ? ` submitted by ${requesterName}` : ""}?`
              : `Reject the request${equipmentName ? ` for ${equipmentName}` : ""}${requesterName ? ` submitted by ${requesterName}` : ""}?`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {error ? (
            <Alert variant="destructive" className="rounded-[var(--radius)]">
              <AppIcon icon="withicons-suite:alert-circle" size="sm" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <FormField
            id="review-note"
            label={
              isApprove
                ? "Approval note (optional)"
                : "Rejection reason (optional)"
            }
            description="Up to 500 characters. Visible in the request review history."
          >
            <Textarea
              id="review-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isApprove
                  ? "e.g., Approved for Lab Room B pickup."
                  : "e.g., Equipment reserved for scheduled lab practical."
              }
              disabled={submitting}
              className="rounded-[var(--radius)]"
            />
          </FormField>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
            className="rounded-[var(--radius)]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={isApprove ? "default" : "destructive"}
            onClick={handleConfirm}
            disabled={submitting}
            className="rounded-[var(--radius)] font-bold"
          >
            {submitting
              ? isApprove
                ? "Approving..."
                : "Rejecting..."
              : isApprove
                ? "Confirm Approval"
                : "Confirm Rejection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
