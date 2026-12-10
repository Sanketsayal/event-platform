
import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

import LandingPagePreview from "../components/LandingPagePreview";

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

interface LandingPageSection {
  id: string;
  type: SectionType;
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
  fontFamily: "INTER" | "ROBOTO" | "POPPINS";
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

const SECTION_TYPES: SectionType[] = [
  "HERO",
  "ABOUT",
  "HIGHLIGHTS",
  "SCHEDULE",
  "SPEAKERS",
  "SPONSORS",
  "VENUE",
  "FAQ",
  "CONTACT",
];

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function createDefaultSection(
  type: SectionType,
  order: number,
): LandingPageSection {
  const defaults: Record<SectionType, Omit<LandingPageSection, "order">> = {
    HERO: {
      id: "hero",
      type: "HERO",
      title: "Hero Section",
      enabled: true,
      content: {
        heading: "Your Event Title",
        subheading: "An unforgettable experience awaits.",
        buttonText: "Register Now",
        imageUrl: "",
      },
    },
    ABOUT: {
      id: "about",
      type: "ABOUT",
      title: "About the Event",
      enabled: true,
      content: { description: "" },
    },
    HIGHLIGHTS: {
      id: "highlights",
      type: "HIGHLIGHTS",
      title: "Event Highlights",
      enabled: true,
      content: { items: [] },
    },
    SCHEDULE: {
      id: "schedule",
      type: "SCHEDULE",
      title: "Event Schedule",
      enabled: true,
      content: { items: [] },
    },
    SPEAKERS: {
      id: "speakers",
      type: "SPEAKERS",
      title: "Speakers & Guests",
      enabled: true,
      content: { items: [] },
    },
    SPONSORS: {
      id: "sponsors",
      type: "SPONSORS",
      title: "Our Sponsors",
      enabled: true,
      content: { items: [] },
    },
    VENUE: {
      id: "venue",
      type: "VENUE",
      title: "Venue Details",
      enabled: true,
      content: { address: "" },
    },
    FAQ: {
      id: "faq",
      type: "FAQ",
      title: "Frequently Asked Questions",
      enabled: true,
      content: { items: [] },
    },
    CONTACT: {
      id: "contact",
      type: "CONTACT",
      title: "Contact Information",
      enabled: true,
      content: { email: "", phone: "" },
    },
  };

  return {
    ...defaults[type],
    id: `${type.toLowerCase()}-${Date.now()}`,
    order,
  };
}

function getArrayText(value: unknown): string {
  if (!Array.isArray(value)) return "";

  return value
    .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
    .join("\n");
}

export default function LandingPagesPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");

