
interface PreviewEvent {
  title: string;
  slug: string;
}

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

interface PreviewSection {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  order: number;
  content: Record<string, unknown>;
}

interface PreviewTheme {
  template: "CLASSIC";
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: "INTER" | "ROBOTO" | "POPPINS";
}

interface LandingPagePreviewProps {
  event: PreviewEvent;
  sections: PreviewSection[];
  theme: PreviewTheme;
  onClose: () => void;
}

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
          (value) => typeof value === "string" || typeof value === "number",
        )
        .join(" · ");
    }

    return String(item);
  });
}

function PreviewSectionContent({
  section,
  theme,
}: {
  section: PreviewSection;
  theme: PreviewTheme;
}) {
  const content = section.content;
  const items = getItems(content.items);

  const headingClass = "text-2xl font-bold mb-5";
  const cardClass =
    "rounded-xl border border-black/10 bg-white/70 p-5 shadow-sm";

  switch (section.type) {
    case "HERO": {
      const imageUrl = getText(content.imageUrl);

      return (
        <section
          className="relative isolate overflow-hidden px-6 py-24 text-center"
          style={{
            backgroundColor: theme.primaryColor,
            color: "#FFFFFF",
          }}
        >
          {imageUrl && (
            <>
              <img
                src={imageUrl}
                alt=""
                className="absolute inset-0 -z-20 h-full w-full object-cover"
              />
              <div className="absolute inset-0 -z-10 bg-black/55" />
            </>
          )}

          <div className="relative z-10 mx-auto max-w-4xl">
            <p className="mb-4 text-sm font-semibold uppercase tracking-widest opacity-80">
              {section.title}
            </p>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              {getText(content.heading, "Your Event Title")}
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg opacity-90">
              {getText(
                content.subheading,
                "An unforgettable experience awaits.",
              )}
            </p>

            <button
              type="button"
              className="mt-9 rounded-lg bg-white px-7 py-3 font-semibold shadow-sm"
              style={{ color: theme.primaryColor }}
            >
              {getText(content.buttonText, "Register Now")}
            </button>
          </div>
        </section>
      );
    }

    case "ABOUT":
      return (
        <section className="px-6 py-16">
          <div className="mx-auto max-w-4xl">
            <h2 className={headingClass}>{section.title}</h2>
            <p className="whitespace-pre-wrap text-lg leading-8 opacity-80">
              {getText(
                content.description,
                "Event description will appear here.",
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
        <section className="px-6 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className={headingClass}>{section.title}</h2>

            {items.length === 0 ? (
              <p className="opacity-60">
                Content for this section has not been added yet.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {items.map((item, index) => (
                  <div
                    key={`${section.id}-${index}`}
                    className={cardClass}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={{
                          backgroundColor: theme.primaryColor,
                          color: "#FFFFFF",
                        }}
                      >
                        {index + 1}
                      </span>
                      <p className="pt-1 leading-6">{item}</p>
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
        <section className="px-6 py-16">
          <div className="mx-auto max-w-4xl">
            <h2 className={headingClass}>{section.title}</h2>
            <div className={cardClass}>
              <p className="whitespace-pre-wrap leading-7">
                {getText(content.address, "Venue address will appear here.")}
              </p>
            </div>
          </div>
        </section>
      );

    case "CONTACT":
      return (
        <section className="px-6 py-16">
          <div className="mx-auto max-w-4xl">
            <h2 className={headingClass}>{section.title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className={cardClass}>
                <p className="text-sm opacity-60">Email</p>
                <p className="mt-2 font-semibold">
                  {getText(content.email, "Email not provided")}
                </p>
              </div>

              <div className={cardClass}>
                <p className="text-sm opacity-60">Phone</p>
                <p className="mt-2 font-semibold">
                  {getText(content.phone, "Phone not provided")}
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

export default function LandingPagePreview({
  event,
  sections,
  theme,
  onClose,
}: LandingPagePreviewProps) {
  const fontFamily = {
    INTER: "Inter, sans-serif",
    ROBOTO: "Roboto, sans-serif",
    POPPINS: "Poppins, sans-serif",
  }[theme.fontFamily];

  const enabledSections = [...sections]
    .filter((section) => section.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-100">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">
            Landing Page Preview
          </h2>
          <p className="text-xs text-slate-500">
            Previewing: {event.title}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-slate-500 sm:inline">
            Preview only · Changes are not saved automatically
          </span>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Close Preview
          </button>
        </div>
      </header>

      <main
        className="flex-1 overflow-y-auto"
        style={{
          backgroundColor: theme.backgroundColor,
          color: theme.textColor,
          fontFamily,
        }}
      >
        {enabledSections.length === 0 ? (
          <div className="mx-auto max-w-3xl px-6 py-24 text-center">
            <h2 className="text-2xl font-bold">No enabled sections</h2>
            <p className="mt-3 opacity-70">
              Enable at least one section in the editor to preview your landing
              page.
            </p>
          </div>
        ) : (
          enabledSections.map((section) => (
            <PreviewSectionContent
              key={section.id}
              section={section}
              theme={theme}
            />
          ))
        )}

        <footer
          className="px-6 py-8 text-center text-sm"
          style={{
            backgroundColor: theme.primaryColor,
            color: "#FFFFFF",
          }}
        >
          <p className="font-semibold">{event.title}</p>
          <p className="mt-1 opacity-80">Event landing page preview</p>
        </footer>
      </main>
    </div>
  );
}
