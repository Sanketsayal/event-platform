
const API_BASE_URL = "/api";

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export async function apiRequest<T>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const { body, headers, ...requestOptions } = options;

  const isFormData = body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...requestOptions,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body:
      body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const fieldErrors =
      result?.errors?.fieldErrors ?? result?.errors;

    const firstFieldError = fieldErrors
      ? Object.values(fieldErrors).flat().find(
          (message): message is string => typeof message === "string"
        )
      : undefined;

    throw new Error(
      firstFieldError || result?.message || "Something went wrong"
    );
  }

  return result as T;
}
