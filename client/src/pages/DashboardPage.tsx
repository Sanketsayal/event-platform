
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../lib/api";

interface DashboardOverview {
  organization: {
    id: string;
    name: string;
    slug: string;
    createdAt: string;
  };
  statistics: {
    totalEvents: number;
    publishedEvents: number;
    draftEvents: number;
    totalRegistrations: number;
  };
}

interface DashboardEvent {
  id: string;
  title: string;
  slug: string;
  startDate: string;
  endDate: string;
  timezone: string;
  venue: string | null;
  isOnline: boolean;
  status: string;
  _count: {
    registrations: number;
  };
}

interface DashboardRegistration {
  id: string;
  fullName: string;
  email: string;
  status: string;
  registeredAt: string;
  event: {
    id: string;
    title: string;
  };
  ticketCategory: {
    name: string;
  } | null;
}

interface DashboardData {
  overview: DashboardOverview | null;
  events: DashboardEvent[];
  registrations: DashboardRegistration[];
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PUBLISHED: "bg-green-50 text-green-700",
    DRAFT: "bg-slate-100 text-slate-600",
    CONFIRMED: "bg-green-50 text-green-700",
    CANCELLED: "bg-red-50 text-red-700",
    PENDING: "bg-amber-50 text-amber-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>({
    overview: null,
    events: [],
    registrations: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [overviewResult, eventsResult, registrationsResult] =
        await Promise.all([
          apiRequest<{ data: DashboardOverview }>("/dashboard/overview"),
          apiRequest<{ data: DashboardEvent[] }>("/dashboard/events"),
          apiRequest<{ data: DashboardRegistration[] }>(
            "/dashboard/recent-registrations"
          ),
        ]);

      setData({
        overview: overviewResult.data,
        events: eventsResult.data,
        registrations: registrationsResult.data,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, refreshKey]);

  const statistics = data.overview?.statistics;

  const statisticCards = [
    {
      label: "Total Events",
      value: statistics?.totalEvents ?? 0,
      description: "All created events",
    },
    {
      label: "Published Events",
      value: statistics?.publishedEvents ?? 0,
      description: "Currently published",
    },
    {
      label: "Registrations",
      value: statistics?.totalRegistrations ?? 0,
      description: "Confirmed participants",
    },
    {
      label: "Draft Events",
      value: statistics?.draftEvents ?? 0,
      description: "Work in progress",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {data.overview
              ? `Welcome to ${data.overview.organization.name}. Here's your event activity.`
              : "Manage your events and track registrations."}
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            to="/dashboard/events"
            className="inline-flex items-center justify-center rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
          >
            + Create Event
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
        >
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            className="text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statisticCards.map((statistic) => (
          <div
            key={statistic.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">
              {statistic.label}
            </p>

            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loading ? "—" : statistic.value}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              {statistic.description}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recent Events
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your recently created events.
            </p>
          </div>

          <Link
            to="/dashboard/events"
            className="text-sm font-semibold text-violet-600 hover:text-violet-700"
          >
            View all events →
          </Link>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading events...
          </p>
        ) : data.events.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-slate-300 px-6 py-10 text-center">
            <h3 className="font-semibold text-slate-800">
              No events created yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Create your first event to get started.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="pb-3 pr-4 font-semibold">Event</th>
                  <th className="pb-3 pr-4 font-semibold">Date</th>
                  <th className="pb-3 pr-4 font-semibold">Registrations</th>
                  <th className="pb-3 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {data.events.slice(0, 5).map((event) => (
                  <tr key={event.id}>
                    <td className="py-4 pr-4">
                      <p className="font-semibold text-slate-800">
                        {event.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {event.isOnline ? "Online event" : event.venue || "Venue not set"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 text-slate-600">
                      {formatDate(event.startDate)}
                    </td>

                    <td className="py-4 pr-4 font-medium text-slate-700">
                      {event._count.registrations}
                    </td>

                    <td className="py-4">
                      <StatusBadge status={event.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Recent Registrations
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Latest participants registered for your events.
          </p>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading registrations...
          </p>
        ) : data.registrations.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-slate-300 px-6 py-10 text-center">
            <h3 className="font-semibold text-slate-800">
              No registrations yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Participant registrations will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="pb-3 pr-4 font-semibold">Participant</th>
                  <th className="pb-3 pr-4 font-semibold">Event</th>
                  <th className="pb-3 pr-4 font-semibold">Ticket</th>
                  <th className="pb-3 pr-4 font-semibold">Registered</th>
                  <th className="pb-3 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {data.registrations.map((registration) => (
                  <tr key={registration.id}>
                    <td className="py-4 pr-4">
                      <p className="font-semibold text-slate-800">
                        {registration.fullName}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {registration.email}
                      </p>
                    </td>

                    <td className="py-4 pr-4 text-slate-600">
                      {registration.event.title}
                    </td>

                    <td className="py-4 pr-4 text-slate-600">
                      {registration.ticketCategory?.name ?? "—"}
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 text-slate-600">
                      {formatDate(registration.registeredAt)}
                    </td>

                    <td className="py-4">
                      <StatusBadge status={registration.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
