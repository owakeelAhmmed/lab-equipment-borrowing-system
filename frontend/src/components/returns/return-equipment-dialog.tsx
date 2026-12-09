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
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import { returnEquipment } from "@/lib/issuing-returns-api";
import type { BorrowRequestListItem, ItemCondition } from "@/types/borrowing";
import { useState } from "react";

interface ReturnEquipmentDialogProps {
  request: BorrowRequestListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReturned: () => void;
}

const CONDITION_OPTIONS: SelectOption[] = [
  { value: "GOOD", label: "Good (Restores stock)" },
  { value: "DAMAGED", label: "Damaged (Restores stock)" },
  { value: "LOST", label: "Lost (Does not restore stock)" },
];

export function ReturnEquipmentDialog({
  request,
  open,
  onOpenChange,
  onReturned,
}: ReturnEquipmentDialogProps) {
  const [conditionIn, setConditionIn] = useState<ItemCondition>("GOOD");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (!request || submitting) return;

    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > 500) {
      setError("Notes cannot exceed 500 characters.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await returnEquipment({
        borrowRequestId: request.id,
        conditionIn,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      });
      setConditionIn("GOOD");
      setNotes("");
      onOpenChange(false);
      onReturned();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to record equipment return. Please try again.");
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
            setConditionIn("GOOD");
            setNotes("");
          }
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AppIcon icon="withicons-suite:rotate-ccw" size="md" />
            Process Equipment Return
          </DialogTitle>
          <DialogDescription>
            Record return of{" "}
            <strong>
              {request?.quantity ?? 1} × {request?.equipment.name}
            </strong>
            {request?.user ? ` from ${request.user.name}` : ""}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error ? (
            <Alert variant="destructive" className="rounded-[var(--radius)]">
              <AppIcon icon="withicons-suite:alert-circle" size="sm" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <FormField
            id="return-condition"
            label="Condition on return"
            required
          >
            <AppSelect
              id="return-condition"
              value={conditionIn}
              onValueChange={(val) => setConditionIn(val as ItemCondition)}
              options={CONDITION_OPTIONS}
              disabled={submitting}
            />
          </FormField>

          <FormField
            id="return-notes"
            label="Return notes (optional)"
            description="Up to 500 characters. Record any wear, damage, or missing accessories."
          >
            <Textarea
              id="return-notes"
              rows={3}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Inspected and returned in working condition."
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
            {submitting ? "Processing..." : "Confirm Return"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
