"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { EquipmentForm } from "@/components/equipment/equipment-form";
import { AppIcon } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiClientError } from "@/lib/api-client";
import { createCategory, listCategories } from "@/lib/equipment-api";
import type { EquipmentCategory } from "@/types/equipment";

export default function NewEquipmentPage() {
  const [categories, setCategories] = useState<EquipmentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showQuickCategory, setShowQuickCategory] = useState(false);
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [creatingCat, setCreatingCat] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const cats = await listCategories();
      setCategories(cats);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load categories.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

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

  async function handleQuickCreateCategory(e: FormEvent) {
    e.preventDefault();
    setCatError(null);

    if (catName.trim().length < 2) {
      setCatError("Category name must be at least 2 characters.");
      return;
    }

    setCreatingCat(true);
    try {
      await createCategory({
        name: catName.trim(),
        description: catDescription.trim() || undefined,
      });
      setCatName("");
      setCatDescription("");
      setShowQuickCategory(false);
      await fetchCategories();
    } catch (err) {
      setCatError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to create category.",
      );
    } finally {
      setCreatingCat(false);
    }
  }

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

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowQuickCategory((prev) => !prev)}
            >
              {showQuickCategory ? "Close Category Form" : "+ Create Category"}
            </Button>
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
        </div>

        {(showQuickCategory || (!loading && !error && categories.length === 0)) ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">
                {categories.length === 0
                  ? "Create Your First Equipment Category"
                  : "Quick Create Category"}
              </CardTitle>
              <CardDescription>
                Create a category here and continue adding equipment immediately.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleQuickCreateCategory}
                className="grid gap-4 sm:grid-cols-3 sm:items-end"
              >
                <div className="space-y-2">
                  <Label htmlFor="quick-cat-name">
                    Category Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="quick-cat-name"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. Oscilloscopes"
                    disabled={creatingCat}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quick-cat-desc">Description</Label>
                  <Input
                    id="quick-cat-desc"
                    value={catDescription}
                    onChange={(e) => setCatDescription(e.target.value)}
                    placeholder="Optional description"
                    disabled={creatingCat}
                  />
                </div>
                <Button type="submit" disabled={creatingCat}>
                  {creatingCat ? "Creating..." : "Create Category"}
                </Button>
              </form>
              {catError ? (
                <p className="mt-2 text-sm text-destructive">{catError}</p>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {loading ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Loading equipment form...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        ) : categories.length > 0 ? (
          <EquipmentForm mode="create" categories={categories} />
        ) : null}
      </div>
    </ProtectedRoute>
  );
}
