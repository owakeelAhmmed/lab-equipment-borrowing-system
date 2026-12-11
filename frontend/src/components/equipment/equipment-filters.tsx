"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { AppSelect, type SelectOption } from "@/components/shared/app-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { EquipmentCategory, EquipmentStatus } from "@/types/equipment";

interface EquipmentFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  categoryId: string;
  onCategoryChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  availableOnly: boolean;
  onAvailableOnlyChange: (value: boolean) => void;
  categories: EquipmentCategory[];
  categoriesLoading: boolean;
  hasActiveFilters: boolean;
  onReset: () => void;
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All statuses" },
  { value: "AVAILABLE" satisfies EquipmentStatus, label: "Available" },
  { value: "MAINTENANCE" satisfies EquipmentStatus, label: "Maintenance" },
  { value: "RETIRED" satisfies EquipmentStatus, label: "Retired" },
];

export function EquipmentFilters({
  search,
  onSearchChange,
  categoryId,
  onCategoryChange,
  status,
  onStatusChange,
  availableOnly,
  onAvailableOnlyChange,
  categories,
  categoriesLoading,
  hasActiveFilters,
  onReset,
}: EquipmentFiltersProps) {
  const categoryOptions: SelectOption[] = [
    { value: "ALL", label: "All categories" },
    ...categories.map((cat) => ({
      value: cat.id,
      label: cat._count
        ? `${cat.name} (${cat._count.equipment})`
        : cat.name,
    })),
  ];

  return (
    <section
      aria-label="Filter equipment"
      className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-card p-4"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <div className="relative md:col-span-2">
          <Label htmlFor="equipment-search" className="sr-only">
            Search equipment by name or code
          </Label>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <AppIcon icon="withicons-suite:search" size="sm" />
          </span>
          <Input
            id="equipment-search"
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by equipment name or code..."
            className="h-10 rounded-[var(--radius)] pl-9"
          />
        </div>

        <div>
          <Label htmlFor="equipment-category" className="sr-only">
            Filter by category
          </Label>
          <AppSelect
            id="equipment-category"
            value={categoryId || "ALL"}
            onValueChange={(val) =>
              onCategoryChange(val === "ALL" ? "" : val)
            }
            options={categoryOptions}
            placeholder="All categories"
            loading={categoriesLoading}
          />
        </div>

        <div>
          <Label htmlFor="equipment-status" className="sr-only">
            Filter by status
          </Label>
          <AppSelect
            id="equipment-status"
            value={status || "ALL"}
            onValueChange={(val) => onStatusChange(val === "ALL" ? "" : val)}
            options={STATUS_OPTIONS}
            placeholder="All statuses"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-2.5">
          <Switch
            id="equipment-available-only"
            checked={availableOnly}
            onCheckedChange={onAvailableOnlyChange}
          />
          <Label
            htmlFor="equipment-available-only"
            className="cursor-pointer text-xs font-medium text-foreground"
          >
            Show available units only
          </Label>
        </div>

        {hasActiveFilters ? (
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px]"
            >
              Filtered
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-8 rounded-[var(--radius)] px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <AppIcon icon="withicons-suite:close" size="sm" className="mr-1" />
              Reset filters
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}