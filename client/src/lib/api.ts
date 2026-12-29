const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

const TOKEN_KEY = "tms_access_token";
const USER_KEY = "tms_user";
const AUTH_EVENT = "tms:auth-change";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  manager_id: number | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: string;
  manager_id?: number | null;
}

export interface EmployeePayload {
  name: string;
  email: string;
  role: string;
  manager_id: number;
}

export type TaskStatus = "pending" | "active" | "review" | "completed";
export type TaskPriority = "low" | "medium" | "high" | "critical";

export interface ApiTask {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  estimated_hours: number;
  acceptance_criteria: string | null;
  assigned_by: number;
  assigned_to: number;
  status: TaskStatus;
  due_date: string;
  created_at?: string | null;
}

export interface CreateTaskPayload {
  title: string;
  description: string;
  category?: string;
  priority?: TaskPriority;
  estimated_hours?: number;
  acceptance_criteria?: string | null;
  assigned_by: number;
  assigned_to: number;
  status?: TaskStatus;
  due_date: string;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  category?: string;
  priority?: TaskPriority;
  estimated_hours?: number;
  acceptance_criteria?: string | null;
  assigned_to?: number;
  due_date?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    if (first?.msg) return first.msg;
  }
  return fallback;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(TOKEN_KEY) ??
    window.sessionStorage.getItem(TOKEN_KEY)
  );
}

let cachedUserRaw: string | null = null;
let cachedUserObj: AuthUser | null = null;

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw =
    window.localStorage.getItem(USER_KEY) ??
    window.sessionStorage.getItem(USER_KEY);
  if (raw === cachedUserRaw) return cachedUserObj;
  cachedUserRaw = raw;
  if (!raw) {
    cachedUserObj = null;
    return null;
  }
  try {
    cachedUserObj = JSON.parse(raw) as AuthUser;
    return cachedUserObj;
  } catch {
    cachedUserObj = null;
    return null;
  }
}

export function subscribeAuth(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(AUTH_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function saveAuthSession(
  session: LoginResponse,
  remember: boolean,
): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);

  const storage = remember ? window.localStorage : window.sessionStorage;
  storage.setItem(TOKEN_KEY, session.access_token);
  storage.setItem(USER_KEY, JSON.stringify(session.user));
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
  cachedUserRaw = null;
  cachedUserObj = null;
  window.dispatchEvent(new Event(AUTH_EVENT));
}

async function apiRequest<TResponse>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
    auth?: boolean;
  } = {},
): Promise<TResponse> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = {};

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getStoredToken();
    if (!token) {
      throw new ApiError("Please sign in to continue.", 401);
    }
    headers["Authorization"] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Cannot reach server at ${API_BASE_URL}. Make sure FastAPI is running.`,
      0,
    );
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data, `Request failed (${response.status}).`),
      response.status,
    );
  }

  return data as TResponse;
}

export function getUsersRequest(): Promise<AuthUser[]> {
  return apiRequest<AuthUser[]>("/users/");
}

// Auth endpoints
export function loginRequest(payload: LoginPayload): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function registerRequest(payload: RegisterPayload): Promise<AuthUser> {
  return apiRequest<AuthUser>("/auth/register", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function createEmployeeRequest(
  payload: EmployeePayload,
): Promise<AuthUser> {
  return apiRequest<AuthUser>("/auth/register/employee", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

// User endpoints
export function getCurrentUserRequest(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/users/me");
}

// Task endpoints
export function getTasksRequest(statusFilter?: TaskStatus): Promise<ApiTask[]> {
  const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  return apiRequest<ApiTask[]>(`/tasks/${qs}`);
}

export function createTaskRequest(
  payload: CreateTaskPayload,
): Promise<ApiTask> {
  return apiRequest<ApiTask>("/tasks/", { method: "POST", body: payload });
}

export function createTasksBatchRequest(
  payload: CreateTaskPayload[],
): Promise<ApiTask[]> {
  return apiRequest<ApiTask[]>("/tasks/batch", { method: "POST", body: payload });
}

export function updateTaskRequest(
  taskId: number,
  payload: UpdateTaskPayload,
): Promise<ApiTask> {
  return apiRequest<ApiTask>(`/tasks/${taskId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function updateTaskStatusRequest(
  taskId: number,
  status: TaskStatus,
): Promise<ApiTask> {
  return apiRequest<ApiTask>(`/tasks/${taskId}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function deleteTaskRequest(taskId: number): Promise<void> {
  return apiRequest<void>(`/tasks/${taskId}`, { method: "DELETE" });
}

// AI endpoints
export interface AIGeneratedTask {
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  estimated_hours: number;
  acceptance_criteria: string;
  suggested_due_days: number;
}

export interface AITaskGenerationResponse {
  reply: string;
  filename: string | null;
  generated_tasks: AIGeneratedTask[];
  created_tasks: ApiTask[];
}

export function generateTasksFromAIRequest(
  formData: FormData,
): Promise<AITaskGenerationResponse> {
  return apiRequest<AITaskGenerationResponse>("/ai/generate-tasks", {
    method: "POST",
    body: formData,
  });
}

export interface HealthResponse {
  status: string;
  database: string;
  dialect: string;
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export function healthCheckRequest(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/health", { auth: false });
}
