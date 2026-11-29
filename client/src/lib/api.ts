import type {
  AIChatRequest,
  AIChatResponse,
  CommunityActionLog,
  CommunityChallenge,
  EnvironmentalSnapshot,
  GeoLocation,
} from '@shared/types';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });

    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    if (text) {
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        if (res.ok) {
          throw new ApiError('Invalid JSON response from server.', res.status, 'INVALID_JSON');
        }
      }
    }

    if (!res.ok) {
      throw new ApiError(
        (typeof parsed.error === 'string' && parsed.error) ||
          `Request failed with HTTP ${res.status}`,
        res.status,
        typeof parsed.code === 'string' ? parsed.code : undefined
      );
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408, 'TIMEOUT');
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Network error connecting to SmogShield API',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ApiHealthStatus {
  status: string;
  aiMode: 'gemini-live' | 'deterministic-fallback-demo';
  aiModel: string;
  supabaseConfigured: boolean;
}

export const apiClient = {
  getHealth(): Promise<ApiHealthStatus> {
    return requestJson<ApiHealthStatus>('/api/health', undefined, 6000);
  },

  searchLocations(query: string): Promise<{ results: GeoLocation[]; isDemoData: boolean }> {
    const params = new URLSearchParams({ q: query });
    return requestJson<{ results: GeoLocation[]; isDemoData: boolean }>(
      `/api/environment/geocode?${params.toString()}`,
      undefined,
      8000
    );
  },

  async getCurrentEnvironment(
    location: GeoLocation,
    forceDemo = false
  ): Promise<EnvironmentalSnapshot> {
    const params = new URLSearchParams({
      lat: String(location.latitude),
      lon: String(location.longitude),
      name: location.name,
      country: location.country,
      demo: String(forceDemo),
    });
    if (location.admin1) params.set('admin1', location.admin1);
    if (location.timezone) params.set('timezone', location.timezone);

    const data = await requestJson<EnvironmentalSnapshot>(
      `/api/environment/current?${params.toString()}`,
      undefined,
      10000
    );
    if (!data?.current?.usAqiInfo || !data?.current?.cpcbAqiInfo) {
      throw new ApiError(
        'Incomplete environmental payload received from API.',
        502,
        'INVALID_PAYLOAD'
      );
    }
    return data;
  },

  sendAIChat(payload: Omit<AIChatRequest, 'snapshot'>): Promise<AIChatResponse> {
    return requestJson<AIChatResponse>(
      '/api/ai/chat',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      22000
    );
  },

  getCommunityOverview(): Promise<{
    challenges: CommunityChallenge[];
    recentLogs: CommunityActionLog[];
    persistenceMode: 'supabase' | 'demo_local';
  }> {
    return requestJson('/api/community', undefined, 8000);
  },

  postCommunityAction(payload: {
    householdName: string;
    actionType: string;
    category: CommunityActionLog['category'];
    estimatedCo2KgMin: number;
    estimatedCo2KgMax: number;
    note?: string;
  }): Promise<{ log: CommunityActionLog; persistedTo: 'supabase' | 'session_memory' }> {
    return requestJson(
      '/api/community/actions',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      8000
    );
  },
};
