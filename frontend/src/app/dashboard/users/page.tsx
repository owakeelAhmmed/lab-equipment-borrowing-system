"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { AppSelect } from "@/components/shared/app-select";
import { FormField } from "@/components/shared/form-field";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import { PasswordInput } from "@/components/shared/password-input";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/shared/state-feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiClientError } from "@/lib/api-client";
import { createUser, listUsers, updateUser } from "@/lib/users-api";
import type { AuthenticatedUser, UserRole } from "@/types";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

const ROLE_OPTIONS = [
  { value: "STUDENT", label: "Student" },
  { value: "STAFF", label: "Staff" },
  { value: "ADMIN", label: "Admin" },
];

export default function UsersManagementPage() {
  const [users, setUsers] = useState<AuthenticatedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [cName, setCName] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPassword, setCPassword] = useState("");
  const [cRole, setCRole] = useState<UserRole>("STAFF");
  const [cDepartment, setCDepartment] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit dialog
  const [editingUser, setEditingUser] = useState<AuthenticatedUser | null>(null);
  const [eRole, setERole] = useState<UserRole>("STUDENT");
  const [eActive, setEActive] = useState("true");
  const [eDepartment, setEDepartment] = useState("");
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listUsers();
      setUsers(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load users.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    listUsers()
      .then((data) => {
        if (active) setUsers(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load users.",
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

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" ? u.isActive : !u.isActive);
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (cName.trim().length < 2 || !cEmail.trim() || cPassword.length < 8) {
      setCreateError(
        "Name (2+ chars), valid email, and password (8+ chars) are required.",
      );
      return;
    }

    setCreating(true);
    try {
      const created = await createUser({
        name: cName.trim(),
        email: cEmail.trim(),
        password: cPassword,
        role: cRole,
        department: cDepartment.trim() || null,
      });
      setUsers((prev) => [created, ...prev]);
      setCreateOpen(false);
      setCName("");
      setCEmail("");
      setCPassword("");
      setCDepartment("");
      setCRole("STAFF");
    } catch (err) {
      setCreateError(
        err instanceof ApiClientError ? err.message : "Failed to create user.",
      );
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (u: AuthenticatedUser) => {
    setEditingUser(u);
    setERole(u.role);
    setEActive(u.isActive ? "true" : "false");
    setEDepartment(u.department ?? "");
    setEditError(null);
  };

  const handleEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    setEditError(null);
    try {
      const updated = await updateUser(editingUser.id, {
        role: eRole,
        isActive: eActive === "true",
        department: eDepartment.trim() || null,
      });
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)),
      );
      setEditingUser(null);
    } catch (err) {
      setEditError(
        err instanceof ApiClientError ? err.message : "Failed to update user.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["ADMIN"]}>
      <PageContainer>
        <PageHeader
          title="Users & Roles"
          description="Manage registered users, assign Staff/Admin roles, and control account access."
          actions={
            <Button
              type="button"
              className="rounded-[var(--radius)]"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
            >
              Create Staff / User
            </Button>
          }
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 rounded-[var(--radius)]"
          />
          <AppSelect
            value={roleFilter}
            onValueChange={setRoleFilter}
            options={[{ value: "ALL", label: "All Roles" }, ...ROLE_OPTIONS]}
          />
          <AppSelect
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={[
              { value: "ALL", label: "All Statuses" },
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
            ]}
          />
        </div>

        {loading ? <LoadingState rows={5} /> : null}
        {!loading && error ? (
          <ErrorState message={error} onRetry={() => void loadUsers()} />
        ) : null}

        {!loading && !error && filteredUsers.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Try adjusting your search or role filters."
          />
        ) : null}

        {!loading && !error && filteredUsers.length > 0 ? (
          <Card>
            <CardContent className="divide-y divide-border p-0">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-foreground">
                        {u.name}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {u.role}
                      </Badge>
                      <StatusBadge
                        status={u.isActive ? "AVAILABLE" : "RETIRED"}
                      />
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {u.email}
                      {u.department ? ` · ${u.department}` : ""}
                      {u.studentId ? ` · ID: ${u.studentId}` : ""}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-fit shrink-0 rounded-[var(--radius)]"
                    onClick={() => openEdit(u)}
                  >
                    Manage Role / Status
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {/* Create User / Staff Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="rounded-[var(--radius-xl)] sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create Staff / User</DialogTitle>
              <DialogDescription>
                Create a new account with an assigned role.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              {createError ? <ErrorState message={createError} /> : null}
              <FormField id="cu-name" label="Full Name" required>
                <Input
                  id="cu-name"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="h-10 rounded-[var(--radius)]"
                  disabled={creating}
                  required
                />
              </FormField>
              <FormField id="cu-email" label="Email" required>
                <Input
                  id="cu-email"
                  type="email"
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  className="h-10 rounded-[var(--radius)]"
                  disabled={creating}
                  required
                />
              </FormField>
              <FormField id="cu-password" label="Password" required>
                <PasswordInput
                  id="cu-password"
                  value={cPassword}
                  onChange={(e) => setCPassword(e.target.value)}
                  disabled={creating}
                  required
                />
              </FormField>
              <FormField id="cu-role" label="Role" required>
                <AppSelect
                  id="cu-role"
                  value={cRole}
                  onValueChange={(v) => setCRole(v as UserRole)}
                  options={ROLE_OPTIONS}
                  disabled={creating}
                />
              </FormField>
              <FormField id="cu-dept" label="Department">
                <Input
                  id="cu-dept"
                  value={cDepartment}
                  onChange={(e) => setCDepartment(e.target.value)}
                  className="h-10 rounded-[var(--radius)]"
                  disabled={creating}
                />
              </FormField>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-[var(--radius)]"
                  onClick={() => setCreateOpen(false)}
                  disabled={creating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-[var(--radius)]"
                  disabled={creating}
                >
                  {creating ? "Creating..." : "Create User"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit User Role / Status Dialog */}
        <Dialog
          open={Boolean(editingUser)}
          onOpenChange={(open) => {
            if (!open) setEditingUser(null);
          }}
        >
          <DialogContent className="rounded-[var(--radius-xl)] sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Manage User</DialogTitle>
              <DialogDescription>
                {editingUser?.name} ({editingUser?.email})
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEdit} className="space-y-4">
              {editError ? <ErrorState message={editError} /> : null}
              <FormField id="eu-role" label="Role" required>
                <AppSelect
                  id="eu-role"
                  value={eRole}
                  onValueChange={(v) => setERole(v as UserRole)}
                  options={ROLE_OPTIONS}
                  disabled={saving}
                />
              </FormField>
              <FormField id="eu-status" label="Account Status" required>
                <AppSelect
                  id="eu-status"
                  value={eActive}
                  onValueChange={setEActive}
                  options={[
                    { value: "true", label: "Active" },
                    { value: "false", label: "Inactive" },
                  ]}
                  disabled={saving}
                />
              </FormField>
              <FormField id="eu-dept" label="Department">
                <Input
                  id="eu-dept"
                  value={eDepartment}
                  onChange={(e) => setEDepartment(e.target.value)}
                  className="h-10 rounded-[var(--radius)]"
                  disabled={saving}
                />
              </FormField>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-[var(--radius)]"
                  onClick={() => setEditingUser(null)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-[var(--radius)]"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </PageContainer>
    </ProtectedRoute>
  );
}
