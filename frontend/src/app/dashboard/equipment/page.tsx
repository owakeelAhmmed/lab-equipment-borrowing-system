"use client";

import { EquipmentCard } from "@/components/equipment/equipment-card";
import { EquipmentFilters } from "@/components/equipment/equipment-filters";
import { EquipmentFormDialog } from "@/components/equipment/equipment-form-dialog";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import { PaginationControls } from "@/components/shared/pagination-controls";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/shared/state-feedback";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api-client";
import { listCategories, listEquipment } from "@/lib/equipment-api";
import { useAuth } from "@/providers/auth-provider";
import type { PaginationMeta } from "@/types/dashboard";
import type {
  EquipmentCategory,
  EquipmentItem,
  EquipmentStatus,
} from "@/types/equipment";
import { useCallback, useEffect, useState } from "react";

const PAGE_LIMIT = 12;

export default function EquipmentCatalogPage() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "STAFF";
  const [formOpen, setFormOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<EquipmentCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      try {
        const data = await listCategories();
        if (active) {
          setCategories(data);
        }
      } catch {
        // Categories filter degrades gracefully if unavailable
      } finally {
        if (active) {
          setCategoriesLoading(false);
        }
      }
    };
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadEquipment = async () => {
      try {
        const result = await listEquipment({
          search: debouncedSearch || undefined,
          categoryId: categoryId || undefined,
          status: (status as EquipmentStatus) || undefined,
          availableOnly: availableOnly || undefined,
          page,
          limit: PAGE_LIMIT,
          sortBy: "name",
          sortOrder: "asc",
        });

        if (!active) return;
        setItems(result.items);
        setPagination(result.pagination);
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError) {
          setError(err.message);
        } else {
          setError("Unable to load laboratory equipment. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadEquipment();
    return () => {
      active = false;
    };
  }, [debouncedSearch, categoryId, status, availableOnly, page, refreshKey]);

  const hasActiveFilters = Boolean(
    searchInput.trim() || categoryId || status || availableOnly,
  );

  const handleReset = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategoryId("");
    setStatus("");
    setAvailableOnly(false);
    setPage(1);
    setLoading(true);
  }, []);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((prev) => prev + 1);
  }, []);

  return (
    <PageContainer>
      <PageHeader
        title="Equipment Catalog"
        description="Browse available laboratory equipment, filter by category or status, and view item details."
        actions={
          canManage ? (
            <Button
              type="button"
              className="rounded-[var(--radius)]"
              onClick={() => setFormOpen(true)}
            >
              Add Equipment
            </Button>
          ) : null
        }
      />

      {canManage ? (
        <EquipmentFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          categories={categories}
          onSaved={handleRetry}
        />
      ) : null}

      <EquipmentFilters
        search={searchInput}
        onSearchChange={(val) => {
          setSearchInput(val);
          setLoading(true);
        }}
        categoryId={categoryId}
        onCategoryChange={(val) => {
          setCategoryId(val);
          setPage(1);
          setLoading(true);
        }}
        status={status}
        onStatusChange={(val) => {
          setStatus(val);
          setPage(1);
          setLoading(true);
        }}
        availableOnly={availableOnly}
        onAvailableOnlyChange={(val) => {
          setAvailableOnly(val);
          setPage(1);
          setLoading(true);
        }}
        categories={categories}
        categoriesLoading={categoriesLoading}
        hasActiveFilters={hasActiveFilters}
        onReset={handleReset}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LoadingState rows={2} />
          <LoadingState rows={2} />
          <LoadingState rows={2} />
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load equipment"
          message={error}
          onRetry={handleRetry}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? "No equipment matches your filters"
              : "No equipment available"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search query or clearing active filters."
              : "Laboratory equipment items will appear here once added to inventory."
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-9 rounded-[var(--radius)] px-4 text-xs font-bold"
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          <p className="text-xs text-muted-foreground">
            Showing {items.length} of {pagination.total} equipment item
            {pagination.total === 1 ? "" : "s"}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <EquipmentCard key={item.id} item={item} />
            ))}
          </div>

          <PaginationControls
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              setLoading(true);
            }}
          />
        </div>
      )}
    </PageContainer>
  );
}