  const [configuration, setConfiguration] =
    useState<LandingPageConfiguration | null>(null);

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingConfiguration, setLoadingConfiguration] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSectionId, setUploadingSectionId] = useState<string | null>(
    null,
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newSectionType, setNewSectionType] = useState<SectionType | "">("");

  const [showPreview, setShowPreview] = useState(false);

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
            err instanceof Error ? err.message : "Unable to load events.",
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
      setSuccess("");

      try {
        const response = await apiRequest<LandingPageResponse>(
          `/events/${selectedEventId}/landing-page`,
        );

        if (!cancelled) {
          setConfiguration(response.data.landingPage);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load landing page configuration.",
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

  const selectedEvent = events.find((event) => event.id === selectedEventId);

  const sortedSections = configuration
    ? [...configuration.sections].sort((a, b) => a.order - b.order)
    : [];

  const availableSectionTypes = SECTION_TYPES.filter(
    (type) => !configuration?.sections.some((section) => section.type === type),
  );

  function updateSection(
    sectionId: string,
    updates: Partial<LandingPageSection>,
  ) {
    setConfiguration((current) => {
      if (!current) return current;

      return {
        ...current,
        sections: current.sections.map((section) =>
          section.id === sectionId ? { ...section, ...updates } : section,
        ),
      };
    });

    setSuccess("");
  }

  function updateContent(sectionId: string, field: string, value: unknown) {
    setConfiguration((current) => {
      if (!current) return current;

      return {
        ...current,
        sections: current.sections.map((section) =>
          section.id === sectionId
            ? {
                ...section,
                content: {
                  ...section.content,
                  [field]: value,
                },
              }
            : section,
        ),
      };
    });

    setSuccess("");
  }

  async function uploadHeroImage(sectionId: string, file: File) {
    if (!selectedEventId) {
      setError("Please select an event first.");
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG, WebP, or GIF image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must not exceed 5 MB.");
      return;
    }

    setUploadingSectionId(sectionId);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(
        `/api/events/${encodeURIComponent(selectedEventId)}/landing-page/image`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        },
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(result?.message || "Image upload failed.");
      }

      const imageUrl = result?.data?.imageUrl;

      if (typeof imageUrl !== "string" || !imageUrl) {
        throw new Error("The server did not return an image URL.");
      }

      updateContent(sectionId, "imageUrl", imageUrl);
      setSuccess("Hero image uploaded. Save the landing page to keep the change.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload image.",
      );
    } finally {
      setUploadingSectionId(null);
    }
  }

  function moveSection(sectionId: string, direction: -1 | 1) {
    if (!configuration) return;

    const sections = [...sortedSections];
    const currentIndex = sections.findIndex(
      (section) => section.id === sectionId,
    );

    const targetIndex = currentIndex + direction;

    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= sections.length) {
      return;
    }

    [sections[currentIndex], sections[targetIndex]] = [
      sections[targetIndex],
      sections[currentIndex],
    ];

    setConfiguration({
      ...configuration,
      sections: sections.map((section, index) => ({
        ...section,
        order: index,
      })),
    });

    setSuccess("");
  }

  function addSection() {
    if (!configuration || !newSectionType) return;

    const newSection = createDefaultSection(
      newSectionType,
      configuration.sections.length,
    );

    setConfiguration({
      ...configuration,
      sections: [...configuration.sections, newSection],
    });

    setNewSectionType("");
    setSuccess("");
  }

  function removeSection(sectionId: string) {
    if (!configuration) return;

    const remainingSections = sortedSections
      .filter((section) => section.id !== sectionId)
      .map((section, index) => ({
        ...section,
        order: index,
      }));

    setConfiguration({
      ...configuration,
      sections: remainingSections,
    });

    setSuccess("");
  }

  function updateTheme(field: keyof LandingPageTheme, value: string) {
    setConfiguration((current) => {
      if (!current) return current;

      return {
        ...current,
        theme: {
          ...current.theme,
          [field]: value,
        },
      };
    });

    setSuccess("");
  }

  async function saveConfiguration() {
    if (!configuration || !selectedEventId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const sections = [...configuration.sections]
        .sort((a, b) => a.order - b.order)
        .map((section, index) => ({
          ...section,
          order: index,
        }));

      await apiRequest(`/events/${selectedEventId}/landing-page`, {
        method: "PUT",
        body: {
          sections,
          theme: configuration.theme,
        },
      });

      setConfiguration({
        ...configuration,
        sections,
      });

      setSuccess("Landing page configuration saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save landing page configuration.",
      );
    } finally {
      setSaving(false);
    }
  }

  function renderSectionFields(section: LandingPageSection) {
    const content = section.content;

    const textField = (label: string, field: string, placeholder: string) => (
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          {label}
        </label>
        <input
          value={String(content[field] ?? "")}
          onChange={(event) =>
            updateContent(section.id, field, event.target.value)
          }
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-violet-500"
        />
      </div>
    );

    const textAreaField = (
      label: string,
      field: string,
      placeholder: string,
    ) => (
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          {label}
        </label>
        <textarea
          rows={4}
          value={String(content[field] ?? "")}
          onChange={(event) =>
            updateContent(section.id, field, event.target.value)
          }
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-violet-500"
        />
      </div>
    );

    const listField = (label: string, field: string, placeholder: string) => (
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          {label}
        </label>
        <textarea
          rows={4}
          value={getArrayText(content[field])}
          onChange={(event) =>
            updateContent(
              section.id,
              field,
              event.target.value
                .split("\n")
                .map((item) => item.trim())
                .filter(Boolean),
            )
          }
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-violet-500"
        />
        <p className="mt-1 text-xs text-slate-400">Enter one item per line.</p>
      </div>
    );

    switch (section.type) {
      case "HERO": {
        const imageUrl = String(content.imageUrl ?? "");

        return (
          <>
            {textField("Main heading", "heading", "Your event title")}
            {textAreaField("Subheading", "subheading", "Describe your event")}
            {textField("Button text", "buttonText", "Register Now")}

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Hero banner image
              </label>

              <p className="mb-3 text-xs text-slate-500">
                Upload a JPG, PNG, WebP, or GIF image. Maximum size: 5 MB.
              </p>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploadingSectionId === section.id}
                onChange={(event) => {
                  const file = event.target.files?.[0];

                  if (file) {
                    void uploadHeroImage(section.id, file);
                  }

                  event.target.value = "";
                }}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-50 file:px-4 file:py-2 file:font-semibold file:text-violet-700 hover:file:bg-violet-100 disabled:opacity-50"
              />

              {uploadingSectionId === section.id && (
                <p className="mt-2 text-sm text-violet-600">
                  Uploading image...
                </p>
              )}

              {imageUrl && (
                <div className="mt-4 max-w-xl">
                  <img
                    src={imageUrl}
                    alt="Hero banner preview"
                    className="max-h-64 w-full rounded-xl border border-slate-200 object-cover"
                  />

                  <button
                    type="button"
                    onClick={() => updateContent(section.id, "imageUrl", "")}
                    className="mt-3 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Remove image
                  </button>
                </div>
              )}
            </div>
          </>
        );
      }

      case "ABOUT":
        return textAreaField(
          "Event description",
          "description",
          "Tell visitors about your event",
        );

      case "HIGHLIGHTS":
        return listField(
          "Highlights",
          "items",
          "Expert speakers\nNetworking\nLearning",
        );

      case "SCHEDULE":
        return listField(
          "Schedule items",
          "items",
          "Opening ceremony\nKeynote session\nNetworking",
        );

      case "SPEAKERS":
        return listField("Speakers", "items", "Speaker name - Designation");

      case "SPONSORS":
        return listField("Sponsors", "items", "Sponsor name");

      case "VENUE":
        return textAreaField(
          "Venue address",
          "address",
          "Enter the event venue address",
        );

      case "FAQ":
        return listField(
          "Frequently asked questions",
          "items",
          "What is the event about?\nHow can I register?",
        );

      case "CONTACT":
        return (
          <>
            {textField("Contact email", "email", "contact@example.com")}
            {textField("Contact phone", "phone", "+91 9876543210")}
          </>
        );

      default:
        return null;
    }
  }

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

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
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
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    configuration.isPublished
                      ? "bg-green-50 text-green-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {configuration.isPublished ? "Published" : "Draft"}
                </span>

                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                >
                  Preview
                </button>
              </div>
            )}
          </div>

          {loadingConfiguration ? (
            <p className="mt-6 text-sm text-slate-500">
              Loading landing page configuration...
            </p>
          ) : configuration ? (
            <div className="mt-6 space-y-8">
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      Landing Page Sections
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {configuration.sections.length} sections configured. Edit
                      their content and control their order.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {sortedSections.map((section, index) => (
                    <div
                      key={section.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">
                              SECTION {index + 1}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                section.enabled
                                  ? "bg-green-50 text-green-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {section.enabled ? "Enabled" : "Disabled"}
                            </span>
                          </div>

                          <input
                            value={section.title}
                            onChange={(event) =>
                              updateSection(section.id, {
                                title: event.target.value,
                              })
                            }
                            className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-800 outline-none focus:border-violet-500"
                            aria-label="Section title"
                          />
                          <p className="mt-1 text-xs text-slate-400">
                            {section.type}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => moveSection(section.id, -1)}
                            disabled={index === 0}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            ↑
                          </button>

                          <button
                            type="button"
                            onClick={() => moveSection(section.id, 1)}
                            disabled={index === sortedSections.length - 1}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            ↓
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateSection(section.id, {
                                enabled: !section.enabled,
                              })
                            }
                            className="rounded-lg border border-violet-200 px-3 py-2 text-sm font-medium text-violet-700 hover:bg-violet-50"
                          >
                            {section.enabled ? "Disable" : "Enable"}
                          </button>

                          <button
                            type="button"
                            onClick={() => removeSection(section.id)}
                            className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4">
                        {renderSectionFields(section)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-4">
                  <h4 className="font-semibold text-slate-800">
                    Add a section
                  </h4>

                  <div className="mt-3 flex flex-wrap gap-3">
                    <select
                      value={newSectionType}
                      onChange={(event) =>
                        setNewSectionType(
                          event.target.value as SectionType | "",
                        )
                      }
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select a section type</option>
                      {availableSectionTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={addSection}
                      disabled={!newSectionType}
                      className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Add Section
                    </button>
                  </div>

                  {availableSectionTypes.length === 0 && (
                    <p className="mt-2 text-xs text-slate-500">
                      All available section types have already been added.
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="font-semibold text-slate-800">
                  Theme & Appearance
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Customize the colors and typography of your landing page.
                </p>

                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Primary Color
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={configuration.theme.primaryColor}
                        onChange={(event) =>
                          updateTheme("primaryColor", event.target.value)
                        }
                        className="h-10 w-14 cursor-pointer"
                      />
                      <span className="text-sm text-slate-600">
                        {configuration.theme.primaryColor}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Background Color
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={configuration.theme.backgroundColor}
                        onChange={(event) =>
                          updateTheme("backgroundColor", event.target.value)
                        }
                        className="h-10 w-14 cursor-pointer"
                      />
                      <span className="text-sm text-slate-600">
                        {configuration.theme.backgroundColor}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Text Color
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={configuration.theme.textColor}
                        onChange={(event) =>
                          updateTheme("textColor", event.target.value)
                        }
                        className="h-10 w-14 cursor-pointer"
                      />
                      <span className="text-sm text-slate-600">
                        {configuration.theme.textColor}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Font Family
                    </label>
                    <select
                      value={configuration.theme.fontFamily}
                      onChange={(event) =>
                        updateTheme("fontFamily", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="INTER">Inter</option>
                      <option value="ROBOTO">Roboto</option>
                      <option value="POPPINS">Poppins</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                <p className="text-xs text-slate-500">
                  Remember to save your changes before leaving this page.
                </p>

                <button
                  type="button"
                  onClick={saveConfiguration}
                  disabled={saving || uploadingSectionId !== null}
                  className="rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Landing Page"}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">
              Landing page configuration could not be displayed.
            </p>
          )}
        </div>
      )}

      {showPreview && configuration && selectedEvent && (
        <LandingPagePreview
          event={selectedEvent}
          sections={configuration.sections}
          theme={configuration.theme}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}
