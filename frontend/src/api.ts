const API_BASE = import.meta.env.VITE_API_BASE || "";

export type SourceKey = "adsy" | "collaborator" | "linksmanagement" | "linksmanagement_guest_post";

export type SourceResult = {
  key: SourceKey;
  label: string;
  count: number;
  columns: string[];
  rows: Array<Record<string, string>>;
};

export type MatchResponse = {
  inputs: string[];
  total: number;
  sources: SourceResult[];
};

export async function matchLinks(text: string, file: File | null, token: string): Promise<MatchResponse> {
  const form = new FormData();
  form.append("domain", text);
  if (file) form.append("file", file);

  const response = await fetch(`${API_BASE}/api/match`, {
    method: "POST",
    headers: { "X-API-Token": token },
    body: form,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `Match failed: ${response.status}`);
  }

  return response.json();
}

export async function exportResults(source: SourceKey | "all", payload: MatchResponse, token: string) {
  const response = await fetch(`${API_BASE}/api/export/${source}`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-API-Token": token },
    body: JSON.stringify(payload),
  });

  if (!response.ok) throw new Error(`Export failed: ${response.status}`);

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match?.[1] || `winndoo_links_matcher_${source}.xlsx`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
