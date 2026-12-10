
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../lib/api";

type FieldType =
  | "TEXT"
  | "TEXTAREA"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "SELECT"
  | "RADIO"
  | "CHECKBOX"
  | "DATE";

interface FormField {
  id?: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[] | null;
  position: number;
}

interface RegistrationForm {
  id: string;
  eventId: string;
  title: string;
  fields: FormField[];
}

interface FormResponse {
  data: RegistrationForm;
}

interface EventResponse {
  data: {
    id: string;
    title: string;
  };
}

const fieldTypes: { value: FieldType; label: string }[] = [
  { value: "TEXT", label: "Short Text" },
  { value: "TEXTAREA", label: "Long Text" },
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone Number" },
  { value: "NUMBER", label: "Number" },
  { value: "SELECT", label: "Dropdown" },
  { value: "RADIO", label: "Radio Buttons" },
  { value: "CHECKBOX", label: "Checkboxes" },
  { value: "DATE", label: "Date" },
];

const choiceTypes: FieldType[] = ["SELECT", "RADIO", "CHECKBOX"];

function createField(type: FieldType, position: number): FormField {
  return {
    label: "",
    type,
    required: false,
    options: choiceTypes.includes(type)
      ? ["Option 1", "Option 2"]
      : undefined,
    position,
  };
}

function getPreviewInputType(type: FieldType): string {
  switch (type) {
    case "EMAIL":
      return "email";
    case "PHONE":
      return "tel";
    case "NUMBER":
      return "number";
    case "DATE":
      return "date";
    default:
      return "text";
  }
}

function RegistrationFieldPreview({
  field,
  index,
}: {
  field: FormField;
  index: number;
}) {
  const label = field.label.trim() || `Untitled field ${index + 1}`;
  const options = (field.options ?? [])
    .map((option) => option.trim())
    .filter(Boolean);

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-violet-500";

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-800">
        {label}
        {field.required && (
          <span className="ml-1 text-red-600" aria-label="Required">
            *
          </span>
        )}
      </label>

      {field.type === "TEXTAREA" && (
        <textarea
          rows={4}
          disabled
          placeholder="Your answer"
          className={inputClass}
        />
      )}

      {["TEXT", "EMAIL", "PHONE", "NUMBER", "DATE"].includes(field.type) && (
        <input
          type={getPreviewInputType(field.type)}
          disabled
          placeholder="Your answer"
          className={inputClass}
        />
      )}

      {field.type === "SELECT" && (
        <select disabled className={inputClass} defaultValue="">
          <option value="" disabled>
            Select an option
          </option>
          {options.map((option, optionIndex) => (
            <option key={`${option}-${optionIndex}`} value={option}>
              {option}
            </option>
          ))}
        </select>
      )}

      {(field.type === "RADIO" || field.type === "CHECKBOX") && (
        <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
          {options.length === 0 ? (
            <p className="text-sm text-slate-400">
              Add options in the field editor.
            </p>
          ) : (
            options.map((option, optionIndex) => (
              <label
                key={`${option}-${optionIndex}`}
                className="flex items-center gap-2 text-sm text-slate-700"
              >
                <input
                  type={field.type === "RADIO" ? "radio" : "checkbox"}
                  name={`preview-field-${index}`}
                  disabled
                  className="h-4 w-4 accent-violet-600"
                />
                {option}
              </label>
            ))
          )}
        </div>
      )}

      <p className="text-xs text-slate-400">
        {field.required ? "Required field" : "Optional field"}
      </p>
    </div>
  );
}

