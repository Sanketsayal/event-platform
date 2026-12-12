import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { apiRequest } from "../lib/api";
import { Link } from "react-router-dom";

type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED";

interface EventItem {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  startDate: string;
  endDate: string;
  timezone: string;
  venue: string | null;
  isOnline: boolean;
  maxRegistrations: number | null;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  registrationsEnabled: boolean;
  status: EventStatus;
  createdAt: string;
}

interface EventsResponse {
  data: {
    events: EventItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

interface EventResponse {
  data: EventItem;
}

interface EventForm {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  timezone: string;
  venue: string;
  isOnline: boolean;
  maxRegistrations: string;
  registrationOpensAt: string;
  registrationClosesAt: string;
  registrationsEnabled: boolean;
}

const emptyForm: EventForm = {
  title: "",
  description: "",
  startDate: "",
  endDate: "",
  timezone: "Asia/Kolkata",
  venue: "",
  isOnline: false,
  maxRegistrations: "",
  registrationOpensAt: "",
  registrationClosesAt: "",
  registrationsEnabled: true,
};

function toDateTimeLocal(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function toOptionalISOString(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function StatusBadge({ status }: { status: EventStatus }) {
  const styles: Record<EventStatus, string> = {
    DRAFT: "bg-amber-50 text-amber-700",
    PUBLISHED: "bg-green-50 text-green-700",
    CANCELLED: "bg-red-50 text-red-700",
    COMPLETED: "bg-slate-100 text-slate-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

interface EventActionsMenuProps {
  event: EventItem;
  publishingId: string | null;
  registrationToggleId: string | null;
  onPublishToggle: (event: EventItem) => void;
  onRegistrationToggle: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

function EventActionsMenu({
  event,
  publishingId,
  registrationToggleId,
  onPublishToggle,
  onRegistrationToggle,
  onEdit,
  onDelete,
}: EventActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
  });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => {
    setOpen(false);
  }, []);

  function toggleMenu() {
    if (open) {
      closeMenu();
      return;
    }

    const rect = buttonRef.current?.getBoundingClientRect();

    if (!rect) return;

    const menuWidth = 224;
    const estimatedMenuHeight = 380;
    const spaceBelow = window.innerHeight - rect.bottom;

    const top =
      spaceBelow >= estimatedMenuHeight + 8
        ? rect.bottom + 8
        : Math.max(8, rect.top - estimatedMenuHeight - 8);

    const left = Math.max(
      8,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8),
    );

    setPosition({ top, left });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: PointerEvent) {
      const target = event.target as Node;

      if (
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        closeMenu();
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", closeMenu);
    window.addEventListener("scroll", closeMenu, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, [open, closeMenu]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Actions for ${event.title}`}
        aria-expanded={open}
        onClick={toggleMenu}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      >
        <span className="text-lg leading-none">⋮</span>
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
            }}
            className="z-[9999] w-56 max-h-[calc(100vh-16px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-2xl"
          >
            {event.status === "PUBLISHED" && (
              <>
                <Link
                  to={`/events/${event.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={closeMenu}
                  className="block rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  View Public Page
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    void onRegistrationToggle(event);
                  }}
                  disabled={registrationToggleId !== null}
                  className={`block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100 disabled:opacity-50 ${
                    event.registrationsEnabled
                      ? "text-red-600"
                      : "text-green-700"
                  }`}
                >
                  {registrationToggleId === event.id
                    ? "Updating registrations..."
                    : event.registrationsEnabled
                      ? "Close Registrations"
                      : "Reopen Registrations"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    void onPublishToggle(event);
                  }}
                  disabled={publishingId !== null}
                  className="block w-full rounded-md px-3 py-2 text-left text-sm text-amber-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  {publishingId === event.id
                    ? "Unpublishing..."
                    : "Unpublish Event"}
                </button>
              </>
            )}

            {event.status === "DRAFT" && (
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  void onPublishToggle(event);
                }}
                disabled={publishingId !== null}
                className="block w-full rounded-md px-3 py-2 text-left text-sm text-green-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {publishingId === event.id ? "Publishing..." : "Publish Event"}
              </button>
            )}

            <div className="my-1 border-t border-slate-100" />

            <Link
              to={`/dashboard/events/${event.id}/registration-form`}
              onClick={closeMenu}
              className="block rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              Registration Form
            </Link>

            <Link
              to={`/dashboard/events/${event.id}/ticket-categories`}
              onClick={closeMenu}
              className="block rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              Ticket Categories
            </Link>

            <button
              type="button"
              onClick={() => {
                closeMenu();
                void onEdit(event);
              }}
              className="block w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
            >
              Edit Event
            </button>

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              onClick={() => {
                closeMenu();
                void onDelete(event);
              }}
              className="block w-full rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            >
              Delete Event
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [registrationToggleId, setRegistrationToggleId] = useState<
    string | null
  >(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<EventsResponse>("/events");
      setEvents(response.data.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function openEditForm(event: EventItem) {
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<EventResponse>(`/events/${event.id}`);
      const item = response.data;

      setEditingId(item.id);
      setForm({
        title: item.title,
        description: item.description ?? "",
        startDate: toDateTimeLocal(item.startDate),
        endDate: toDateTimeLocal(item.endDate),
        timezone: item.timezone,
        venue: item.venue ?? "",
        isOnline: item.isOnline,
        maxRegistrations: item.maxRegistrations?.toString() ?? "",
        registrationOpensAt: toDateTimeLocal(item.registrationOpensAt),
        registrationClosesAt: toDateTimeLocal(item.registrationClosesAt),
        registrationsEnabled: item.registrationsEnabled,
      });
      setShowForm(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event.");
    }
  }

  function updateField<K extends keyof EventForm>(
    field: K,
    value: EventForm[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...form,
      venue: form.isOnline ? undefined : form.venue,
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      maxRegistrations: form.maxRegistrations.trim()
        ? Number(form.maxRegistrations)
        : null,
      registrationOpensAt: toOptionalISOString(form.registrationOpensAt),
      registrationClosesAt: toOptionalISOString(form.registrationClosesAt),
    };

    try {
      if (editingId) {
        await apiRequest(`/events/${editingId}`, {
          method: "PATCH",
          body: payload,
        });
        setSuccess("Event updated successfully.");
      } else {
        await apiRequest("/events", {
          method: "POST",
          body: payload,
        });
        setSuccess("Event created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save event.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishToggle(event: EventItem) {
    const action = event.status === "PUBLISHED" ? "unpublish" : "publish";
    const actionLabel = action === "publish" ? "publish" : "unpublish";

    const confirmed = window.confirm(
      action === "publish"
        ? `Publish "${event.title}"? Its public event page will become accessible.`
        : `Unpublish "${event.title}"? Its public event page will no longer be publicly accessible.`,
    );

    if (!confirmed) return;

    setPublishingId(event.id);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<{ message?: string }>(
        `/events/${event.id}/${action}`,
        { method: "POST" },
      );

      setSuccess(response.message || `Event ${actionLabel}ed successfully.`);

      await loadEvents();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Unable to ${actionLabel} event.`,
      );
    } finally {
      setPublishingId(null);
    }
  }

  async function handleRegistrationToggle(event: EventItem) {
    const nextEnabled = !event.registrationsEnabled;
    const action = nextEnabled ? "reopen" : "close";

    const confirmed = window.confirm(
      nextEnabled
        ? `Reopen registrations for "${event.title}"? Participants will be able to register again if the event is within its registration window and has available capacity.`
        : `Close registrations for "${event.title}"? New participants will no longer be able to register.`,
    );

    if (!confirmed) return;

    setRegistrationToggleId(event.id);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`/events/${event.id}`, {
        method: "PATCH",
        body: {
          registrationsEnabled: nextEnabled,
        },
      });

      setSuccess(
        nextEnabled
          ? "Registrations reopened successfully."
          : "Registrations closed successfully.",
      );

      await loadEvents();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to ${action} registrations.`,
      );
    } finally {
      setRegistrationToggleId(null);
    }
  }

  async function handleDelete(event: EventItem) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${event.title}"?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/events/${event.id}`, { method: "DELETE" });
      setSuccess("Event deleted successfully.");
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete event.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage your organization's events.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
        >
          + Create Event
        </button>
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? "Edit Event" : "Create New Event"}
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
              Event title
            </label>
            <input
              required
              minLength={3}
              maxLength={150}
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500"
              placeholder="e.g. React Developer Conference"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              required
              minLength={10}
              maxLength={5000}
              rows={4}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500"
              placeholder="Describe your event..."
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Start date and time
              </label>
              <input
                required
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => updateField("startDate", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                End date and time
              </label>
              <input
                required
                type="datetime-local"
                value={form.endDate}
                min={form.startDate || undefined}
                onChange={(e) => updateField("endDate", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Timezone
            </label>
            <select
              value={form.timezone}
              onChange={(e) => updateField("timezone", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="Asia/Dubai">Asia/Dubai</option>
              <option value="Europe/London">Europe/London</option>
              <option value="America/New_York">America/New_York</option>
              <option value="UTC">UTC</option>
            </select>
          </div>

          <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <h3 className="font-semibold text-slate-900">
                Registration settings
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Configure registration availability, schedule, and overall event
                capacity.
              </p>
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
              <input
                type="checkbox"
                checked={form.registrationsEnabled}
                onChange={(e) =>
                  updateField("registrationsEnabled", e.target.checked)
                }
                className="mt-1 h-4 w-4 accent-violet-600"
              />
              <span>
                <span className="block text-sm font-medium text-slate-800">
                  Accept registrations
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  Turn this off to prevent new participants from registering.
                  You can change this setting later.
                </span>
              </span>
            </label>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Maximum registrations
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={form.maxRegistrations}
                onChange={(e) =>
                  updateField("maxRegistrations", e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                placeholder="Leave blank for unlimited"
              />
              <p className="mt-1 text-xs text-slate-500">
                Applies across all ticket categories.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Registration opens at
                </label>
                <input
                  type="datetime-local"
                  value={form.registrationOpensAt}
                  onChange={(e) =>
                    updateField("registrationOpensAt", e.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Registration closes at
                </label>
                <input
                  type="datetime-local"
                  value={form.registrationClosesAt}
                  onChange={(e) =>
                    updateField("registrationClosesAt", e.target.value)
                  }
                  min={form.registrationOpensAt || undefined}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isOnline}
              onChange={(e) => updateField("isOnline", e.target.checked)}
              className="h-4 w-4 accent-violet-600"
            />
            This is an online event
          </label>

          {!form.isOnline && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Venue
              </label>
              <input
                required
                value={form.venue}
                onChange={(e) => updateField("venue", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500"
                placeholder="Event venue"
              />
            </div>
          )}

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
                  : "Create Event"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-visible rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">All Events</h2>
          <p className="mt-1 text-sm text-slate-500">
            {events.length} event{events.length === 1 ? "" : "s"} found
          </p>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Loading events...
          </p>
        ) : events.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-800">No events yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Create your first event to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Venue</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">
                        {event.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {event.slug}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {new Date(event.startDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    <td className="px-6 py-4 text-slate-600">
                      {event.isOnline ? "Online" : event.venue || "—"}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex flex-col items-start gap-2">
                        <StatusBadge status={event.status} />

                        {event.status === "PUBLISHED" && (
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              event.registrationsEnabled
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            Registrations{" "}
                            {event.registrationsEnabled ? "Open" : "Closed"}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <EventActionsMenu
                        event={event}
                        publishingId={publishingId}
                        registrationToggleId={registrationToggleId}
                        onPublishToggle={handlePublishToggle}
                        onRegistrationToggle={handleRegistrationToggle}
                        onEdit={openEditForm}
                        onDelete={handleDelete}
                      />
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
