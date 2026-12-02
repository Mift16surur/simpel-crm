import {
  Customer,
  CustomerAnalyticsResponse,
  DailyReportResponse,
  DashboardStatsResponse,
  FollowUpChannel,
  FollowUpLog,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  MasterCustomerAnalytics,
  User,
} from '@/types/crm';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const TOKEN_STORAGE_KEY = 'simpel_crm_token';
const USER_STORAGE_KEY = 'simpel_crm_user';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: User): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function updateStoredUser(user: User): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      clearAuthSession();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    throw new Error(payload.message || 'Terjadi kesalahan saat menghubungi server.');
  }

  return payload as T;
}

export interface LeadQueryParams {
  status?: string;
  source?: string;
  priority?: string;
  picId?: string;
  search?: string;
  due?: string;
  period?: string;
}

export interface CustomerPayload {
  name: string;
  phone: string;
  company?: string | null;
  city?: string | null;
  notes?: string | null;
}

export interface LeadPayload {
  customerId?: string;
  name?: string;
  phone?: string;
  company?: string | null;
  city?: string | null;
  source?: LeadSource;
  productInterest?: string | null;
  status?: LeadStatus;
  priority?: LeadPriority;
  estimatedValue?: number;
  nextFollowUpDate?: string | null;
  notes?: string | null;
  picId?: string | null;
}

export const apiClient = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async getMe(): Promise<{ user: User }> {
    return request('/auth/me');
  },

  async updateMyProfile(payload: {
    name: string;
    phone?: string | null;
    avatarColor?: string;
  }): Promise<{ user: User; message: string }> {
    return request('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> {
    return request('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async getUsers(includeInactive = false): Promise<{ data: User[] }> {
    return request(`/users${includeInactive ? '?includeInactive=true' : ''}`);
  },

  async createUser(payload: {
    name: string;
    email: string;
    password: string;
    role: 'ADMIN' | 'PIC_CS';
    phone?: string | null;
    avatarColor?: string;
  }): Promise<{ data: User }> {
    return request('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateUser(
    id: string,
    payload: {
      name?: string;
      email?: string;
      password?: string;
      role?: 'ADMIN' | 'PIC_CS';
      phone?: string | null;
      avatarColor?: string;
      isActive?: boolean;
    }
  ): Promise<{ data: User }> {
    return request(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteUser(id: string): Promise<{ message: string }> {
    return request(`/users/${id}`, {
      method: 'DELETE',
    });
  },

  async getDashboardStats(): Promise<DashboardStatsResponse> {
    return request('/leads/stats');
  },

  async getDailyReport(date?: string): Promise<DailyReportResponse> {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request(`/leads/daily-report${qs}`);
  },

  async getCustomerAnalytics(): Promise<CustomerAnalyticsResponse> {
    return request('/leads/customer-analytics');
  },

  async getMasterCustomerAnalytics(): Promise<MasterCustomerAnalytics> {
    return request('/customers/analytics');
  },

  async getCustomers(params?: {
    search?: string;
    period?: string;
  }): Promise<{ data: Customer[] }> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.period && params.period !== 'ALL') {
      query.set('period', params.period);
    }
    const qs = query.toString();
    return request(`/customers${qs ? `?${qs}` : ''}`);
  },

  async createCustomer(payload: CustomerPayload): Promise<{ data: Customer }> {
    return request('/customers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateCustomer(
    id: string,
    payload: Partial<CustomerPayload>
  ): Promise<{ data: Customer }> {
    return request(`/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteCustomer(id: string): Promise<{ message: string }> {
    return request(`/customers/${id}`, {
      method: 'DELETE',
    });
  },

  async getLeads(params?: LeadQueryParams): Promise<{ data: Lead[] }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value && value !== 'ALL') {
          query.set(key, value);
        }
      });
    }
    const qs = query.toString();
    return request(`/leads${qs ? `?${qs}` : ''}`);
  },

  async getLeadById(id: string): Promise<{ data: Lead }> {
    return request(`/leads/${id}`);
  },

  async createLead(payload: LeadPayload): Promise<{ data: Lead }> {
    return request('/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateLead(id: string, payload: Partial<LeadPayload>): Promise<{ data: Lead }> {
    return request(`/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteLead(id: string): Promise<{ message: string }> {
    return request(`/leads/${id}`, {
      method: 'DELETE',
    });
  },

  async addFollowUpLog(
    leadId: string,
    payload: {
      channel: FollowUpChannel;
      note: string;
      nextFollowUpDate?: string | null;
      status?: LeadStatus;
    }
  ): Promise<{ data: FollowUpLog; lead: Lead }> {
    return request(`/leads/${leadId}/follow-up`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
