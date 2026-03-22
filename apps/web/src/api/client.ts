import type {
  DiagramDocument,
  NetworkInterfaceSuggestion,
  SavedProject,
  ScanDevice,
  ScanOptions,
} from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
const TOKEN_STORAGE_KEY = "netchart.api-token";

function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) ?? "";
}

function buildHeaders() {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(input: string, init?: RequestInit) {
  const response = await fetch(`${API_BASE_URL}${input}`, {
    ...init,
    headers: {
      ...buildHeaders(),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Falha na comunicação com a API.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function getStoredApiToken() {
  return getToken();
}

export function setStoredApiToken(token: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
}

export async function fetchProjects() {
  const payload = await request<{ projects: SavedProject[] }>("/projects");
  return payload.projects;
}

export async function fetchProjectView(id: string) {
  const payload = await request<{ project: SavedProject }>(`/public/projects/${id}/view`);
  return payload.project;
}

export async function saveProject(params: {
  id?: string;
  name: string;
  description?: string;
  document: DiagramDocument;
}) {
  const path = params.id ? `/projects/${params.id}` : "/projects";
  const method = params.id ? "PUT" : "POST";
  const payload = await request<{ project: SavedProject }>(path, {
    method,
    body: JSON.stringify(params),
  });
  return payload.project;
}

export async function deleteProject(id: string) {
  await request<void>(`/projects/${id}`, {
    method: "DELETE",
  });
}

export async function fetchInterfaces() {
  const payload = await request<{ interfaces: NetworkInterfaceSuggestion[] }>("/scan/interfaces");
  return payload.interfaces;
}

export async function runScan(options: ScanOptions) {
  const payload = await request<{ devices: ScanDevice[] }>("/scan", {
    method: "POST",
    body: JSON.stringify(options),
  });
  return payload.devices;
}
