"use client";

import { FormField } from "@/components/shared/form-field";
import { PageContainer, PageHeader } from "@/components/shared/page-shell";
import { ErrorState, LoadingState } from "@/components/shared/state-feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { uploadProfileImageToCloudinary } from "@/lib/users-api";
import { useAuth } from "@/providers/auth-provider";
import type { AuthenticatedUser } from "@/types";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "U";
}

export default function ProfilePage() {
  const { user, isLoading, refreshSession } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [studentId, setStudentId] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isStudent = user?.role === "STUDENT";

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccessMessage(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError("Please select a JPEG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError("Profile image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadProfileImageToCloudinary(file, (pct) =>
        setUploadProgress(pct),
      );
      await apiFetch<AuthenticatedUser>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          image: uploaded.secureUrl,
          imagePublicId: uploaded.publicId,
        }),
      });
      await refreshSession();
      setSuccessMessage("Profile photo updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to update profile photo.",
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    setError(null);
    setSuccessMessage(null);
    setUploadingPhoto(true);
    try {
      await apiFetch<AuthenticatedUser>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({ image: null, imagePublicId: null }),
      });
      await refreshSession();
      setSuccessMessage("Profile photo removed.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to remove profile photo.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const startEditing = () => {
    setSuccessMessage(null);
    setError(null);
    if (user) {
      setName(user.name ?? "");
      setDepartment(user.department ?? "");
      setStudentId(user.studentId ?? "");
    }
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    setError(null);
    setSuccessMessage(null);
    if (user) {
      setName(user.name ?? "");
      setDepartment(user.department ?? "");
      setStudentId(user.studentId ?? "");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch<AuthenticatedUser>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          department: department.trim() || null,
          studentId: studentId.trim() || null,
        }),
      });
      await refreshSession();
      setEditing(false);
      setSuccessMessage("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <PageContainer>
        <PageHeader title="My Profile" />
        <LoadingState rows={4} />
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer>
        <PageHeader title="My Profile" />
        <ErrorState message="Unable to load your profile." />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="My Profile"
        description="View and update your account details."
        actions={
          !editing ? (
            <Button
              type="button"
              className="rounded-[var(--radius)]"
              onClick={startEditing}
            >
              Edit Profile
            </Button>
          ) : null
        }
      />

      {successMessage ? (
        <Alert className="rounded-[var(--radius-lg)] border-success/30 bg-success/10 text-success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      {error ? <ErrorState message={error} /> : null}

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg font-bold">Profile Photo</CardTitle>
          <CardDescription>
            Upload a JPEG, PNG, or WebP image (max 5 MB).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          {user.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={user.image}
              alt={user.name}
              className="h-16 w-16 rounded-full border border-border object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-primary/10 text-lg font-bold text-primary">
              {getInitials(user.name)}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoSelect}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-[var(--radius)]"
            >
              {uploadingPhoto
                ? `Uploading (${uploadProgress}%)...`
                : user.image
                  ? "Change Photo"
                  : "Upload Photo"}
            </Button>
            {user.image ? (
              <Button
                type="button"
                variant="outline"
                disabled={uploadingPhoto}
                onClick={handleRemovePhoto}
                className="rounded-[var(--radius)]"
              >
                Remove Photo
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg font-bold">Account Details</CardTitle>
          <CardDescription>
            Role and account status are managed by system administrators.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {editing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField id="profile-name" label="Full Name" required>
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 rounded-[var(--radius)]"
                  disabled={saving}
                  required
                />
              </FormField>

              <FormField id="profile-department" label="Department">
                <Input
                  id="profile-department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Electrical Engineering"
                  className="h-10 rounded-[var(--radius)]"
                  disabled={saving}
                />
              </FormField>

              {isStudent ? (
                <FormField id="profile-student-id" label="Student ID">
                  <Input
                    id="profile-student-id"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g., 2023-1-60-001"
                    className="h-10 rounded-[var(--radius)]"
                    disabled={saving}
                  />
                </FormField>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                  type="submit"
                  className="rounded-[var(--radius)]"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-[var(--radius)]"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Full Name</dt>
                <dd className="mt-1 text-sm font-bold">{user.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="mt-1 text-sm font-medium">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Role</dt>
                <dd className="mt-1 text-sm font-bold">{user.role}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Account Status</dt>
                <dd className="mt-1">
                  <StatusBadge
                    status={user.isActive ? "AVAILABLE" : "RETIRED"}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Department</dt>
                <dd className="mt-1 text-sm">
                  {user.department || "Not specified"}
                </dd>
              </div>
              {isStudent ? (
                <div>
                  <dt className="text-xs text-muted-foreground">Student ID</dt>
                  <dd className="mt-1 text-sm">
                    {user.studentId || "Not specified"}
                  </dd>
                </div>
              ) : null}
            </dl>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
