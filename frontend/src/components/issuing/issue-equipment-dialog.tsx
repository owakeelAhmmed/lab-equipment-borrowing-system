"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { AppSelect, type SelectOption } from "@/components/shared/app-select";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import { issueEquipment } from "@/lib/issuing-returns-api";
import type { BorrowRequestListItem, ItemCondition } from "@/types/borrowing";
import { useState } from "react";

interface IssueEquipmentDialogProps {
  request: BorrowRequestListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onIssued: () => void;
}

const CONDITION_OPTIONS: SelectOption[] = [
  { value: "GOOD", label: "Good" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "LOST", label: "Lost" },
];

function toDateInputValue(isoDate?: string): string {
  const date = isoDate ? new Date(isoDate) : new Date();
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 3);
    return fallback.toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

export function IssueEquipmentDialog({
  request,
  open,
  onOpenChange,
  onIssued,
}: IssueEquipmentDialogProps) {
  const [dueDate, setDueDate] = useState("");
  const [conditionOut, setConditionOut] = useState<ItemCondition>("GOOD");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveDueDate = dueDate || toDateInputValue(request?.requestedEnd);

  async function handleConfirm() {
    if (!request || submitting) return;

    if (!effectiveDueDate) {
      setError("Due date is required.");
      return;
    }

    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > 500) {
      setError("Notes cannot exceed 500 characters.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await issueEquipment({
        borrowRequestId: request.id,
        dueAt: new Date(`${effectiveDueDate}T17:00:00.000Z`).toISOString(),
        conditionOut,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      });
      setDueDate("");
      setConditionOut("GOOD");
      setNotes("");
      onOpenChange(false);
      onIssued();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to issue equipment. Please try again.");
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
          if (!nextOpen) {
            setDueDate("");
            setConditionOut("GOOD");
            setNotes("");
          }
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AppIcon icon="withicons-suite:package" size="md" />
            Issue Equipment
          </DialogTitle>
          <DialogDescription>
            Confirm issuing{" "}
            <strong>
              {request?.quantity ?? 1} × {request?.equipment.name}
            </strong>
            {request?.user ? ` to ${request.user.name}` : ""}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error ? (
            <Alert variant="destructive" className="rounded-[var(--radius)]">
              <AppIcon icon="withicons-suite:alert-circle" size="sm" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <FormField id="issue-due-date" label="Due date" required>
            <Input
              id="issue-due-date"
              type="date"
              value={effectiveDueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={submitting}
              className="h-10 rounded-[var(--radius)]"
            />
          </FormField>

          <FormField id="issue-condition" label="Condition on release" required>
            <AppSelect
              id="issue-condition"
              value={conditionOut}
              onValueChange={(val) => setConditionOut(val as ItemCondition)}
              options={CONDITION_OPTIONS}
              disabled={submitting}
            />
          </FormField>

          <FormField
            id="issue-notes"
            label="Notes (optional)"
            description="Up to 500 characters."
          >
            <Textarea
              id="issue-notes"
              rows={3}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Includes power adapter and probes."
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
            onClick={handleConfirm}
            disabled={submitting}
            className="rounded-[var(--radius)] font-bold"
          >
            {submitting ? "Issuing..." : "Confirm Issue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
