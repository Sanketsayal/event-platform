import { useEffect, useState, type FormEvent } from "react";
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

type FormFieldType =
  | "TEXT"
  | "TEXTAREA"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "SELECT"
  | "RADIO"
  | "CHECKBOX"
  | "DATE";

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

interface RegistrationAvailability {
  maxRegistrations: number | null;
  registered: number;
  available: number | null;
  opensAt: string | null;
  closesAt: string | null;
  isOpen: boolean;
  message: string | null;
}

interface RegistrationField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  options: unknown;
  position: number;
}

interface TicketCategory {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  registered: number;
  available: number;
}

interface RegistrationDetails {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  startDate: string;
  endDate: string;
  timezone: string;
  venue: string | null;
  isOnline: boolean;
  registrationAvailability: RegistrationAvailability;
  registrationForm: {
    title: string;
    fields: RegistrationField[];
  } | null;
  ticketCategories: TicketCategory[];
}

interface RegistrationSuccess {
  id: string;
  fullName: string;
  email: string;
  status: string;
  registeredAt: string;
  ticketCategory: {
    name: string;
  };
  event: {
    title: string;
    slug: string;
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
          (value) => typeof value === "string" || typeof value === "number",
        )
        .join(" · ");
    }

    return String(item);
  });
}

function getOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value.filter((option): option is string => typeof option === "string");
}

function formatEventDate(date: string, timezone: string): string {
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
  registrationIsOpen,
}: {
  section: PublicSection;
  theme: PublicTheme;
  event: PublicEvent;
  registrationIsOpen: boolean;
}) {
  const content = section.content;
  const items = getItems(content.items);

  const headingClass = "mb-6 text-3xl font-bold tracking-tight";

  const cardClass =
    "rounded-2xl border border-black/10 bg-white/70 p-6 shadow-sm";

  switch (section.type) {
    case "HERO": {
      const imageUrl = getText(content.imageUrl);

      return (
        <section
          className="relative isolate overflow-hidden px-6 py-24 text-center md:py-32"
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

          <div className="relative z-10 mx-auto max-w-5xl">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] opacity-80">
              {section.title}
            </p>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">
              {getText(content.heading, event.title)}
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 opacity-90">
              {getText(
                content.subheading,
                event.description ?? "Join us for an unforgettable event.",
              )}
            </p>

            {registrationIsOpen ? (
              <a
                href="#registration"
                className="mt-9 inline-block rounded-xl bg-white px-8 py-3 font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                style={{ color: theme.primaryColor }}
              >
                {getText(content.buttonText, "Register Now")}
              </a>
            ) : (
              <span className="mt-9 inline-block cursor-not-allowed rounded-xl bg-white/60 px-8 py-3 font-semibold text-slate-600">
                Registration Unavailable
              </span>
            )}
          </div>
        </section>
      );
    }

    case "ABOUT":
      return (
        <section className="px-6 py-16 md:py-20">
          <div className="mx-auto max-w-4xl">
            <h2 className={headingClass}>{section.title}</h2>

            <p className="whitespace-pre-wrap text-lg leading-8 opacity-80">
              {getText(
                content.description,
                event.description ?? "More information coming soon.",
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
                  <div key={`${section.id}-${index}`} className={cardClass}>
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
                  : getText(
                      content.address,
                      event.venue ?? "Venue details coming soon.",
                    )}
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

function RegistrationFieldInput({
  field,
  value,
  onChange,
  primaryColor,
}: {
  field: RegistrationField;
  value: unknown;
  onChange: (value: unknown) => void;
  primaryColor: string;
}) {
  const options = getOptions(field.options);

  const inputClass =
    "mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

  const label = (
    <label className="block text-sm font-semibold text-slate-700">
      {field.label}
      {field.required && <span className="ml-1 text-red-500">*</span>}
    </label>
  );

  switch (field.type) {
    case "TEXT":
    case "EMAIL":
    case "PHONE":
    case "NUMBER":
    case "DATE":
      return (
        <div>
          {label}
          <input
            className={inputClass}
            type={
              {
                TEXT: "text",
                EMAIL: "email",
                PHONE: "tel",
                NUMBER: "number",
                DATE: "date",
              }[field.type]
            }
            value={
              typeof value === "string" || typeof value === "number"
                ? value
                : ""
            }
            onChange={(event) => {
              onChange(
                field.type === "NUMBER" && event.target.value !== ""
                  ? Number(event.target.value)
                  : event.target.value,
              );
            }}
            required={field.required}
          />
        </div>
      );

    case "TEXTAREA":
      return (
        <div>
          {label}
          <textarea
            className={inputClass}
            rows={4}
            value={typeof value === "string" ? value : ""}
            onChange={(event) => onChange(event.target.value)}
            required={field.required}
          />
        </div>
      );

    case "SELECT":
      return (
        <div>
          {label}
          <select
            className={inputClass}
            value={typeof value === "string" ? value : ""}
            onChange={(event) => onChange(event.target.value)}
            required={field.required}
          >
            <option value="">Select an option</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      );

    case "RADIO":
      return (
        <fieldset>
          {label}
          <div className="mt-3 space-y-3">
            {options.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-3 text-sm text-slate-700"
              >
                <input
                  type="radio"
                  name={field.id}
                  value={option}
                  checked={value === option}
                  onChange={() => onChange(option)}
                  required={field.required}
                  style={{ accentColor: primaryColor }}
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
      );

    case "CHECKBOX": {
      const selected = Array.isArray(value)
        ? value.filter((item): item is string => typeof item === "string")
        : [];

      return (
        <fieldset>
          {label}
          <div className="mt-3 space-y-3">
            {options.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-3 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  value={option}
                  checked={selected.includes(option)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...selected, option]
                      : selected.filter((item) => item !== option);

                    onChange(next);
                  }}
                  style={{ accentColor: primaryColor }}
                />
                {option}
              </label>
            ))}
          </div>

          {field.required && selected.length === 0 && (
            <p className="mt-2 text-xs text-slate-500">
              Select at least one option.
            </p>
          )}
        </fieldset>
      );
    }

    default:
      return null;
  }
}

