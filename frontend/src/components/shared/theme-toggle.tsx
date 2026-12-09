"use client";

import { AppIcon } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="size-9 rounded-[var(--radius)]"
            aria-label="Toggle theme"
          />
        }
      >
        <AppIcon
          icon="withicons-suite:sun"
          size="md"
          className="rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
        />
        <AppIcon
          icon="withicons-suite:moon"
          size="md"
          className="absolute rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="rounded-[var(--radius)]">
        <DropdownMenuItem onClick={() => setTheme("light")}>
          <AppIcon icon="withicons-suite:sun" size="sm" className="mr-2" />
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>
          <AppIcon icon="withicons-suite:moon" size="sm" className="mr-2" />
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>
          <AppIcon icon="withicons-suite:monitor" size="sm" className="mr-2" />
          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