export default function RegistrationFormPage() {
  const { eventId } = useParams<{ eventId: string }>();

  const [eventTitle, setEventTitle] = useState("");
  const [formTitle, setFormTitle] = useState("Registration Form");
  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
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
      const [eventResponse, formResponse] = await Promise.all([
        apiRequest<EventResponse>(`/events/${eventId}`),
        apiRequest<FormResponse>(`/events/${eventId}/registration-form`),
      ]);

      setEventTitle(eventResponse.data.title);
      setFormTitle(formResponse.data.title);
      setFields(
        formResponse.data.fields.map((field) => ({
          ...field,
          options: field.options ?? undefined,
        })),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load registration form.",
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function updateField(index: number, updates: Partial<FormField>) {
    setFields((current) =>
      current.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...updates } : field,
      ),
    );
    setError("");
    setSuccess("");
  }

  function addField(type: FieldType) {
    setFields((current) => [
      ...current,
      createField(type, current.length),
    ]);
    setSuccess("");
    setError("");
  }

  function removeField(index: number) {
    setFields((current) =>
      current
        .filter((_, fieldIndex) => fieldIndex !== index)
        .map((field, position) => ({ ...field, position })),
    );
    setSuccess("");
    setError("");
  }

  function moveField(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= fields.length) return;

    setFields((current) => {
      const updated = [...current];

      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];

      return updated.map((field, position) => ({
        ...field,
        position,
      }));
    });

    setSuccess("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!eventId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      title: formTitle,
      fields: fields.map((field) => ({
        label: field.label.trim(),
        type: field.type,
        required: field.required,
        ...(choiceTypes.includes(field.type)
          ? {
              options: (field.options ?? [])
                .map((option) => option.trim())
                .filter(Boolean),
            }
          : {}),
      })),
    };

    try {
      const response = await apiRequest<FormResponse>(
        `/events/${eventId}/registration-form`,
        {
          method: "PUT",
          body: payload,
        },
      );

      setFormTitle(response.data.title);
      setFields(
        response.data.fields.map((field) => ({
          ...field,
          options: field.options ?? undefined,
        })),
      );
      setSuccess("Registration form saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save registration form.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        Loading registration form...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          to="/dashboard/events"
          className="text-sm font-medium text-violet-700 hover:text-violet-900"
        >
          &lt;- Back to Events
        </Link>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Registration Form Builder
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Configure the information participants must provide for{" "}
          <span className="font-semibold text-slate-700">{eventTitle}</span>.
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

      <form onSubmit={handleSave} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Form Settings
          </h2>

          <div className="mt-4">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Form title
            </label>
            <input
              required
              minLength={1}
              maxLength={150}
              value={formTitle}
              onChange={(e) => {
                setFormTitle(e.target.value);
                setSuccess("");
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500"
              placeholder="e.g. Conference Registration"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Form Fields
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add the questions participants will answer.
              </p>
            </div>

            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              {fields.length} / 30 fields
            </span>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-medium text-slate-700">
              Add a field
            </p>

            <div className="flex flex-wrap gap-2">
              {fieldTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  disabled={fields.length >= 30}
                  onClick={() => addField(type.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-violet-400 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  + {type.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {fields.length === 0 ? (
              <div className="rounded-lg border-2 border-dashed border-slate-200 p-10 text-center">
                <p className="font-medium text-slate-700">
                  No fields added yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Choose a field type above to start building your form.
                </p>
              </div>
            ) : (
              fields.map((field, index) => (
                <div
                  key={field.id ?? `new-${index}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                        {index + 1}
                      </span>

                      <span className="text-sm font-semibold text-slate-800">
                        {
                          fieldTypes.find(
                            (item) => item.value === field.type,
                          )?.label
                        }
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveField(index, -1)}
                        className="text-sm font-medium text-slate-600 hover:text-violet-700 disabled:opacity-30"
                        aria-label="Move field up"
                      >
                        Up
                      </button>

                      <button
                        type="button"
                        disabled={index === fields.length - 1}
                        onClick={() => moveField(index, 1)}
                        className="text-sm font-medium text-slate-600 hover:text-violet-700 disabled:opacity-30"
                        aria-label="Move field down"
                      >
                        Down
                      </button>

                      <button
                        type="button"
                        onClick={() => removeField(index)}
                        className="text-sm font-medium text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                      Field label
                    </label>

                    <input
                      required
                      maxLength={100}
                      value={field.label}
                      onChange={(e) =>
                        updateField(index, { label: e.target.value })
                      }
                      placeholder="e.g. Your full name"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-violet-500"
                    />
                  </div>

                  {choiceTypes.includes(field.type) && (
                    <div className="mt-4">
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Options (one per line, minimum 2)
                      </label>

                      <textarea
                        rows={4}
                        value={(field.options ?? []).join("\n")}
                        onChange={(e) =>
                          updateField(index, {
                            options: e.target.value.split("\n"),
                          })
                        }
                        placeholder={"Beginner\nIntermediate\nAdvanced"}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-violet-500"
                      />
                    </div>
                  )}

                  <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        updateField(index, { required: e.target.checked })
                      }
                      className="h-4 w-4 accent-violet-600"
                    />
                    Participants must answer this field
                  </label>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Participant Preview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                See how your registration form will look to participants.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowPreview((current) => !current)}
              className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-50"
            >
              {showPreview ? "Hide Preview" : "Show Preview"}
            </button>
          </div>

          {showPreview && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-7">
              <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="border-b border-slate-100 pb-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                    Event Registration
                  </p>

                  <h3 className="mt-2 text-xl font-bold text-slate-900">
                    {eventTitle}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {formTitle.trim() || "Registration Form"}
                  </p>
                </div>

                <div className="mt-5 space-y-5">
                  <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                    Participant details and ticket selection will appear
                    above the custom questions on the public registration page.
                  </div>

                  {fields.length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-400">
                      Your custom registration questions will appear here.
                    </p>
                  ) : (
                    fields.map((field, index) => (
                      <RegistrationFieldPreview
                        key={field.id ?? `preview-${index}`}
                        field={field}
                        index={index}
                      />
                    ))
                  )}

                  <button
                    type="button"
                    disabled
                    className="w-full rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white opacity-60"
                  >
                    Complete Registration
                  </button>

                  <p className="text-center text-xs text-slate-400">
                    Preview only. Submissions are disabled here.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard/events"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving || fields.length === 0}
            className="rounded-lg bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Registration Form"}
          </button>
        </div>
      </form>
    </div>
  );
}
