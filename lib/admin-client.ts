export async function adminFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetch(input, {
    credentials: "same-origin",
    ...init,
  });

  if (response.status === 401 && typeof window !== "undefined") {
    const currentPath = `${window.location.pathname}${window.location.search}`;
    const loginUrl = new URL("/admin/login", window.location.origin);
    loginUrl.searchParams.set("next", currentPath);
    window.location.assign(loginUrl.toString());
  }

  return response;
}
