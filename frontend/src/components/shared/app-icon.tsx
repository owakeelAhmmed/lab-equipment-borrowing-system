"use client";

import { Icon, addIcon } from "@iconify/react";
import solarIcons from "@iconify-json/solar/icons.json";
import { cn } from "@/lib/utils";

const BUNDLED_SOLAR_ICONS = [
  "widget-2-linear",
  "test-tube-linear",
  "clipboard-list-linear",
  "clipboard-check-linear",
  "history-linear",
  "box-linear",
  "restart-linear",
  "users-group-rounded-linear",
  "sun-linear",
  "moon-linear",
  "monitor-linear",
  "eye-linear",
  "eye-closed-linear",
  "alt-arrow-left-linear",
  "alt-arrow-right-linear",
  "hamburger-menu-linear",
  "logout-2-linear",
  "user-linear",
  "danger-circle-linear",
  "inbox-linear",
  "check-circle-linear",
  "sort-vertical-linear",
] as const;

let registered = false;

function ensureSolarIconsRegistered() {
  if (registered) return;
  const iconsRecord = solarIcons.icons as Record<
    string,
    { body: string; width?: number; height?: number }
  >;
  for (const name of BUNDLED_SOLAR_ICONS) {
    const data = iconsRecord[name];
    if (data) {
      addIcon(`solar:${name}`, {
        body: data.body,
        width: data.width ?? solarIcons.width ?? 24,
        height: data.height ?? solarIcons.height ?? 24,
      });
    }
  }
  registered = true;
}

ensureSolarIconsRegistered();

export type AppIconSize = "sm" | "md" | "nav" | "lg" | "xl" | number;

const SIZE_MAP: Record<Exclude<AppIconSize, number>, number> = {
  sm: 16, // Buttons (16px)
  md: 18, // Buttons / inline controls (18px)
  nav: 20, // Sidebar navigation (20px)
  lg: 22, // Page headings / cards (22px)
  xl: 24, // Dashboard cards / empty states (24px)
};

interface AppIconProps {
  icon: string;
  size?: AppIconSize;
  className?: string;
  label?: string;
}

export function AppIcon({
  icon,
  size = "md",
  className,
  label,
}: AppIconProps) {
  const px = typeof size === "number" ? size : SIZE_MAP[size];

  return (
    <Icon
      icon={icon}
      width={px}
      height={px}
      className={cn("shrink-0 text-current", className)}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
    />
  );
}
