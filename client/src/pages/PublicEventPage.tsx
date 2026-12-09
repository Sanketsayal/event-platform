
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

type SectionType =
  | "HERO"
  | "ABOUT"
  | "HIGHLIGHTS"
  | "SCHEDULE"
  | "SPEAKERS"
  | "SPONSORS"
  | "VENUE"
  | "FAQ"
  | "CONTACT";

interface PublicSection {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  order: number;
  content: Record<string, unknown>;
}

interface PublicTheme {
  template: "CLASSIC";
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: "INTER" | "ROBOTO" | "POPPINS";
}

interface PublicEvent {
  title: string;
  description: string | null;
  slug: string;
  startDate: string;
  endDate: string;
  timezone: string;
  venue: string | null;
  isOnline: boolean;
  landingPage: {
    sections: PublicSection[];
    theme: PublicTheme | null;
  };
}

const defaultTheme: PublicTheme = {
  template: "CLASSIC",
  primaryColor: "#2563EB",
  backgroundColor: "#FFFFFF",
  textColor: "#111827",
  fontFamily: "INTER",
};

function getText(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function getItems(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value.map((item) => {
    if (typeof item === "string") return item;

    if (item && typeof item === "object") {
      return Object.values(item as Record<string, unknown>)
        .filter(
          (value) =>
            typeof value === "string" ||
            typeof value === "number"
        )
        .join(" · ");
    }

    return String(item);
  });
}

function formatEventDate(
  date: string,
  timezone: string
): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: timezone,
    }).format(new Date(date));
  } catch {
    return new Date(date).toLocaleString("en-IN");
  }
}

