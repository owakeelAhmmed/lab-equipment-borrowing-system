"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { EquipmentForm } from "@/components/equipment/equipment-form";
import { AppIcon } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import { listCategories } from "@/lib/equipment-api";
import type { EquipmentCategory } from "@/types/equipment";

export default function NewEquipmentPage() {
  const [categories, setCategories] = useState<EquipmentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listCategories()
      .then((cats) => {
        if (active) setCategories(cats);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load categories.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "STAFF"]}>
      <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Link
                  href="/dashboard/equipment"
                  className="hover:text-foreground"
                >
                  Equipment Catalog
                </Link>
                <span>/</span>
                <span className="text-foreground">Add Equipment</span>
              </nav>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Add New Equipment
              </h1>
            </div>

            <Link href="/dashboard/equipment">
              <Button variant="outline">
                <AppIcon
                  icon="solar:arrow-left-linear"
                  size={16}
                  className="mr-2"
                />
                Back to Equipment Catalog
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              Loading equipment form...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
              No equipment categories found. Please create a category first.
            </div>
          ) : (
            <EquipmentForm mode="create" categories={categories} />
          )}
      </div>
    </ProtectedRoute>
  );
}
