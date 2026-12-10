"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppIcon } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createEquipment,
  updateEquipment,
  uploadEquipmentImageToCloudinary,
} from "@/lib/equipment-api";
import type {
  EquipmentCategory,
  EquipmentItem,
  EquipmentStatus,
} from "@/types/equipment";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

interface EquipmentFormProps {
  mode: "create" | "edit";
  categories: EquipmentCategory[];
  initialEquipment?: EquipmentItem;
}

export function EquipmentForm({
  mode,
  categories,
  initialEquipment,
}: EquipmentFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialEquipment?.name ?? "");
  const [code, setCode] = useState(initialEquipment?.code ?? "");
  const [categoryId, setCategoryId] = useState(
    initialEquipment?.categoryId ?? categories[0]?.id ?? "",
  );
  const [brand, setBrand] = useState(initialEquipment?.brand ?? "");
  const [model, setModel] = useState(initialEquipment?.model ?? "");
  const [serialNumber, setSerialNumber] = useState(
    initialEquipment?.serialNumber ?? "",
  );
  const [location, setLocation] = useState(initialEquipment?.location ?? "");
  const [purchaseDate, setPurchaseDate] = useState(
    initialEquipment?.purchaseDate
      ? initialEquipment.purchaseDate.slice(0, 10)
      : "",
  );
  const [purchasePrice, setPurchasePrice] = useState(
    initialEquipment?.purchasePrice !== undefined &&
      initialEquipment?.purchasePrice !== null
      ? String(initialEquipment.purchasePrice)
      : "",
  );
  const [status, setStatus] = useState<EquipmentStatus>(
    initialEquipment?.status ?? "AVAILABLE",
  );
  const [totalQuantity, setTotalQuantity] = useState(
    String(initialEquipment?.totalQuantity ?? 1),
  );
  const [availableQuantity, setAvailableQuantity] = useState(
    String(initialEquipment?.availableQuantity ?? 1),
  );
  const [description, setDescription] = useState(
    initialEquipment?.description ?? "",
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    initialEquipment?.imageUrl ?? null,
  );
  const [imagePublicId, setImagePublicId] = useState<string | null>(
    initialEquipment?.imagePublicId ?? null,
  );

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setFormError("Please select a JPEG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFormError("Image size must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    setUploadingImage(true);
    setUploadProgress(0);
    setFormError(null);

    try {
      const result = await uploadEquipmentImageToCloudinary(file, (pct) =>
        setUploadProgress(pct),
      );
      setImageUrl(result.secureUrl);
      setImagePublicId(result.publicId);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to upload image.";
      setFormError(msg);
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  function handleRemoveImage() {
    setImageUrl(null);
    setImagePublicId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || name.trim().length < 2) {
      setFormError("Equipment name must be at least 2 characters.");
      return;
    }
    if (!code.trim() || code.trim().length < 2) {
      setFormError("Asset code must be at least 2 characters.");
      return;
    }
    if (!categoryId) {
      setFormError("Please select a category.");
      return;
    }

    const total = Number.parseInt(totalQuantity, 10);
    const available = Number.parseInt(availableQuantity, 10);

    if (Number.isNaN(total) || total < 1) {
      setFormError("Total quantity must be at least 1.");
      return;
    }
    if (Number.isNaN(available) || available < 0 || available > total) {
      setFormError(
        "Available quantity must be between 0 and total quantity.",
      );
      return;
    }

    let parsedPrice: number | null = null;
    if (purchasePrice.trim()) {
      const num = Number.parseFloat(purchasePrice);
      if (Number.isNaN(num) || num < 0) {
        setFormError("Purchase price must be a non-negative number.");
        return;
      }
      parsedPrice = num;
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
        brand: brand.trim() || null,
        model: model.trim() || null,
        serialNumber: serialNumber.trim() || null,
        purchaseDate: purchaseDate
          ? new Date(`${purchaseDate}T00:00:00.000Z`).toISOString()
          : null,
        purchasePrice: parsedPrice,
        description: description.trim() || undefined,
        imageUrl: imageUrl ?? null,
        imagePublicId: imagePublicId ?? null,
      };

      if (mode === "create") {
        const created = await createEquipment(payload);
        router.push(`/dashboard/equipment/${created.id}`);
      } else if (initialEquipment) {
        await updateEquipment(initialEquipment.id, payload);
        router.push(`/dashboard/equipment/${initialEquipment.id}`);
      }
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save equipment.";
      setFormError(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {formError}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="eq-name">
                  Equipment Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="eq-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Digital Oscilloscope 100MHz"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-code">
                  Asset Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="eq-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. LAB-OSC-001"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-category">
                  Category <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={categoryId}
                  onValueChange={(val) => {
                    if (val) setCategoryId(val);
                  }}
                >
                  <SelectTrigger id="eq-category" className="w-full">
                    <SelectValue placeholder="Select category">
                      {categories.find((c) => c.id === categoryId)?.name ??
                        "Select category"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="z-50 max-h-64 min-w-[var(--anchor-width)] max-w-[90vw] overflow-y-auto">
                    {categories.map((cat) => (
                      <SelectItem
                        key={cat.id}
                        value={cat.id}
                        className="whitespace-normal break-words"
                      >
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-brand">Brand / Manufacturer</Label>
                <Input
                  id="eq-brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Tektronix"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-model">Model</Label>
                <Input
                  id="eq-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. TBS1102B"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-serial">Serial Number</Label>
                <Input
                  id="eq-serial"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="e.g. SN-9842103"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-location">Location / Laboratory</Label>
                <Input
                  id="eq-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Electronics Lab B-204"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="eq-description">Description</Label>
                <Textarea
                  id="eq-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specifications, accessories included, handling notes..."
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Inventory & Purchase Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="eq-status">Availability Status</Label>
                <Select
                  value={status}
                  onValueChange={(val) => {
                    if (val) setStatus(val as EquipmentStatus);
                  }}
                >
                  <SelectTrigger id="eq-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AVAILABLE">Available</SelectItem>
                    <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                    <SelectItem value="RETIRED">Retired</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-total">
                  Total Quantity <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="eq-total"
                  type="number"
                  min={1}
                  value={totalQuantity}
                  onChange={(e) => setTotalQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-available">
                  Available Quantity <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="eq-available"
                  type="number"
                  min={0}
                  value={availableQuantity}
                  onChange={(e) => setAvailableQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-purchase-date">Purchase Date</Label>
                <Input
                  id="eq-purchase-date"
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eq-purchase-price">Purchase Price (BDT ৳)</Label>
                <Input
                  id="eq-purchase-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Equipment Image</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {imageUrl ? (
                <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={name || "Equipment preview"}
                    className="h-52 w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center">
                  <AppIcon
                    icon="solar:camera-add-linear"
                    size={32}
                    className="mb-2 text-muted-foreground"
                  />
                  <p className="text-sm font-medium text-foreground">
                    No image uploaded
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    JPEG, PNG, or WebP up to 5 MB
                  </p>
                </div>
              )}

              {uploadingImage ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Uploading to Cloudinary...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              ) : null}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage || saving}
                  className="flex-1"
                >
                  <AppIcon
                    icon="solar:upload-linear"
                    size={16}
                    className="mr-2"
                  />
                  {imageUrl ? "Replace Image" : "Upload Image"}
                </Button>
                {imageUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRemoveImage}
                    disabled={uploadingImage || saving}
                  >
                    <AppIcon icon="solar:trash-bin-trash-linear" size={16} />
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col gap-3 pt-6">
              <Button
                type="submit"
                disabled={saving || uploadingImage}
                className="w-full"
              >
                {saving
                  ? "Saving..."
                  : mode === "create"
                    ? "Create Equipment"
                    : "Save Changes"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/equipment")}
                disabled={saving}
                className="w-full"
              >
                Cancel
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