function PublicSectionContent({
  section,
  theme,
  event,
}: {
  section: PublicSection;
  theme: PublicTheme;
  event: PublicEvent;
}) {
  const content = section.content;
  const items = getItems(content.items);

  const headingClass = "mb-6 text-3xl font-bold tracking-tight";

  const cardClass =
    "rounded-2xl border border-black/10 bg-white/70 p-6 shadow-sm";

  switch (section.type) {
    case "HERO":
      return (
        <section
          className="px-6 py-24 text-center md:py-32"
          style={{
            backgroundColor: theme.primaryColor,
            color: "#FFFFFF",
          }}
        >
          <div className="mx-auto max-w-5xl">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] opacity-80">
              {section.title}
            </p>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              {getText(content.heading, event.title)}
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 opacity-90">
              {getText(
                content.subheading,
                event.description ?? "Join us for an unforgettable event."
              )}
            </p>

            <a
              href="#registration"
              className="mt-9 inline-block rounded-xl bg-white px-8 py-3 font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
              style={{ color: theme.primaryColor }}
            >
              {getText(content.buttonText, "Register Now")}
            </a>
          </div>
        </section>
      );

    case "ABOUT":
      return (
        <section className="px-6 py-16 md:py-20">
          <div className="mx-auto max-w-4xl">
            <h2 className={headingClass}>{section.title}</h2>

            <p className="whitespace-pre-wrap text-lg leading-8 opacity-80">
              {getText(
                content.description,
                event.description ?? "More information coming soon."
              )}
            </p>
          </div>
        </section>
      );

    case "HIGHLIGHTS":
    case "SCHEDULE":
    case "SPEAKERS":
    case "SPONSORS":
    case "FAQ":
      return (
        <section className="px-6 py-16 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className={headingClass}>{section.title}</h2>

            {items.length === 0 ? (
              <p className="opacity-60">
                Details for this section will be announced soon.
              </p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {items.map((item, index) => (
                  <div
                    key={`${section.id}-${index}`}
                    className={cardClass}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={{
                          backgroundColor: theme.primaryColor,
                          color: "#FFFFFF",
                        }}
                      >
                        {index + 1}
                      </span>

                      <p className="pt-1 leading-7">{item}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      );

    case "VENUE":
      return (
        <section className="px-6 py-16 md:py-20">
          <div className="mx-auto max-w-4xl">
            <h2 className={headingClass}>{section.title}</h2>

            <div className={cardClass}>
              <p className="whitespace-pre-wrap leading-7">
                {event.isOnline
                  ? "This event will take place online."
                  : getText(content.address, event.venue ?? "Venue details coming soon.")}
              </p>
            </div>
          </div>
        </section>
      );

    case "CONTACT":
      return (
        <section className="px-6 py-16 md:py-20">
          <div className="mx-auto max-w-4xl">
            <h2 className={headingClass}>{section.title}</h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className={cardClass}>
                <p className="text-sm opacity-60">Email</p>
                <p className="mt-2 font-semibold">
                  {getText(content.email, "Not provided")}
                </p>
              </div>

              <div className={cardClass}>
                <p className="text-sm opacity-60">Phone</p>
                <p className="mt-2 font-semibold">
                  {getText(content.phone, "Not provided")}
                </p>
              </div>
            </div>
          </div>
        </section>
      );

    default:
      return null;
  }
}

export default function PublicEventPage() {
  const { slug } = useParams<{ slug: string }>();

  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) {
      setError("Invalid event URL.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchEvent = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/public/events/${encodeURIComponent(slug)}`,
          { signal: controller.signal }
        );

        if (response.status === 404) {
          setError("This event does not exist or is no longer published.");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load this event.");
        }

        const result = await response.json();

        setEvent(result.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchEvent();

    return () => controller.abort();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">Loading event...</p>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <h1 className="text-3xl font-bold text-slate-900">
          Event unavailable
        </h1>

        <p className="mt-3 max-w-md text-slate-600">
          {error || "We couldn't find this event."}
        </p>

        <Link
          to="/"
          className="mt-7 rounded-lg bg-violet-600 px-5 py-3 font-semibold text-white hover:bg-violet-700"
        >
          Go to Home
        </Link>
      </div>
    );
  }

  const theme = event.landingPage.theme ?? defaultTheme;

  const fontFamily = {
    INTER: "Inter, sans-serif",
    ROBOTO: "Roboto, sans-serif",
    POPPINS: "Poppins, sans-serif",
  }[theme.fontFamily];

  const enabledSections = [...event.landingPage.sections]
    .filter((section) => section.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily,
      }}
    >
      <header className="border-b border-black/10 px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <span className="text-lg font-bold tracking-tight">
            {event.title}
          </span>

          <a
            href="#registration"
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            style={{ backgroundColor: theme.primaryColor }}
          >
            Register
          </a>
        </div>
      </header>

      <div className="border-b border-black/10 px-6 py-5">
        <div className="mx-auto grid max-w-5xl gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="opacity-60">Starts</p>
            <p className="mt-1 font-semibold">
              {formatEventDate(event.startDate, event.timezone)}
            </p>
          </div>

          <div>
            <p className="opacity-60">Ends</p>
            <p className="mt-1 font-semibold">
              {formatEventDate(event.endDate, event.timezone)}
            </p>
          </div>

          <div>
            <p className="opacity-60">Location</p>
            <p className="mt-1 font-semibold">
              {event.isOnline ? "Online Event" : event.venue ?? "To be announced"}
            </p>
          </div>
        </div>
      </div>

      <main>
        {enabledSections.map((section) => (
          <PublicSectionContent
            key={section.id}
            section={section}
            theme={theme}
            event={event}
          />
        ))}

        {enabledSections.length === 0 && (
          <div className="px-6 py-24 text-center">
            <h1 className="text-3xl font-bold">{event.title}</h1>
            <p className="mt-4 opacity-70">
              Event information will be available soon.
            </p>
          </div>
        )}

        <section id="registration" className="px-6 py-16 text-center">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-3xl font-bold">Join the Event</h2>
            <p className="mt-4 opacity-70">
              Registration will be available soon.
            </p>
          </div>
        </section>
      </main>

      <footer
        className="px-6 py-8 text-center text-sm"
        style={{
          backgroundColor: theme.primaryColor,
          color: "#FFFFFF",
        }}
      >
        <p className="font-semibold">{event.title}</p>
        <p className="mt-2 opacity-80">
          Powered by EventFlow
        </p>
      </footer>
    </div>
  );
}
