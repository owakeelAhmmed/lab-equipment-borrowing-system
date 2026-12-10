"use client";

import { AppSelect } from "@/components/shared/app-select";
import { FormField } from "@/components/shared/form-field";
import { ErrorState } from "@/components/shared/state-feedback";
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
import { createEquipment, updateEquipment } from "@/lib/equipment-api";
import type {
  EquipmentCategory,
  EquipmentItem,
  EquipmentStatus,
} from "@/types/equipment";
import { useState, type FormEvent } from "react";

interface EquipmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: EquipmentCategory[];
  editingItem?: EquipmentItem | null;
  onSaved: () => void;
}

export function EquipmentFormDialog({
  open,
  onOpenChange,
  categories,
  editingItem,
  onSaved,
}: EquipmentFormDialogProps) {
  const isEdit = Boolean(editingItem);

  const [name, setName] = useState(editingItem?.name ?? "");
  const [code, setCode] = useState(editingItem?.code ?? "");
  const [categoryId, setCategoryId] = useState(
    editingItem?.categoryId ?? categories[0]?.id ?? "",
  );
  const [totalQuantity, setTotalQuantity] = useState(
    String(editingItem?.totalQuantity ?? 1),
  );
  const [availableQuantity, setAvailableQuantity] = useState(
    String(editingItem?.availableQuantity ?? 1),
  );
  const [status, setStatus] = useState<EquipmentStatus>(
    editingItem?.status ?? "AVAILABLE",
  );
  const [location, setLocation] = useState(editingItem?.location ?? "");
  const [imageUrl, setImageUrl] = useState(editingItem?.imageUrl ?? "");
  const [description, setDescription] = useState(
    editingItem?.description ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const total = Number.parseInt(totalQuantity, 10);
    const available = Number.parseInt(availableQuantity, 10);
    if (Number.isNaN(total) || total < 1) {
      setError("Total quantity must be at least 1.");
      return;
    }
    if (Number.isNaN(available) || available < 0 || available > total) {
      setError("Available quantity must be between 0 and total quantity.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim(),
        categoryId,
        totalQuantity: total,
        availableQuantity: available,
        status,
        location: location.trim() || undefined,
        imageUrl: imageUrl.trim() ? imageUrl.trim() : null,
        description: description.trim() || undefined,
      };

      if (isEdit && editingItem) {
        await updateEquipment(editingItem.id, payload);
      } else {
        await createEquipment(payload);
      }

      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to save equipment.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[var(--radius-xl)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Equipment" : "Add Equipment"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update equipment details, stock, or status."
              : "Add a new laboratory equipment item to the catalog."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? <ErrorState message={error} /> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="eq-name" label="Equipment Name" required>
              <Input
                id="eq-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 rounded-[var(--radius)]"
                disabled={saving}
                required
              />
            </FormField>

            <FormField id="eq-code" label="Asset Code" required>
              <Input
                id="eq-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g., LAB-OSC-011"
                className="h-10 rounded-[var(--radius)]"
                disabled={saving}
                required
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="eq-cat" label="Category" required>
              <AppSelect
                id="eq-cat"
                value={categoryId}
                onValueChange={setCategoryId}
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
                disabled={saving}
              />
            </FormField>

            <FormField id="eq-status" label="Status" required>
              <AppSelect
                id="eq-status"
                value={status}
                onValueChange={(v) => setStatus(v as EquipmentStatus)}
                options={[
                  { value: "AVAILABLE", label: "Available" },
                  { value: "MAINTENANCE", label: "Maintenance" },
                  { value: "RETIRED", label: "Retired" },
                ]}
                disabled={saving}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="eq-total" label="Total Quantity" required>
              <Input
                id="eq-total"
                type="number"
                min={1}
                value={totalQuantity}
                onChange={(e) => setTotalQuantity(e.target.value)}
                className="h-10 rounded-[var(--radius)]"
                disabled={saving}
                required
              />
            </FormField>

            <FormField id="eq-avail" label="Available Quantity" required>
              <Input
                id="eq-avail"
                type="number"
                min={0}
                value={availableQuantity}
                onChange={(e) => setAvailableQuantity(e.target.value)}
                className="h-10 rounded-[var(--radius)]"
                disabled={saving}
                required
              />
            </FormField>
          </div>

          <FormField id="eq-location" label="Location">
            <Input
              id="eq-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Electronics Lab — Rack A1"
              className="h-10 rounded-[var(--radius)]"
              disabled={saving}
            />
          </FormField>

          <FormField id="eq-image" label="Image URL (optional)">
            <Input
              id="eq-image"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/equipment.jpg"
              className="h-10 rounded-[var(--radius)]"
              disabled={saving}
            />
          </FormField>

          <FormField id="eq-desc" label="Description">
            <Textarea
              id="eq-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-[var(--radius)]"
              disabled={saving}
              rows={3}
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-[var(--radius)]"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-[var(--radius)]"
              disabled={saving}
            >
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Equipment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
