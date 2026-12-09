
import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

interface EventItem {
  id: string;
  title: string;
  slug: string;
}

interface EventsResponse {
  data: {
    events: EventItem[];
  };
}

interface LandingPageSection {
  id: string;
  type: string;
  title: string;
  enabled: boolean;
  order: number;
  content: Record<string, unknown>;
}

interface LandingPageTheme {
  template: "CLASSIC";
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: "INTER" | "ROBOTO" | "POP PINS";
}

interface LandingPageConfiguration {
  id: string | null;
  eventId: string;
  sections: LandingPageSection[];
  theme: LandingPageTheme;
  isPublished: boolean;
  publishedAt: string | null;
}

interface LandingPageResponse {
  data: {
    event: EventItem;
    landingPage: LandingPageConfiguration;
  };
}

export default function LandingPagesPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [configuration, setConfiguration] =
    useState<LandingPageConfiguration | null>(null);

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingConfiguration, setLoadingConfiguration] = useState(false);
  const [error, setError] = useState("");

  // Load organization events
  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      try {
        const response = await apiRequest<EventsResponse>("/events");

        if (!cancelled) {
          setEvents(response.data.events);

          if (response.data.events.length > 0) {
            setSelectedEventId(response.data.events[0].id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load events."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingEvents(false);
        }
      }
    }

    void loadEvents();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load landing page configuration whenever the event changes
  useEffect(() => {
    if (!selectedEventId) {
      setConfiguration(null);
      return;
    }

    let cancelled = false;

    async function loadConfiguration() {
      setLoadingConfiguration(true);
      setConfiguration(null);
      setError("");

      try {
        const response = await apiRequest<LandingPageResponse>(
          `/events/${selectedEventId}/landing-page`
        );

        if (!cancelled) {
          setConfiguration(response.data.landingPage);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load landing page configuration."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingConfiguration(false);
        }
      }
    }

    void loadConfiguration();

    return () => {
      cancelled = true;
    };
  }, [selectedEventId]);

  const selectedEvent = events.find(
    (event) => event.id === selectedEventId
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Landing Page Builder
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Customize the public landing page for your events.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <label
          htmlFor="event-select"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Select an event
        </label>

        {loadingEvents ? (
          <p className="text-sm text-slate-500">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-slate-500">
            No events found. Create an event before building its landing page.
          </p>
        ) : (
          <select
            id="event-select"
            value={selectedEventId}
            onChange={(event) => setSelectedEventId(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 md:max-w-xl"
          >
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {selectedEvent && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {selectedEvent.title}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Event slug: {selectedEvent.slug}
              </p>
            </div>

            {configuration && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  configuration.isPublished
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {configuration.isPublished ? "Published" : "Draft"}
              </span>
            )}
          </div>

          {loadingConfiguration ? (
            <p className="mt-6 text-sm text-slate-500">
              Loading landing page configuration...
            </p>
          ) : configuration ? (
            <div className="mt-6 space-y-5">
              <div>
                <h3 className="font-semibold text-slate-800">
                  Landing Page Sections
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {configuration.sections.length} sections configured
                </p>
              </div>

              <div className="space-y-3">
                {[...configuration.sections]
                  .sort((a, b) => a.order - b.order)
                  .map((section) => (
                    <div
                      key={section.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4"
                    >
                      <div>
                        <p className="font-medium text-slate-800">
                          {section.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {section.type} · Order {section.order + 1}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          section.enabled
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {section.enabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                  ))}
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="font-semibold text-slate-800">
                  Current Appearance
                </h3>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-500">Template</p>
                    <p className="mt-1 font-medium text-slate-800">
                      {configuration.theme.template}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Primary Color</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className="h-5 w-5 rounded border"
                        style={{
                          backgroundColor:
                            configuration.theme.primaryColor,
                        }}
                      />
                      <span className="text-sm font-medium text-slate-800">
                        {configuration.theme.primaryColor}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Background Color</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className="h-5 w-5 rounded border"
                        style={{
                          backgroundColor:
                            configuration.theme.backgroundColor,
                        }}
                      />
                      <span className="text-sm font-medium text-slate-800">
                        {configuration.theme.backgroundColor}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Font Family</p>
                    <p className="mt-1 font-medium text-slate-800">
                      {configuration.theme.fontFamily}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">
              Landing page configuration could not be displayed.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
