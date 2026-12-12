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

interface DashboardAnalytics {
  summary: {
    totalRegistrations: number;
    confirmedRegistrations: number;
    cancelledRegistrations: number;
    totalCapacity: number;
    remainingCapacity: number;
    utilizationPercentage: number;
  };
  registrationTrend: {
    date: string;
    label: string;
    registrations: number;
  }[];
  eventPerformance: {
    id: string;
    title: string;
    status: string;
    confirmedRegistrations: number;
    capacity: number;
    remainingCapacity: number;
    utilizationPercentage: number;
  }[];
  monthlyTrend: {
    date: string;
    label: string;
    registrations: number;
  }[];
  periodComparison: {
    currentPeriodRegistrations: number;
    previousPeriodRegistrations: number;
    growthPercentage: number | null;
  };
  topPerformingEvents: {
    eventId: string;
    title: string;
    registrations: number;
  }[];
}

interface DashboardData {
  overview: DashboardOverview | null;
  events: DashboardEvent[];
  registrations: DashboardRegistration[];
  analytics: DashboardAnalytics | null;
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

function AnalyticsStatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>({
    overview: null,
    events: [],
    registrations: [],
    analytics: null,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        overviewResult,
        eventsResult,
        registrationsResult,
        analyticsResult,
      ] = await Promise.all([
        apiRequest<{ data: DashboardOverview }>("/dashboard/overview"),
        apiRequest<{ data: DashboardEvent[] }>("/dashboard/events"),
        apiRequest<{ data: DashboardRegistration[] }>(
          "/dashboard/recent-registrations",
        ),
        apiRequest<{ data: DashboardAnalytics }>("/dashboard/analytics"),
      ]);

      setData({
        overview: overviewResult.data,
        events: eventsResult.data,
        registrations: registrationsResult.data,
        analytics: analyticsResult.data,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, refreshKey]);

  const statistics = data.overview?.statistics;
  const analytics = data.analytics;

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

  const maxTrendRegistrations = Math.max(
    ...(analytics?.registrationTrend.map((day) => day.registrations) ?? [0]),
    1,
  );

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

      {/* General dashboard statistics */}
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
              {loading ? "-" : statistic.value}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              {statistic.description}
            </p>
          </div>
        ))}
      </section>

      {/* Registration analytics */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Registration Analytics
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Understand participant activity and ticket availability.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AnalyticsStatCard
            label="Total Registrations"
            value={loading ? "-" : (analytics?.summary.totalRegistrations ?? 0)}
            description="Confirmed and cancelled"
          />

          <AnalyticsStatCard
            label="Confirmed"
            value={
              loading ? "-" : (analytics?.summary.confirmedRegistrations ?? 0)
            }
            description="Active participants"
          />

          <AnalyticsStatCard
            label="Cancelled"
            value={
              loading ? "-" : (analytics?.summary.cancelledRegistrations ?? 0)
            }
            description="Cancelled registrations"
          />

          <AnalyticsStatCard
            label="Capacity Utilization"
            value={
              loading
                ? "-"
                : `${analytics?.summary.utilizationPercentage ?? 0}%`
            }
            description="Confirmed registrations against capacity"
          />
        </div>
      </section>

      {/* Registration trend */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Registration Trend
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Confirmed registrations over the last seven days.
          </p>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading registration trend...
          </p>
        ) : !analytics || analytics.registrationTrend.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No registration trend data available.
          </p>
        ) : (
          <div className="mt-8 flex h-52 items-end justify-around gap-3 border-b border-slate-200 px-2">
            {analytics.registrationTrend.map((day) => {
              const height = (day.registrations / maxTrendRegistrations) * 100;

              return (
                <div
                  key={day.date}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-xs font-semibold text-slate-600">
                    {day.registrations}
                  </span>

                  <div className="flex h-36 w-full items-end justify-center">
                    <div
                      className="w-full max-w-12 rounded-t-md bg-violet-500 transition-all"
                      style={{
                        height: `${Math.max(height, day.registrations > 0 ? 4 : 0)}%`,
                      }}
                      title={`${day.registrations} registrations`}
                    />
                  </div>

                  <span className="whitespace-nowrap text-[10px] text-slate-500 sm:text-xs">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 30-day registration insights */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            30-Day Registration Insights
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track registration growth and identify your best-performing events.
          </p>
        </div>

        {/* Period comparison */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Current 30 Days
            </p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loading
                ? "-"
                : (analytics?.periodComparison.currentPeriodRegistrations ?? 0)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Confirmed registrations
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Previous 30 Days
            </p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loading
                ? "-"
                : (analytics?.periodComparison.previousPeriodRegistrations ??
                  0)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Confirmed registrations
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Registration Growth
            </p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {loading
                ? "-"
                : analytics?.periodComparison.growthPercentage === null
                  ? "New"
                  : `${analytics?.periodComparison.growthPercentage ?? 0}%`}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Compared with the previous 30 days
            </p>
          </div>
        </div>

        {/* 30-day trend */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Daily Registration Trend
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Confirmed registrations over the last 30 calendar days.
            </p>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Loading 30-day trend...
            </p>
          ) : !analytics || analytics.monthlyTrend.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No registration trend data available.
            </p>
          ) : (
            <>
              <div className="mt-8 flex h-56 items-end gap-1 overflow-x-auto border-b border-slate-200 px-1">
                {analytics.monthlyTrend.map((day) => {
                  const maxRegistrations = Math.max(
                    ...analytics.monthlyTrend.map((item) => item.registrations),
                    1,
                  );
                  const height = (day.registrations / maxRegistrations) * 100;

                  return (
                    <div
                      key={day.date}
                      className="flex h-full min-w-3 flex-1 flex-col items-center justify-end gap-2"
                      title={`${day.label}: ${day.registrations} registrations`}
                    >
                      <div className="flex h-40 w-full items-end justify-center">
                        <div
                          className="w-full rounded-t-sm bg-violet-500 transition-all"
                          style={{
                            height: `${Math.max(
                              height,
                              day.registrations > 0 ? 4 : 0,
                            )}%`,
                          }}
                        />
                      </div>

                      {(day.date.endsWith("-01") ||
                        day.date.endsWith("-05") ||
                        day.date.endsWith("-10") ||
                        day.date.endsWith("-15") ||
                        day.date.endsWith("-20") ||
                        day.date.endsWith("-25") ||
                        day.date.endsWith("-30")) && (
                        <span className="whitespace-nowrap text-[9px] text-slate-500">
                          {day.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Hover over a bar to see its date and registration count.
              </p>
            </>
          )}
        </div>

        {/* Top performing events */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Top Performing Events
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Events ranked by confirmed registrations in the last 30 days.
            </p>
          </div>

          {loading ? (
            <p className="py-8 text-sm text-slate-500">Loading top events...</p>
          ) : !analytics || analytics.topPerformingEvents.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No confirmed registrations in the last 30 days.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {analytics.topPerformingEvents.map((event, index) => (
                <div
                  key={event.eventId}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-sm font-semibold text-violet-700">
                      {index + 1}
                    </span>
                    <p className="truncate text-sm font-medium text-slate-800">
                      {event.title}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold text-slate-700">
                    {event.registrations}{" "}
                    {event.registrations === 1
                      ? "registration"
                      : "registrations"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Ticket capacity overview */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Ticket Capacity
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Overall ticket availability across your events.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-sm text-slate-500">Loading capacity...</p>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-sm text-slate-500">Total Capacity</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {analytics?.summary.totalCapacity ?? 0}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Confirmed Tickets</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {analytics?.summary.confirmedRegistrations ?? 0}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Remaining Capacity</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {analytics?.summary.remainingCapacity ?? 0}
                </p>
              </div>
            </div>

            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-violet-500 transition-all"
                style={{
                  width: `${Math.min(
                    analytics?.summary.utilizationPercentage ?? 0,
                    100,
                  )}%`,
                }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-500">
              {analytics?.summary.utilizationPercentage ?? 0}% of total ticket
              capacity is currently utilized.
            </p>
          </>
        )}
      </section>

      {/* Event-wise performance */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Event Performance
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Compare confirmed registrations and ticket capacity by event.
          </p>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading event performance...
          </p>
        ) : !analytics || analytics.eventPerformance.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No event performance data available.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="pb-3 pr-4 font-semibold">Event</th>
                  <th className="pb-3 pr-4 font-semibold">Status</th>
                  <th className="pb-3 pr-4 font-semibold">Registrations</th>
                  <th className="pb-3 pr-4 font-semibold">Capacity</th>
                  <th className="pb-3 pr-4 font-semibold">Remaining</th>
                  <th className="pb-3 font-semibold">Utilization</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {analytics.eventPerformance.map((event) => (
                  <tr key={event.id}>
                    <td className="py-4 pr-4 font-semibold text-slate-800">
                      {event.title}
                    </td>

                    <td className="py-4 pr-4">
                      <StatusBadge status={event.status} />
                    </td>

                    <td className="py-4 pr-4 text-slate-600">
                      {event.confirmedRegistrations}
                    </td>

                    <td className="py-4 pr-4 text-slate-600">
                      {event.capacity}
                    </td>

                    <td className="py-4 pr-4 text-slate-600">
                      {event.remainingCapacity}
                    </td>

                    <td className="min-w-32 py-4">
                      <p className="mb-2 text-xs font-semibold text-slate-700">
                        {event.utilizationPercentage}%
                      </p>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-violet-500"
                          style={{
                            width: `${Math.min(
                              event.utilizationPercentage,
                              100,
                            )}%`,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent events */}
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
            View all events -&gt;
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
                        {event.isOnline
                          ? "Online event"
                          : event.venue || "Venue not set"}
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

      {/* Recent registrations */}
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
                      {registration.ticketCategory?.name ?? "-"}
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
