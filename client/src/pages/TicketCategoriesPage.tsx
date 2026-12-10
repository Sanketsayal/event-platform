
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../lib/api";

interface TicketCategory {
  id: string;
  eventId: string;
  name: string;
  description: string | null;
  capacity: number;
  registered: number;
  available: number;
  createdAt: string;
  updatedAt: string;
}

interface CategoriesResponse {
  data: TicketCategory[];
}

interface CategoryResponse {
  data: TicketCategory;
}

interface EventResponse {
  data: {
    id: string;
    title: string;
  };
}

interface CategoryForm {
  name: string;
  description: string;
  capacity: string;
}

const emptyForm: CategoryForm = {
  name: "",
  description: "",
  capacity: "100",
};

export default function TicketCategoriesPage() {
  const { eventId } = useParams<{ eventId: string }>();

  const [eventTitle, setEventTitle] = useState("");
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    if (!eventId) {
      setError("Invalid event ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [eventResponse, categoriesResponse] = await Promise.all([
        apiRequest<EventResponse>(`/events/${eventId}`),
        apiRequest<CategoriesResponse>(
          `/events/${eventId}/ticket-categories`,
        ),
      ]);

      setEventTitle(eventResponse.data.title);
      setCategories(categoriesResponse.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load ticket categories.",
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(category: TicketCategory) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description ?? "",
      capacity: String(category.capacity),
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function updateField<K extends keyof CategoryForm>(
    field: K,
    value: CategoryForm[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!eventId) return;

    const capacity = Number(form.capacity);

    if (!Number.isInteger(capacity) || capacity < 1) {
      setError("Capacity must be a positive whole number.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      capacity,
    };

    try {
      if (editingId) {
        await apiRequest<CategoryResponse>(
          `/events/${eventId}/ticket-categories/${editingId}`,
          {
            method: "PATCH",
            body: payload,
          },
        );

        setSuccess("Ticket category updated successfully.");
      } else {
        await apiRequest<CategoryResponse>(
          `/events/${eventId}/ticket-categories`,
          {
            method: "POST",
            body: payload,
          },
        );

        setSuccess("Ticket category created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save ticket category.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category: TicketCategory) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`,
    );

    if (!confirmed || !eventId) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/events/${eventId}/ticket-categories/${category.id}`,
        { method: "DELETE" },
      );

      setSuccess("Ticket category deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete ticket category.",
      );
    }
  }

  const totalCapacity = categories.reduce(
    (total, category) => total + category.capacity,
    0,
  );

  const totalRegistered = categories.reduce(
    (total, category) => total + category.registered,
    0,
  );

  const totalAvailable = categories.reduce(
    (total, category) => total + category.available,
    0,
  );

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        Loading ticket categories...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <Link
          to="/dashboard/events"
          className="text-sm font-medium text-violet-700 hover:text-violet-900"
        >
          &larr; Back to Events
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Ticket Categories
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage ticket types and registration capacity for{" "}
              <span className="font-semibold text-slate-700">
                {eventTitle}
              </span>
              .
            </p>
          </div>

          <button
            onClick={openCreateForm}
            className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
          >
            + Add Category
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Capacity</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalCapacity}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Registered</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalRegistered}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Available</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalAvailable}
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? "Edit Ticket Category" : "Create Ticket Category"}
            </h2>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-sm text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Category name
            </label>
            <input
              required
              minLength={2}
              maxLength={100}
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g. General Admission"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              maxLength={500}
              rows={3}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Describe what this ticket includes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Total capacity
            </label>
            <input
              required
              type="number"
              min="1"
              step="1"
              value={form.capacity}
              onChange={(e) => updateField("capacity", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              Capacity cannot be lower than the number of confirmed
              registrations.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Create Category"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">
            All Ticket Categories
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {categories.length} categor
            {categories.length === 1 ? "y" : "ies"} found
          </p>
        </div>

        {categories.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-800">
              No ticket categories yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add a category to start managing event capacity.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Capacity</th>
                  <th className="px-6 py-3">Registered</th>
                  <th className="px-6 py-3">Available</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {categories.map((category) => (
                  <tr key={category.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">
                        {category.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {category.description || "No description"}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-slate-700">
                      {category.capacity}
                    </td>

                    <td className="px-6 py-4 text-slate-700">
                      {category.registered}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`font-semibold ${
                          category.available === 0
                            ? "text-red-600"
                            : "text-green-700"
                        }`}
                      >
                        {category.available}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <button
                        onClick={() => openEditForm(category)}
                        className="mr-3 font-medium text-violet-700 hover:text-violet-900"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => void handleDelete(category)}
                        className="font-medium text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
