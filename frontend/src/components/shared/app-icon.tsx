"use client";

import { Icon, addIcon } from "@iconify/react";
import withiconsSuite from "@iconify-json/withicons-suite/icons.json";
import { cn } from "@/lib/utils";

const COLLECTION_PREFIX = "withicons-suite";
const FALLBACK_ICON_NAME = "alert-circle";

const BUNDLED_WITHICONS = [
  "layout-dashboard",
  "test-tube",
  "flask-conical",
  "clipboard-list",
  "clipboard-check",
  "history",
  "package",
  "rotate-ccw",
  "users-round",
  "sun",
  "moon",
  "monitor",
  "eye",
  "eye-off",
  "chevron-left",
  "chevron-right",
  "chevron-up",
  "chevron-down",
  "chevrons-up-down",
  "menu",
  "log-out",
  "user",
  "alert-circle",
  "inbox",
  "check",
  "check-circle",
  "search",
  "close",
  "layers",
  "server",
  "database",
  "shield-check",
] as const;

export type BundledWithiconName = (typeof BUNDLED_WITHICONS)[number];
export type WithiconId = `${typeof COLLECTION_PREFIX}:${BundledWithiconName}`;

const iconsRecord = withiconsSuite.icons as Record<
  string,
  { body: string; width?: number; height?: number }
>;

const registeredIcons = new Set<string>();

function registerWithicon(rawName: string): string | null {
  const name = rawName.startsWith(`${COLLECTION_PREFIX}:`)
    ? rawName.slice(COLLECTION_PREFIX.length + 1)
    : rawName;

  if (!name || !(name in iconsRecord)) {
    return null;
  }

  const fullId = `${COLLECTION_PREFIX}:${name}`;
  if (!registeredIcons.has(fullId)) {
    const data = iconsRecord[name];
    addIcon(fullId, {
      body: data.body,
      width: data.width ?? withiconsSuite.width ?? 24,
      height: data.height ?? withiconsSuite.height ?? 24,
    });
    registeredIcons.add(fullId);
  }

  return fullId;
}

for (const name of BUNDLED_WITHICONS) {
  registerWithicon(name);
}

export type AppIconSize =
  | "sm"
  | "control"
  | "md"
  | "action"
  | "nav"
  | "lg"
  | "xl"
  | number;

const SIZE_MAP: Record<Exclude<AppIconSize, number>, number> = {
  sm: 16, // Buttons & form controls (16px)
  control: 16, // Form controls (16px)
  md: 18, // Buttons & page actions (18px)
  action: 20, // Page actions (20px)
  nav: 20, // Sidebar navigation (20px)
  lg: 22, // Dashboard cards & headings (22px)
  xl: 24, // Dashboard cards & empty states (24px)
};

export interface AppIconProps {
  icon: WithiconId | string;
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
  const resolvedIcon =
    registerWithicon(icon) ?? `${COLLECTION_PREFIX}:${FALLBACK_ICON_NAME}`;

  return (
    <Icon
      icon={resolvedIcon}
      width={px}
      height={px}
      className={cn("inline-block shrink-0 text-current", className)}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
    />
  );
}
