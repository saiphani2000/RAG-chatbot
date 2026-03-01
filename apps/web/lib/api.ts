const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function api<T>(
  path: string,
  options?: RequestInit & { params?: Record<string, string> }
): Promise<T> {
  const { params, ...rest } = options || {};
  let url = `${API_URL}${path}`;
  if (params) {
    const sp = new URLSearchParams(params);
    url += (path.includes("?") ? "&" : "?") + sp.toString();
  }
  const res = await fetch(url, {
    ...rest,
    headers: { "Content-Type": "application/json", ...rest.headers },
  });
  if (!res.ok) {
    const err = await res.text();
    const isHtml = typeof err === "string" && (err.trimStart().startsWith("<!") || err.includes("</html>"));
    if (isHtml && res.status === 404) {
      throw new Error(
        "Got 404 from the request URL. Set NEXT_PUBLIC_API_URL to your **API** backend URL (e.g. https://your-api.up.railway.app), not the web app URL."
      );
    }
    if (isHtml) {
      throw new Error(`API returned a page (HTTP ${res.status}). Is NEXT_PUBLIC_API_URL set to your API backend URL?`);
    }
    throw new Error(err || `HTTP ${res.status}`);
  }
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const text = await res.text();
    return (text ? JSON.parse(text) : {}) as T;
  }
  return {} as T;
}
