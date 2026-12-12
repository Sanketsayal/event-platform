
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../auth/AuthContext";

interface OrganizationSettings {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AccountSettings {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  organization: OrganizationSettings;
}

interface SettingsResponse {
  data: AccountSettings;
}

interface UpdateResponse {
  data: OrganizationSettings;
}

interface LogoResponse {
  data: OrganizationSettings;
}

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [account, setAccount] = useState<AccountSettings | null>(null);
  const [organizationName, setOrganizationName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canEdit =
    user?.role === "OWNER" || user?.role === "ADMIN";

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      try {
        const response =
          await apiRequest<SettingsResponse>("/organization/settings");

        if (!cancelled) {
          setAccount(response.data);
          setOrganizationName(response.data.organization.name);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load organization settings.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function handleSaveOrganization(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canEdit) return;

    const name = organizationName.trim();

    if (name.length < 2 || name.length > 100) {
      setError("Organization name must be between 2 and 100 characters.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<UpdateResponse>(
        "/organization/settings",
        {
          method: "PATCH",
          body: { name },
        },
      );

      setAccount((current) =>
        current
          ? {
              ...current,
              organization: {
                ...current.organization,
                ...response.data,
              },
            }
          : current,
      );

      setOrganizationName(response.data.name);

      await refreshUser();

      setSuccess("Organization profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update organization profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoUpload(file: File) {
    if (!canEdit) return;

    setError("");
    setSuccess("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    const formData = new FormData();
    formData.append("image", file);

    setUploading(true);

    try {
      const response = await apiRequest<LogoResponse>(
        "/organization/logo",
        {
          method: "POST",
          body: formData,
        },
      );

      setAccount((current) =>
        current
          ? {
              ...current,
              organization: {
                ...current.organization,
                ...response.data,
              },
            }
          : current,
      );

      setPreviewUrl(null);

      await refreshUser();

      setSuccess("Organization logo updated successfully.");
    } catch (err) {
      setPreviewUrl(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload organization logo.",
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Loading organization settings...
      </div>
    );
  }

  if (!account) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {error || "Unable to load organization settings."}
      </div>
    );
  }

  const organization = account.organization;
  const logoPreview = previewUrl || organization.logoUrl;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage your organization profile, branding, and account information.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Organization profile
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your organization's public identity.
          </p>
        </div>

        <form onSubmit={handleSaveOrganization} className="space-y-5">
          <div>
            <label
              htmlFor="organization-name"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Organization name
            </label>

            <input
              id="organization-name"
              value={organizationName}
              onChange={(event) => setOrganizationName(event.target.value)}
              disabled={!canEdit || saving}
              maxLength={100}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-violet-500 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Organization slug
            </label>

            <input
              value={organization.slug}
              readOnly
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500"
            />

            <p className="mt-1 text-xs text-slate-400">
              The organization slug is permanent and cannot be changed here.
            </p>
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={
                  saving ||
                  organizationName.trim() === organization.name
                }
                className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          )}

          {!canEdit && (
            <p className="text-sm text-slate-500">
              You have view-only access to organization settings.
            </p>
          )}
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Organization branding
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Upload a logo to represent your organization.
          </p>
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Organization logo"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-3xl font-bold text-slate-300">
                {organization.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {canEdit && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (file) {
                      void handleLogoUpload(file);
                    }
                  }}
                />

                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : "Upload logo"}
                </button>

                <p className="text-xs text-slate-500">
                  JPG, PNG, or WebP. Maximum file size: 5 MB.
                </p>
              </>
            )}

            {!canEdit && (
              <p className="text-sm text-slate-500">
                You can view the organization logo but cannot change it.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Account information
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your current account details and organization role.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Full name
            </p>
            <p className="mt-2 text-sm font-medium text-slate-800">
              {account.name}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Email address
            </p>
            <p className="mt-2 break-all text-sm font-medium text-slate-800">
              {account.email}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Organization role
            </p>
            <p className="mt-2 text-sm font-medium text-slate-800">
              {account.role}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Organization
            </p>
            <p className="mt-2 text-sm font-medium text-slate-800">
              {organization.name}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
