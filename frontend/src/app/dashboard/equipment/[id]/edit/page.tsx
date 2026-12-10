"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { EquipmentForm } from "@/components/equipment/equipment-form";
import { AppIcon } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import { getEquipmentById, listCategories } from "@/lib/equipment-api";
import type { EquipmentCategory, EquipmentItem } from "@/types/equipment";

export default function EditEquipmentPage() {
  const params = useParams<{ id: string }>();
  const equipmentId = params?.id ?? "";

  const [equipment, setEquipment] = useState<EquipmentItem | null>(null);
  const [categories, setCategories] = useState<EquipmentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!equipmentId) return;
    let active = true;

    Promise.all([getEquipmentById(equipmentId), listCategories()])
      .then(([item, cats]) => {
        if (active) {
          setEquipment(item);
          setCategories(cats);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load equipment details.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [equipmentId]);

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
                {equipment ? (
                  <>
                    <Link
                      href={`/dashboard/equipment/${equipment.id}`}
                      className="hover:text-foreground"
                    >
                      {equipment.name}
                    </Link>
                    <span>/</span>
                  </>
                ) : null}
                <span className="text-foreground">Edit</span>
              </nav>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Edit Equipment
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
              Loading equipment details...
            </div>
          ) : error || !equipment ? (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              {error ?? "Equipment not found."}
            </div>
          ) : (
            <EquipmentForm
              mode="edit"
              categories={categories}
              initialEquipment={equipment}
            />
          )}
      </div>
    </ProtectedRoute>
  );
}
