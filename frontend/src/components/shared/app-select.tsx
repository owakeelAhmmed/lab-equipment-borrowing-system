"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface AppSelectProps {
  id?: string;
  value?: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  emptyText?: string;
  className?: string;
}

export function AppSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  disabled = false,
  loading = false,
  emptyText = "No options available",
  className,
}: AppSelectProps) {
  return (
    <Select
      value={value ?? ""}
      onValueChange={(nextValue) => {
        if (nextValue !== null) {
          onValueChange(nextValue);
        }
      }}
      disabled={disabled || loading}
    >
      <SelectTrigger
        id={id}
        className={cn(
          "h-10 w-full rounded-[var(--radius)] border-input bg-card text-sm text-foreground shadow-none",
          className,
        )}
      >
        <SelectValue placeholder={loading ? "Loading..." : placeholder} />
      </SelectTrigger>
      <SelectContent className="rounded-[var(--radius)] border-border bg-popover text-popover-foreground">
        {options.length === 0 ? (
          <div className="px-3 py-2 text-xs text-muted-foreground">
            {emptyText}
          </div>
        ) : (
          options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
            >
              {opt.label}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}
