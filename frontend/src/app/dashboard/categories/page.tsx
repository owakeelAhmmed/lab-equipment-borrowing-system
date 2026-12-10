"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { FormField } from "@/components/shared/form-field";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/shared/state-feedback";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api-client";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "@/lib/equipment-api";
import type { EquipmentCategory } from "@/types/equipment";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<EquipmentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listCategories();
      setCategories(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load categories.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    listCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load categories.",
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMessage(null);

    if (newName.trim().length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }

    setCreating(true);
    try {
      await createCategory({
        name: newName.trim(),
        description: newDescription.trim() || undefined,
      });
      setNewName("");
      setNewDescription("");
      setActionMessage("Category created successfully.");
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to create category.",
      );
    } finally {
      setCreating(false);
    }
  }

  function startEdit(cat: EquipmentCategory) {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditDescription(cat.description ?? "");
    setError(null);
    setActionMessage(null);
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    setActionMessage(null);

    if (editName.trim().length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }

    setSavingEdit(true);
    try {
      await updateCategory(id, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
      });
      setEditingId(null);
      setActionMessage("Category updated successfully.");
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update category.",
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(cat: EquipmentCategory) {
    if (
      !window.confirm(
        `Delete category "${cat.name}"? This is only allowed when no equipment is assigned to it.`,
      )
    ) {
      return;
    }

    setError(null);
    setActionMessage(null);
    setDeletingId(cat.id);
    try {
      await deleteCategory(cat.id);
      setActionMessage(`Category "${cat.name}" deleted.`);
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to delete category.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <PageContainer>
        <PageHeader
          title="Equipment Categories"
          description="Create, edit, and manage laboratory equipment categories."
        />

        {actionMessage ? (
          <Alert className="rounded-[var(--radius-lg)] border-success/30 bg-success/10 text-success">
            <AlertDescription>{actionMessage}</AlertDescription>
          </Alert>
        ) : null}

        {error ? <ErrorState message={error} onRetry={loadCategories} /> : null}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-base font-bold">
                Add New Category
              </CardTitle>
              <CardDescription>
                Create a category before adding equipment items.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <FormField id="cat-name" label="Category Name" required>
                  <Input
                    id="cat-name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Oscilloscopes"
                    disabled={creating}
                    required
                  />
                </FormField>

                <FormField id="cat-desc" label="Description">
                  <Textarea
                    id="cat-desc"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Optional description..."
                    rows={3}
                    disabled={creating}
                  />
                </FormField>

                <Button
                  type="submit"
                  disabled={creating}
                  className="w-full rounded-[var(--radius)]"
                >
                  {creating ? "Creating..." : "Create Category"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base font-bold">
                Existing Categories ({categories.length})
              </CardTitle>
              <CardDescription>
                Categories with assigned equipment cannot be deleted.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <LoadingState rows={4} />
              ) : categories.length === 0 ? (
                <EmptyState
                  title="No categories yet"
                  description="Use the form on the left to create your first equipment category."
                />
              ) : (
                <div className="space-y-3">
                  {categories.map((cat) => {
                    const eqCount = cat._count?.equipment ?? 0;
                    const isEditing = editingId === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className="rounded-[var(--radius)] border border-border p-4"
                      >
                        {isEditing ? (
                          <div className="space-y-3">
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              placeholder="Category name"
                              disabled={savingEdit}
                            />
                            <Textarea
                              value={editDescription}
                              onChange={(e) =>
                                setEditDescription(e.target.value)
                              }
                              placeholder="Description"
                              rows={2}
                              disabled={savingEdit}
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                disabled={savingEdit}
                                onClick={() => handleSaveEdit(cat.id)}
                              >
                                {savingEdit ? "Saving..." : "Save"}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={savingEdit}
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-foreground">
                                  {cat.name}
                                </p>
                                <Badge variant="secondary" className="text-xs">
                                  {eqCount}{" "}
                                  {eqCount === 1 ? "item" : "items"}
                                </Badge>
                              </div>
                              {cat.description ? (
                                <p className="text-sm text-muted-foreground">
                                  {cat.description}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => startEdit(cat)}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={deletingId === cat.id || eqCount > 0}
                                title={
                                  eqCount > 0
                                    ? "Cannot delete category with assigned equipment"
                                    : "Delete category"
                                }
                                onClick={() => handleDelete(cat)}
                              >
                                {deletingId === cat.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </ProtectedRoute>
  );
}
