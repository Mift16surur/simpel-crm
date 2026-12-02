export type UserRole = 'ADMIN' | 'PIC_CS';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  avatarColor?: string;
  isActive?: boolean;
  createdAt?: string;
  _count?: {
    leads: number;
  };
}

export type LeadStatus =
  | 'NEW_LEAD'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'PROPOSAL'
  | 'NEGOTIATION'
  | 'CLOSED_WON'
  | 'CLOSED_LOST';

export type LeadPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export type LeadSource =
  | 'WHATSAPP'
  | 'INSTAGRAM'
  | 'TIKTOK'
  | 'WEBSITE'
  | 'REFERRAL'
  | 'OFFLINE';

export type FollowUpChannel = 'WHATSAPP' | 'PHONE' | 'MEETING' | 'EMAIL' | 'NOTE';

export interface FollowUpLog {
  id: string;
  leadId: string;
  userId: string;
  channel: FollowUpChannel;
  note: string;
  nextFollowUpDate?: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    avatarColor?: string;
    role: UserRole;
  };
}

export interface CustomerLeadSummary {
  id: string;
  productInterest?: string | null;
  status: LeadStatus;
  estimatedValue: number;
  nextFollowUpDate?: string | null;
  createdAt: string;
}

export interface Customer {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  company?: string | null;
  city?: string | null;
  notes?: string | null;
  createdById?: string | null;
  createdBy?: {
    id: string;
    name: string;
    avatarColor?: string;
  } | null;
  updatedById?: string | null;
  updatedBy?: {
    id: string;
    name: string;
    avatarColor?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    leads: number;
  };
  leads?: CustomerLeadSummary[];
}

export interface MasterCustomerAnalytics {
  totalCustomers: number;
  todayNewCount: number;
  weekNewCount: number;
  monthNewCount: number;
  activeLeadsCount: number;
}

export interface Lead {
  id: string;
  customerId?: string;
  customerCode: string;
  name: string;
  phone: string;
  company?: string | null;
  city?: string | null;
  source: LeadSource;
  productInterest?: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  estimatedValue: number;
  nextFollowUpDate?: string | null;
  notes?: string | null;
  picId?: string | null;
  pic?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatarColor?: string;
  } | null;
  followUpLogs?: FollowUpLog[];
  _count?: {
    followUpLogs: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStatsResponse {
  summary: {
    totalLeads: number;
    activeLeadsCount: number;
    wonCount: number;
    lostCount: number;
    totalPotentialValue: number;
    totalWonValue: number;
    todayFollowUpCount: number;
    overdueCount: number;
    conversionRate: number;
  };
  byStatus: Array<{
    status: LeadStatus;
    count: number;
    totalValue: number;
  }>;
  todayFollowUps: Lead[];
}

export interface DailyReportFollowUpItem {
  id: string;
  channel: FollowUpChannel;
  note: string;
  nextFollowUpDate?: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    role: UserRole;
    avatarColor?: string;
  };
  lead: {
    id: string;
    customerCode: string;
    name: string;
    phone: string;
    company?: string | null;
    status: LeadStatus;
    estimatedValue: number;
  };
}

export interface CustomerAnalyticsResponse {
  totalCustomers: number;
  todayNewCount: number;
  weekNewCount: number;
  monthNewCount: number;
  dueOrOverdueCount: number;
  scheduledFutureCount: number;
  unscheduledCount: number;
}

export interface DailyReportResponse {
  date: string;
  summary: {
    newLeadsCount: number;
    newLeadsValue: number;
    followUpsCount: number;
    wonCount: number;
    wonValue: number;
    lostCount: number;
    overdueCount: number;
  };
  bySource: Array<{
    source: LeadSource;
    count: number;
    totalValue: number;
  }>;
  byPic: Array<{
    userId: string;
    name: string;
    role: UserRole;
    avatarColor?: string;
    newLeadsCount: number;
    followUpsCount: number;
    wonCount: number;
    wonValue: number;
  }>;
  newLeads: Lead[];
  wonLeads: Lead[];
  followUpLogs: DailyReportFollowUpItem[];
}

export const LEAD_STATUS_LIST: LeadStatus[] = [
  'NEW_LEAD',
  'CONTACTED',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'CLOSED_WON',
  'CLOSED_LOST',
];

export const LEAD_STATUS_META: Record<
  LeadStatus,
  {
    label: string;
    dotColor: string;
    badgeClass: string;
    columnAccent: string;
  }
> = {
  NEW_LEAD: {
    label: 'Lead Baru',
    dotColor: 'bg-sky-500',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
    columnAccent: 'border-t-sky-500',
  },
  CONTACTED: {
    label: 'Sudah Dihubungi',
    dotColor: 'bg-indigo-500',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    columnAccent: 'border-t-indigo-500',
  },
  QUALIFIED: {
    label: 'Kualifikasi',
    dotColor: 'bg-blue-600',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    columnAccent: 'border-t-blue-600',
  },
  PROPOSAL: {
    label: 'Penawaran / Proposal',
    dotColor: 'bg-violet-500',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-300',
    columnAccent: 'border-t-violet-500',
  },
  NEGOTIATION: {
    label: 'Negosiasi',
    dotColor: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    columnAccent: 'border-t-amber-500',
  },
  CLOSED_WON: {
    label: 'Closing (Won)',
    dotColor: 'bg-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    columnAccent: 'border-t-emerald-600',
  },
  CLOSED_LOST: {
    label: 'Batal / Lost',
    dotColor: 'bg-slate-400',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
    columnAccent: 'border-t-slate-400',
  },
};

export const LEAD_PRIORITY_META: Record<
  LeadPriority,
  { label: string; badgeClass: string }
> = {
  HIGH: {
    label: 'Tinggi',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  MEDIUM: {
    label: 'Sedang',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  LOW: {
    label: 'Rendah',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export const LEAD_SOURCE_META: Record<
  LeadSource,
  { label: string; badgeClass: string }
> = {
  WHATSAPP: {
    label: 'WhatsApp',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  INSTAGRAM: {
    label: 'Instagram',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  TIKTOK: {
    label: 'TikTok',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  WEBSITE: {
    label: 'Website',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  REFERRAL: {
    label: 'Referral',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  OFFLINE: {
    label: 'Offline / Event',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
};

export const FOLLOW_UP_CHANNEL_LABELS: Record<FollowUpChannel, string> = {
  WHATSAPP: 'WhatsApp',
  PHONE: 'Telepon',
  MEETING: 'Meeting / Demo',
  EMAIL: 'Email',
  NOTE: 'Catatan Sistem',
};
