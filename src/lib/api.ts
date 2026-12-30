import {
  AdminDashboardPayload,
  AuthUser,
  JavaProjectFileMeta,
  LoanApplicationInput,
  PredictionBreakdown,
  ReviewStatus,
  StoredLoanRecord,
} from '../shared/types';

// Keep auth token strictly in JS memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`) as Error & {
      status?: number;
      fieldErrors?: Record<string, string>;
    };
    err.status = response.status;
    err.fieldErrors = data.fieldErrors;
    throw err;
  }
  return data as T;
}

export const api = {
  getAdminStatus: () =>
    apiRequest<{
      envConfigured: boolean;
      adminClaimed: boolean;
      setupRequired: boolean;
      hintEmail?: string;
    }>('/api/auth/admin-status'),

  claimAdmin: (payload: { fullName: string; email: string; password: string }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: { fullName: string; email: string; password: string }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  me: () => apiRequest<{ user: AuthUser }>('/api/auth/me'),

  predictLoan: (input: LoanApplicationInput) =>
    apiRequest<{ input: LoanApplicationInput; prediction: PredictionBreakdown; evaluatedAt: string }>(
      '/api/loans/predict',
      { method: 'POST', body: JSON.stringify(input) },
    ),

  applyLoan: (input: LoanApplicationInput) =>
    apiRequest<{ application: StoredLoanRecord }>('/api/loans/apply', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getLoanHistory: () => apiRequest<{ applications: StoredLoanRecord[] }>('/api/loans/history'),

  getAdminDashboard: (params: { search?: string; category?: string; risk?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params.risk && params.risk !== 'ALL') qs.set('risk', params.risk);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<AdminDashboardPayload>(`/api/admin/dashboard${suffix}`);
  },

  updateLoanReview: (id: number, reviewStatus: ReviewStatus, reviewNotes: string) =>
    apiRequest<{ application: StoredLoanRecord }>(`/api/loans/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ reviewStatus, reviewNotes }),
    }),

  deleteLoan: (id: number) =>
    apiRequest<{ ok: boolean; id: number }>(`/api/loans/${id}`, {
      method: 'DELETE',
    }),

  getJavaFiles: () => apiRequest<{ files: JavaProjectFileMeta[] }>('/api/java-project/files'),

  getJavaFileContent: (filePath: string) =>
    apiRequest<{ path: string; content: string }>(
      `/api/java-project/file?path=${encodeURIComponent(filePath)}`,
    ),

  getJavaBundle: () =>
    apiRequest<{ files: Array<JavaProjectFileMeta & { content: string }> }>('/api/java-project/bundle'),

  getPublicStats: () =>
    apiRequest<{
      totalEvaluations: number;
      scoringFactors: number;
      protectedAttributesUsed: number;
      authenticated: boolean;
    }>('/api/stats/public'),
};