export default function PublicEventPage() {
  const { slug } = useParams<{ slug: string }>();

  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [registrationDetails, setRegistrationDetails] =
    useState<RegistrationDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [ticketCategoryId, setTicketCategoryId] = useState("");
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  const [submitting, setSubmitting] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [registrationSuccess, setRegistrationSuccess] =
    useState<RegistrationSuccess | null>(null);

  useEffect(() => {
    if (!slug) {
      setError("Invalid event URL.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const loadEvent = async () => {
      try {
        setLoading(true);
        setError("");

        const [eventResponse, registrationResponse] = await Promise.all([
          fetch(`/api/public/events/${encodeURIComponent(slug)}`, {
            signal: controller.signal,
          }),
          fetch(`/api/public/events/${encodeURIComponent(slug)}/registration`, {
            signal: controller.signal,
          }),
        ]);

        if (
          eventResponse.status === 404 ||
          registrationResponse.status === 404
        ) {
          setError("This event does not exist or is no longer published.");
          return;
        }

        if (!eventResponse.ok || !registrationResponse.ok) {
          throw new Error("Unable to load this event.");
        }

        const eventResult = await eventResponse.json();
        const registrationResult = await registrationResponse.json();

        setEvent(eventResult.data);
        setRegistrationDetails(registrationResult.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadEvent();

    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    if (!registrationDetails) return;

    const availableCategory = registrationDetails.ticketCategories.find(
      (category) => category.available > 0,
    );

    setTicketCategoryId(availableCategory?.id ?? "");
  }, [registrationDetails]);

  const handleAnswerChange = (fieldId: string, value: unknown) => {
    setAnswers((current) => ({
      ...current,
      [fieldId]: value,
    }));
  };

  const handleRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      !slug ||
      !registrationDetails ||
      !registrationDetails.registrationAvailability.isOpen
    ) {
      return;
    }

    setRegistrationError("");

    const fields = registrationDetails.registrationForm?.fields ?? [];

    const missingCheckboxField = fields.find((field) => {
      if (field.type !== "CHECKBOX" || !field.required) {
        return false;
      }

      const selected = answers[field.id];

      return !Array.isArray(selected) || selected.length === 0;
    });

    if (missingCheckboxField) {
      setRegistrationError(
        `Please select at least one option for "${missingCheckboxField.label}".`,
      );
      return;
    }

    setSubmitting(true);

    try {
      const submittedAnswers: Record<string, unknown> = { ...answers };

      for (const field of fields) {
        const normalizedLabel = field.label.trim().toLowerCase();

        if (
          normalizedLabel === "name" ||
          normalizedLabel.includes("full name")
        ) {
          submittedAnswers[field.id] = fullName;
        }

        if (
          normalizedLabel === "email" ||
          normalizedLabel.includes("email address")
        ) {
          submittedAnswers[field.id] = email;
        }

        if (
          normalizedLabel === "phone" ||
          normalizedLabel.includes("phone number")
        ) {
          if (phone.trim()) {
            submittedAnswers[field.id] = phone;
          }
        }
      }

      const response = await fetch(
        `/api/public/events/${encodeURIComponent(slug)}/registrations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ticketCategoryId,
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim() || undefined,
            answers: submittedAnswers,
          }),
        },
      );

      const responseBody = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          responseBody?.message || "Unable to complete your registration.",
        );
      }

      setRegistrationSuccess(responseBody.data);
    } catch (err) {
      setRegistrationError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-500">Loading event...</p>
      </div>
    );
  }

  if (error || !event || !registrationDetails) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Event unavailable</h1>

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

  const formFields = registrationDetails.registrationForm?.fields ?? [];
  const ticketCategories = registrationDetails.ticketCategories;
  const availability = registrationDetails.registrationAvailability;

  const registrationIsOpen = availability.isOpen;

  const hasAvailableCategory = ticketCategories.some(
    (category) => category.available > 0,
  );

  const canRegister = registrationIsOpen && hasAvailableCategory;

  if (registrationSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
        <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
            ✓
          </div>

          <h1 className="mt-6 text-2xl font-bold text-slate-900">
            Registration successful!
          </h1>

          <p className="mt-3 text-slate-600">
            Thank you, {registrationSuccess.fullName}. Your registration for{" "}
            <strong>{registrationSuccess.event.title}</strong> is confirmed.
          </p>

          <div className="mt-6 rounded-xl bg-slate-50 p-5 text-left text-sm">
            <p className="text-slate-500">Registration ID</p>
            <p className="mt-1 break-all font-semibold text-slate-900">
              {registrationSuccess.id}
            </p>

            <p className="mt-4 text-slate-500">Email</p>
            <p className="mt-1 font-semibold text-slate-900">
              {registrationSuccess.email}
            </p>

            <p className="mt-4 text-slate-500">Ticket category</p>
            <p className="mt-1 font-semibold text-slate-900">
              {registrationSuccess.ticketCategory.name}
            </p>
          </div>

          <p className="mt-6 text-sm text-slate-500">
            Keep your registration ID for future reference.
          </p>
        </div>
      </div>
    );
  }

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

          {canRegister ? (
            <a
              href="#registration"
              className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: theme.primaryColor }}
            >
              Register
            </a>
          ) : (
            <span className="cursor-not-allowed rounded-lg bg-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-500">
              Registration Closed
            </span>
          )}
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
              {event.isOnline
                ? "Online Event"
                : (event.venue ?? "To be announced")}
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
            registrationIsOpen={canRegister}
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

        <section id="registration" className="bg-slate-50 px-6 py-16">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-slate-900">
                {registrationDetails.registrationForm?.title ||
                  "Register for this event"}
              </h2>

              <p className="mt-3 text-slate-600">
                Complete the form below to reserve your place.
              </p>
            </div>

            <div className="mt-7 rounded-xl border border-slate-200 bg-white p-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-semibold text-slate-800">
                  Event registration availability
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    canRegister
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {canRegister ? "Open" : "Unavailable"}
                </span>
              </div>

              <p className="mt-3 text-slate-600">
                {availability.maxRegistrations === null
                  ? `${availability.registered} confirmed registrations. No event-wide limit.`
                  : `${availability.available} of ${availability.maxRegistrations} event places remaining.`}
              </p>

              {availability.opensAt && (
                <p className="mt-2 text-slate-600">
                  Opens:{" "}
                  {formatEventDate(
                    availability.opensAt,
                    registrationDetails.timezone,
                  )}
                </p>
              )}

              {availability.closesAt && (
                <p className="mt-2 text-slate-600">
                  Closes:{" "}
                  {formatEventDate(
                    availability.closesAt,
                    registrationDetails.timezone,
                  )}
                </p>
              )}

              {!registrationIsOpen && availability.message && (
                <p className="mt-3 font-medium text-red-700">
                  {availability.message}
                </p>
              )}

              {registrationIsOpen && !hasAvailableCategory && (
                <p className="mt-3 font-medium text-red-700">
                  All ticket categories are full.
                </p>
              )}
            </div>

            {!canRegister ? (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
                Registration is currently unavailable.
              </div>
            ) : (
              <form
                onSubmit={handleRegistration}
                className="mt-6 space-y-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Participant details
                  </h3>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Full name <span className="text-red-500">*</span>
                      </label>

                      <input
                        className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        minLength={2}
                        maxLength={150}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Email address <span className="text-red-500">*</span>
                      </label>

                      <input
                        className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        maxLength={255}
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-semibold text-slate-700">
                        Phone number
                      </label>

                      <input
                        className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                        type="tel"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        maxLength={30}
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-7">
                  <h3 className="text-lg font-bold text-slate-900">
                    Select your ticket
                  </h3>

                  <div className="mt-4 space-y-3">
                    {ticketCategories.map((category) => (
                      <label
                        key={category.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                          ticketCategoryId === category.id
                            ? "border-violet-500 bg-violet-50"
                            : "border-slate-200 hover:border-slate-300"
                        } ${
                          category.available === 0
                            ? "cursor-not-allowed opacity-50"
                            : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name="ticketCategory"
                          value={category.id}
                          checked={ticketCategoryId === category.id}
                          onChange={() => setTicketCategoryId(category.id)}
                          disabled={category.available === 0}
                          required
                          className="mt-1"
                        />

                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-slate-900">
                            {category.name}
                          </span>

                          {category.description && (
                            <span className="mt-1 block text-sm text-slate-600">
                              {category.description}
                            </span>
                          )}

                          <span className="mt-2 block text-xs text-slate-500">
                            {category.available > 0
                              ? `${category.available} of ${category.capacity} available`
                              : "Sold out"}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {formFields.length > 0 && (
                  <div className="border-t border-slate-200 pt-7">
                    <h3 className="text-lg font-bold text-slate-900">
                      Additional information
                    </h3>

                    <div className="mt-5 space-y-6">
                      {formFields
                        .filter((field) => {
                          const label = field.label.trim().toLowerCase();

                          return (
                            label !== "name" &&
                            !label.includes("full name") &&
                            label !== "email" &&
                            !label.includes("email address") &&
                            label !== "phone" &&
                            !label.includes("phone number")
                          );
                        })
                        .sort((a, b) => a.position - b.position)
                        .map((field) => (
                          <RegistrationFieldInput
                            key={field.id}
                            field={field}
                            value={answers[field.id]}
                            onChange={(value) =>
                              handleAnswerChange(field.id, value)
                            }
                            primaryColor={theme.primaryColor}
                          />
                        ))}
                    </div>
                  </div>
                )}

                {registrationError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {registrationError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !ticketCategoryId || !canRegister}
                  className="w-full rounded-xl px-6 py-3.5 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  {submitting
                    ? "Submitting registration..."
                    : "Complete Registration"}
                </button>

                <p className="text-center text-xs text-slate-500">
                  By registering, you confirm that the information provided is
                  accurate.
                </p>
              </form>
            )}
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
        <p className="mt-2 opacity-80">Powered by EventFlow</p>
      </footer>
    </div>
  );
}
