"use client";

import { AppIcon } from "@/components/shared/app-icon";
import type { SelectOption } from "@/components/shared/app-select";
import { FormField } from "@/components/shared/form-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import { createBorrowRequest } from "@/lib/borrowing-api";
import { getEquipmentById, listEquipment } from "@/lib/equipment-api";
import type { EquipmentItem } from "@/types/equipment";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";

interface BorrowRequestFormProps {
  initialEquipmentId?: string;
  onCancel?: () => void;
  onSuccess?: (requestId: string) => void;
}

interface FormErrors {
  equipmentId?: string;
  quantity?: string;
  purpose?: string;
  requestedStart?: string;
  requestedEnd?: string;
}

function getDefaultDateInput(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function BorrowRequestForm({
  initialEquipmentId = "",
  onCancel,
  onSuccess,
}: BorrowRequestFormProps) {
  const router = useRouter();

  const [equipmentId, setEquipmentId] = useState(initialEquipmentId);
  const [selectedEquipment, setSelectedEquipment] =
    useState<EquipmentItem | null>(null);
  const [equipmentOptions, setEquipmentOptions] = useState<EquipmentItem[]>([]);
  const [loadingEquipment, setLoadingEquipment] = useState(true);

  const [quantity, setQuantity] = useState("1");
  const [purpose, setPurpose] = useState("");
  const [requestedStart, setRequestedStart] = useState(() =>
    getDefaultDateInput(0),
  );
  const [requestedEnd, setRequestedEnd] = useState(() =>
    getDefaultDateInput(3),
  );

  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadEquipmentChoices = async () => {
      try {
        const [catalogRes, preselected] = await Promise.all([
          listEquipment({
            availableOnly: true,
            limit: 100,
            sortBy: "name",
            sortOrder: "asc",
          }),
          initialEquipmentId
            ? getEquipmentById(initialEquipmentId)
            : Promise.resolve(null),
        ]);

        if (!active) return;

        const list = catalogRes.items;
        if (preselected && !list.some((item) => item.id === preselected.id)) {
          setEquipmentOptions([preselected, ...list]);
        } else {
          setEquipmentOptions(list);
        }

        if (preselected) {
          setSelectedEquipment(preselected);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError) {
          setFormError(err.message);
        } else {
          setFormError("Unable to load available equipment.");
        }
      } finally {
        if (active) {
          setLoadingEquipment(false);
        }
      }
    };

    void loadEquipmentChoices();
    return () => {
      active = false;
    };
  }, [initialEquipmentId]);

  const activeEquipment = useMemo(
    () =>
      equipmentOptions.find((item) => item.id === equipmentId) ??
      selectedEquipment,
    [equipmentId, equipmentOptions, selectedEquipment],
  );

  const selectOptions: SelectOption[] = useMemo(
    () =>
      equipmentOptions.map((item) => ({
        value: item.id,
        label: `${item.name} (${item.code}) — ${item.availableQuantity} available`,
        disabled: item.status !== "AVAILABLE" || item.availableQuantity <= 0,
      })),
    [equipmentOptions],
  );

  const maxAllowedQuantity = activeEquipment
    ? Math.min(100, activeEquipment.availableQuantity)
    : 100;

  function validate(): boolean {
    const nextErrors: FormErrors = {};

    if (!equipmentId) {
      nextErrors.equipmentId = "Please select an equipment item.";
    } else if (
      activeEquipment &&
      (activeEquipment.status !== "AVAILABLE" ||
        activeEquipment.availableQuantity <= 0)
    ) {
      nextErrors.equipmentId =
        "This equipment is not currently available for borrowing.";
    }

    const parsedQty = Number.parseInt(quantity, 10);
    if (!quantity || Number.isNaN(parsedQty) || parsedQty < 1) {
      nextErrors.quantity = "Quantity must be at least 1.";
    } else if (parsedQty > 100) {
      nextErrors.quantity = "Quantity cannot exceed 100.";
    } else if (
      activeEquipment &&
      parsedQty > activeEquipment.availableQuantity
    ) {
      nextErrors.quantity = `Requested quantity exceeds available stock (${activeEquipment.availableQuantity}).`;
    }

    const trimmedPurpose = purpose.trim();
    if (!trimmedPurpose) {
      nextErrors.purpose = "Purpose is required.";
    } else if (trimmedPurpose.length < 3) {
      nextErrors.purpose = "Purpose must be at least 3 characters.";
    } else if (trimmedPurpose.length > 500) {
      nextErrors.purpose = "Purpose cannot exceed 500 characters.";
    }

    if (!requestedStart) {
      nextErrors.requestedStart = "Borrow date is required.";
    }

    if (!requestedEnd) {
      nextErrors.requestedEnd = "Expected return date is required.";
    }

    if (requestedStart && requestedEnd) {
      const startDate = new Date(`${requestedStart}T00:00:00.000Z`);
      const endDate = new Date(`${requestedEnd}T23:59:59.000Z`);
      if (Number.isNaN(startDate.getTime())) {
        nextErrors.requestedStart = "Invalid borrow date.";
      }
      if (Number.isNaN(endDate.getTime())) {
        nextErrors.requestedEnd = "Invalid expected return date.";
      }
      if (
        !Number.isNaN(startDate.getTime()) &&
        !Number.isNaN(endDate.getTime()) &&
        endDate <= startDate
      ) {
        nextErrors.requestedEnd =
          "Expected return date must be after the borrow date.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || submittedId) return;

    setFormError(null);
    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await createBorrowRequest({
        equipmentId,
        quantity: Number.parseInt(quantity, 10),
        purpose: purpose.trim(),
        requestedStart: new Date(`${requestedStart}T09:00:00.000Z`).toISOString(),
        requestedEnd: new Date(`${requestedEnd}T17:00:00.000Z`).toISOString(),
      });

      setSubmittedId(created.id);
      if (onSuccess) {
        onSuccess(created.id);
      } else {
        router.push(`/dashboard/requests/${created.id}`);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message);
      } else {
        setFormError("Unable to submit borrowing request. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold">
          <AppIcon icon="withicons-suite:clipboard-list" size="md" />
          New Borrowing Request
        </CardTitle>
        <CardDescription>
          Submit a request to borrow available laboratory equipment.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {submittedId ? (
          <Alert className="rounded-[var(--radius)] border-success/30 bg-success/10 text-success">
            <AppIcon icon="withicons-suite:check-circle" size="sm" />
            <AlertTitle>Request submitted</AlertTitle>
            <AlertDescription>
              Your borrowing request has been submitted and is now pending staff
              review. Redirecting to request details...
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {formError ? (
              <Alert variant="destructive" className="rounded-[var(--radius)]">
                <AppIcon icon="withicons-suite:alert-circle" size="sm" />
                <AlertTitle>Submission failed</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <FormField
              id="borrow-equipment"
              label="Equipment"
              required
              error={errors.equipmentId}
            >
              <SearchableSelect
                id="borrow-equipment"
                value={equipmentId}
                onValueChange={(val) => {
                  setEquipmentId(val);
                  if (errors.equipmentId) {
                    setErrors((prev) => ({ ...prev, equipmentId: undefined }));
                  }
                }}
                options={selectOptions}
                placeholder="Select laboratory equipment"
                searchPlaceholder="Search equipment by name or code..."
                emptyText="No available equipment found."
                loading={loadingEquipment}
                disabled={submitting}
              />
            </FormField>

            {activeEquipment ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-border bg-muted/30 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <span className="font-bold text-foreground">
                    {activeEquipment.name}
                  </span>{" "}
                  <span className="font-mono text-muted-foreground">
                    ({activeEquipment.code})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-primary dark:text-brand-mint">
                    {activeEquipment.availableQuantity} /{" "}
                    {activeEquipment.totalQuantity} available
                  </span>
                  <StatusBadge status={activeEquipment.status} />
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                id="borrow-quantity"
                label="Quantity"
                required
                description={
                  activeEquipment
                    ? `Max ${maxAllowedQuantity} unit${maxAllowedQuantity === 1 ? "" : "s"}`
                    : undefined
                }
                error={errors.quantity}
              >
                <Input
                  id="borrow-quantity"
                  type="number"
                  min={1}
                  max={maxAllowedQuantity}
                  step={1}
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    if (errors.quantity) {
                      setErrors((prev) => ({ ...prev, quantity: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.quantity)}
                  disabled={submitting}
                  className="h-10 rounded-[var(--radius)]"
                />
              </FormField>

              <FormField
                id="borrow-start"
                label="Borrow date"
                required
                error={errors.requestedStart}
              >
                <Input
                  id="borrow-start"
                  type="date"
                  value={requestedStart}
                  onChange={(e) => {
                    setRequestedStart(e.target.value);
                    if (errors.requestedStart) {
                      setErrors((prev) => ({
                        ...prev,
                        requestedStart: undefined,
                      }));
                    }
                  }}
                  aria-invalid={Boolean(errors.requestedStart)}
                  disabled={submitting}
                  className="h-10 rounded-[var(--radius)]"
                />
              </FormField>

              <FormField
                id="borrow-end"
                label="Expected return date"
                required
                error={errors.requestedEnd}
              >
                <Input
                  id="borrow-end"
                  type="date"
                  min={requestedStart || undefined}
                  value={requestedEnd}
                  onChange={(e) => {
                    setRequestedEnd(e.target.value);
                    if (errors.requestedEnd) {
                      setErrors((prev) => ({
                        ...prev,
                        requestedEnd: undefined,
                      }));
                    }
                  }}
                  aria-invalid={Boolean(errors.requestedEnd)}
                  disabled={submitting}
                  className="h-10 rounded-[var(--radius)]"
                />
              </FormField>
            </div>

            <FormField
              id="borrow-purpose"
              label="Purpose"
              required
              description="Briefly describe the course, lab session, or experiment (3–500 characters)."
              error={errors.purpose}
            >
              <Textarea
                id="borrow-purpose"
                rows={3}
                maxLength={500}
                placeholder="e.g., Circuit testing for EE-301 laboratory assignment"
                value={purpose}
                onChange={(e) => {
                  setPurpose(e.target.value);
                  if (errors.purpose) {
                    setErrors((prev) => ({ ...prev, purpose: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.purpose)}
                disabled={submitting}
                className="rounded-[var(--radius)]"
              />
            </FormField>

            {submitting ? (
              <p className="rounded-[var(--radius)] bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                Submitting your borrow request...
              </p>
            ) : null}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              {onCancel ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  disabled={submitting}
                  className="h-10 rounded-[var(--radius)] px-4"
                >
                  Cancel
                </Button>
              ) : null}
              <Button
                type="submit"
                disabled={submitting || loadingEquipment}
                className="h-10 rounded-[var(--radius)] px-5 font-bold"
              >
                {submitting ? "Submitting request..." : "Submit Request"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}