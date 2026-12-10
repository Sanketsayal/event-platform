import { Fragment, useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

type RegistrationStatus = "CONFIRMED" | "CANCELLED";

interface EventItem {
  id: string;
  title: string;
}

interface TicketCategory {
  id: string;
  eventId: string;
  name: string;
}

interface RegistrationAnswer {
  id: string;
  value: unknown;
  field: {
    id: string;
    label: string;
    type: string;
    position: number;
  };
}

interface Registration {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: RegistrationStatus;
  registeredAt: string;
  updatedAt: string;
  event: {
    id: string;
    title: string;
    slug: string;
  };
  ticketCategory: {
    id: string;
    name: string;
  };
  answers: RegistrationAnswer[];
}

interface RegistrationsResponse {
  data: Registration[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface EventsResponse {
  data: {
    events: EventItem[];
  };
}

interface CategoriesResponse {
  data: TicketCategory[];
}

interface CancelRegistrationResponse {
  message: string;
  data: {
    id: string;
    status: RegistrationStatus;
  };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatAnswer(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (Array.isArray(value)) {
    return value.map(String).join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

function StatusBadge({ status }: { status: RegistrationStatus }) {
  const styles: Record<RegistrationStatus, string> = {
    CONFIRMED: "bg-green-50 text-green-700",
    CANCELLED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<TicketCategory[]>([]);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [eventId, setEventId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadFilters() {
      try {
        const response = await apiRequest<EventsResponse>("/events");
        const loadedEvents = response.data.events;

        if (!active) return;

        setEvents(loadedEvents);

        const categoryResponses = await Promise.all(
          loadedEvents.map((event) =>
            apiRequest<CategoriesResponse>(
              `/events/${event.id}/ticket-categories`,
            ),
          ),
        );

        if (active) {
          setCategories(categoryResponses.flatMap((result) => result.data));
        }
      } catch (err) {
        if (active) {
          setEventsError(
            err instanceof Error ? err.message : "Unable to load filters.",
          );
        }
      }
    }

    void loadFilters();

    return () => {
      active = false;
    };
  }, []);

  const buildQuery = useCallback(
    (includePagination: boolean) => {
      const params = new URLSearchParams();

      if (includePagination) {
        params.set("page", String(page));
        params.set("limit", "10");
      }

      if (search) params.set("search", search);
      if (eventId) params.set("eventId", eventId);
      if (categoryId) params.set("categoryId", categoryId);
      if (status) params.set("status", status);
      if (fromDate) params.set("fromDate", fromDate);
      if (toDate) params.set("toDate", toDate);

      return params.toString();
    },
    [page, search, eventId, categoryId, status, fromDate, toDate],
  );

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<RegistrationsResponse>(
        `/registrations?${buildQuery(true)}`,
      );

      setRegistrations(response.data);
      setTotal(response.pagination.total);
      setTotalPages(response.pagination.totalPages);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load registrations.",
      );
      setRegistrations([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  async function handleExport() {
    setExporting(true);
    setActionError("");

    try {
      const query = buildQuery(false);

      const response = await fetch(`/api/registrations/export?${query}`, {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.message || "Unable to export registrations.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `registrations-${new Date().toISOString().slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to export registrations.",
      );
    } finally {
      setExporting(false);
    }
  }

  async function handleCancelRegistration(registration: Registration) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel the registration for ${registration.fullName}?`,
    );

    if (!confirmed) return;

    setCancellingId(registration.id);
    setActionError("");
    setActionMessage("");

    try {
      const response = await apiRequest<CancelRegistrationResponse>(
        `/registrations/${registration.id}/cancel`,
        { method: "PATCH" },
      );

      setActionMessage(response.message);
      setExpandedId(null);
      await loadRegistrations();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to cancel registration.",
      );
    } finally {
      setCancellingId(null);
    }
  }

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (fromDate && toDate && fromDate > toDate) {
      setError("Start date cannot be after end date.");
      return;
    }

    setPage(1);
    setSearch(searchInput.trim());
    setExpandedId(null);
    setActionError("");
    setActionMessage("");
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setEventId("");
    setCategoryId("");
    setStatus("");
    setFromDate("");
    setToDate("");
    setPage(1);
    setExpandedId(null);
    setError("");
    setActionError("");
    setActionMessage("");
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Registrations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View, search and manage participants registered for your events.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadRegistrations()}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting}
            className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Matching Registrations
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "-" : total}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Based on current filters
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Events Available</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {events.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Events in your organization
          </p>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
          <button
            type="button"
            onClick={() => void loadRegistrations()}
            className="ml-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {actionMessage && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          {actionMessage}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {eventsError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Event filters could not be loaded: {eventsError}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Search and filters</h2>

        <form
          onSubmit={applySearch}
          className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          <div className="xl:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Search name, email or phone
            </label>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Enter participant name, email or phone"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Event
            </label>
            <select
              value={eventId}
              onChange={(e) => {
                setEventId(e.target.value);
                setCategoryId("");
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">All events</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Ticket category
            </label>
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">All categories</option>
              {categories
                .filter((category) => !eventId || category.eventId === eventId)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Registration status
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">All statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Registered from
            </label>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Registered until
            </label>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-end gap-3 md:col-span-2 xl:col-span-3">
            <button
              type="submit"
              className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Search
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">All Registrations</h2>
            <p className="mt-1 text-sm text-slate-500">
              {total} registration{total === 1 ? "" : "s"} found
            </p>
          </div>
          <p className="text-xs text-slate-400">
            Select a participant to view details
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading registrations...
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="font-semibold text-slate-800">
              No registrations found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Participant</th>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-6 py-3">Ticket</th>
                  <th className="px-6 py-3">Registered</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((registration) => (
                  <Fragment key={registration.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">
                          {registration.fullName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {registration.email}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {registration.phone || "No phone"}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {registration.event.title}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {registration.ticketCategory.name}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {formatDate(registration.registeredAt)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={registration.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId((current) =>
                              current === registration.id
                                ? null
                                : registration.id,
                            )
                          }
                          className="font-semibold text-violet-700 hover:text-violet-900"
                        >
                          {expandedId === registration.id ? "Hide" : "View"}
                        </button>
                      </td>
                    </tr>

                    {expandedId === registration.id && (
                      <tr>
                        <td colSpan={6} className="bg-slate-50 px-6 py-5">
                          <div className="grid gap-6 lg:grid-cols-2">
                            <div>
                              <h3 className="font-semibold text-slate-900">
                                Participant Details
                              </h3>
                              <dl className="mt-3 space-y-3 text-sm">
                                <div>
                                  <dt className="text-xs font-medium text-slate-500">
                                    Full name
                                  </dt>
                                  <dd className="mt-1 text-slate-800">
                                    {registration.fullName}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-medium text-slate-500">
                                    Email
                                  </dt>
                                  <dd className="mt-1 text-slate-800">
                                    {registration.email}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-medium text-slate-500">
                                    Phone
                                  </dt>
                                  <dd className="mt-1 text-slate-800">
                                    {registration.phone || "Not provided"}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-medium text-slate-500">
                                    Registration ID
                                  </dt>
                                  <dd className="mt-1 break-all font-mono text-xs text-slate-600">
                                    {registration.id}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs font-medium text-slate-500">
                                    Registered on
                                  </dt>
                                  <dd className="mt-1 text-slate-800">
                                    {formatDate(registration.registeredAt)}
                                  </dd>
                                </div>
                              </dl>
                            </div>

                            <div>
                              <h3 className="font-semibold text-slate-900">
                                Custom Form Answers
                              </h3>
                              {registration.answers.length === 0 ? (
                                <p className="mt-3 text-sm text-slate-500">
                                  No additional answers submitted.
                                </p>
                              ) : (
                                <dl className="mt-3 space-y-3">
                                  {[...registration.answers]
                                    .sort(
                                      (a, b) =>
                                        a.field.position - b.field.position,
                                    )
                                    .map((answer) => (
                                      <div key={answer.id}>
                                        <dt className="text-xs font-medium text-slate-500">
                                          {answer.field.label}
                                        </dt>
                                        <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">
                                          {formatAnswer(answer.value)}
                                        </dd>
                                      </div>
                                    ))}
                                </dl>
                              )}
                            </div>
                          </div>

                          {registration.status === "CONFIRMED" && (
                            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                              <div>
                                <p className="text-sm font-semibold text-slate-800">
                                  Cancel this registration?
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Cancelling releases ticket capacity for this
                                  event.
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCancelRegistration(registration)
                                }
                                disabled={cancellingId !== null}
                                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                {cancellingId === registration.id
                                  ? "Cancelling..."
                                  : "Cancel Registration"}
                              </button>
                            </div>
                          )}

                          {registration.status === "CANCELLED" && (
                            <p className="mt-6 border-t border-slate-200 pt-5 text-sm font-medium text-red-700">
                              This registration has been cancelled.
                            </p>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
            <p className="text-sm text-slate-500">
              Page {page} of {totalPages} | {total} total registrations
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setPage((current) => current - 1);
                  setExpandedId(null);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  setPage((current) => current + 1);
                  setExpandedId(null);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
