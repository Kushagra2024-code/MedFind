import { AuthResponse } from '../types';
import {
  MOCK_MEDICINES,
  MOCK_ALTERNATIVES,
  MOCK_PHARMACIES,
  MOCK_INVENTORY,
  MOCK_REVIEW_TASKS,
  MOCK_VERIFICATIONS,
  MOCK_SCHEMES,
} from './mockData';

const RAW_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const BASE_URL = RAW_BASE_URL.endsWith('/api') ? RAW_BASE_URL : `${RAW_BASE_URL}/api`;
const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

type RefreshSubscriber = {
  resolve: (token: string) => void;
  reject: (err: Error) => void;
};

class ApiClient {
  private token: string | null = null;
  private isRefreshing = false;
  private refreshSubscribers: RefreshSubscriber[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      // Remove any legacy persistent access token from localStorage to mitigate XSS exposure
      localStorage.removeItem('medifind_token');
    }
  }

  public setToken(token: string | null) {
    this.token = token;
  }

  public getToken(): string | null {
    return this.token;
  }

  private onTokenRefreshed(token: string) {
    this.refreshSubscribers.forEach((sub) => sub.resolve(token));
    this.refreshSubscribers = [];
  }

  private onRefreshFailed(err: Error) {
    this.refreshSubscribers.forEach((sub) => sub.reject(err));
    this.refreshSubscribers = [];
  }

  private addRefreshSubscriber(sub: RefreshSubscriber) {
    this.refreshSubscribers.push(sub);
  }

  public async refreshSession(): Promise<AuthResponse | null> {
    try {
      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });

      if (!response.ok) {
        this.setToken(null);
        return null;
      }

      const data: AuthResponse = await response.json();
      if (data?.accessToken) {
        this.setToken(data.accessToken);
      }
      return data;
    } catch {
      this.setToken(null);
      return null;
    }
  }

  private async tryRefreshToken(): Promise<string | null> {
    const data = await this.refreshSession();
    return data?.accessToken ?? null;
  }

  public async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const normalizedEndpoint = endpoint.startsWith('/api/')
      ? endpoint.slice(4)
      : endpoint === '/api'
        ? ''
        : endpoint;
    const url = normalizedEndpoint.startsWith('http')
      ? normalizedEndpoint
      : `${BASE_URL}${normalizedEndpoint}`;
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const headers: Record<string, string> = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const fetchOptions: RequestInit = {
      credentials: options.credentials ?? 'include',
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, fetchOptions);

      // Handle 401 Unauthorized for token refresh
      if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
        if (!this.isRefreshing) {
          this.isRefreshing = true;
          const newToken = await this.tryRefreshToken();
          this.isRefreshing = false;

          if (newToken) {
            this.onTokenRefreshed(newToken);
            headers['Authorization'] = `Bearer ${newToken}`;
            const retryResponse = await fetch(url, { ...fetchOptions, headers });
            if (!retryResponse.ok) {
              throw new Error(`API Error: ${retryResponse.statusText}`);
            }
            return retryResponse.json();
          }

          const authErr = new Error('Session expired. Please sign in again.');
          this.onRefreshFailed(authErr);
          throw authErr;
        } else {
          // Wait for refresh to complete
          return new Promise<T>((resolve, reject) => {
            this.addRefreshSubscriber({
              resolve: async (newToken) => {
                headers['Authorization'] = `Bearer ${newToken}`;
                try {
                  const res = await fetch(url, { ...fetchOptions, headers });
                  if (!res.ok) {
                    reject(new Error(`API Error: ${res.statusText}`));
                    return;
                  }
                  resolve(res.json());
                } catch (err) {
                  reject(err);
                }
              },
              reject,
            });
          });
        }
      }

      if (!response.ok) {
        let message = `API Error ${response.status}: ${response.statusText}`;
        try {
          const errJson = await response.json();
          if (errJson?.error) message = errJson.error;
        } catch {
          // ignore non-json error body
        }
        throw new Error(message);
      }

      return response.json();
    } catch (err) {
      if (
        !IS_DEMO_MODE ||
        endpoint.includes('/uploads/') ||
        endpoint.includes('/ai/extract-prescription') ||
        endpoint.includes('/auth/')
      ) {
        throw err;
      }
      // Demo fallback handler only when VITE_DEMO_MODE === 'true'
      return this.handleFallback<T>(endpoint, options);
    }
  }

  // Graceful fallback for mock mode or when backend is starting
  private handleFallback<T>(endpoint: string, options: RequestInit): T {
    // 1. Search endpoint: /api/search?q=...
    if (endpoint.includes('/search')) {
      const urlParams = new URLSearchParams(endpoint.split('?')[1] || '');
      const query = (urlParams.get('q') || '').toLowerCase().trim();
      const results = MOCK_MEDICINES.filter(
        (m) =>
          m.name.toLowerCase().includes(query) ||
          m.genericName.toLowerCase().includes(query) ||
          m.compositionSummary.toLowerCase().includes(query)
      );
      return { medicines: results.length > 0 ? results : MOCK_MEDICINES, total: results.length } as unknown as T;
    }

    // 2. Medicine detail: /api/medicines/:id
    if (endpoint.match(/\/medicines\/([a-zA-Z0-9-]+)\/substitutes/)) {
      const parts = endpoint.split('/');
      const id = parts[2];
      const alts = MOCK_ALTERNATIVES[id] || MOCK_ALTERNATIVES['med-dolo-650'];
      return { substitutes: alts } as unknown as T;
    }

    if (endpoint.match(/\/medicines\/([a-zA-Z0-9-]+)/)) {
      const id = endpoint.split('/')[2];
      const found = MOCK_MEDICINES.find((m) => m.id === id) || MOCK_MEDICINES[0];
      return found as unknown as T;
    }

    // 3. Nearby pharmacies: /api/pharmacies/nearby
    if (endpoint.includes('/pharmacies/nearby')) {
      return { pharmacies: MOCK_PHARMACIES } as unknown as T;
    }

    // 4. Pharmacy inventory: /api/pharmacies/:pharmacyId/inventory (or legacy demo /pharmacy/inventory)
    if (endpoint.includes('/inventory')) {
      if (options.method === 'PATCH' || options.method === 'PUT') {
        return { success: true } as unknown as T;
      }
      return { inventory: MOCK_INVENTORY } as unknown as T;
    }

    // 5. Verification queue: /api/admin/pharmacies/pending & /verify
    if (endpoint.includes('/admin/pharmacies') || endpoint.includes('/admin/verifications')) {
      if (options.method === 'POST' || options.method === 'PATCH') {
        return { success: true } as unknown as T;
      }
      return { pharmacies: [], queue: MOCK_VERIFICATIONS, demoQueue: MOCK_VERIFICATIONS } as unknown as T;
    }

    // 6. Reviewer tasks: /api/reviews/tasks
    if (endpoint.includes('/reviews/tasks') || endpoint.includes('/admin/reviews')) {
      if (options.method === 'POST') {
        return { success: true } as unknown as T;
      }
      return { tasks: [], demoTasks: MOCK_REVIEW_TASKS } as unknown as T;
    }

    // 7. Schemes: /api/schemes
    if (endpoint.includes('/schemes')) {
      const parts = endpoint.split('/schemes/');
      if (parts[1]) {
        const code = parts[1].split('?')[0].toUpperCase();
        const found = MOCK_SCHEMES.find((s) => s.code === code) || MOCK_SCHEMES[0];
        return { scheme: found } as unknown as T;
      }
      return { schemes: MOCK_SCHEMES } as unknown as T;
    }

    // 8. AI Chat: /api/ai/chat
    if (endpoint.includes('/ai/chat')) {
      return {
        reply: 'Jan Aushadhi Kendras (PMBJP) provide quality generic medicines at 50% to 90% cheaper rates than branded equivalents. You can search any medicine on MediFind to see its PMBJP equivalent and nearby Kendra locations.',
        isRefusal: false,
        intent: 'SCHEME_INFO',
        suggestedAction: 'EXPLORE_SCHEMES',
      } as unknown as T;
    }

    return {} as T;
  }

  // Convenience helper methods
  public get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  public post<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public put<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public patch<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
