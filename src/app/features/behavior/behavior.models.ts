export interface BehaviorTypeRow {
  id: number;
  name: string;
  kind: 'praise' | 'warning' | 'violation' | 'note';
  severity: number;
  points: number;
  is_active: boolean;
  sort_order: number;
}

export interface BehaviorRecordRow {
  id: number;
  student_id: number;
  type_id: number | null;
  kind: string;
  occurred_on: string;
  title: string;
  description: string | null;
  points: number;
  visible_to_guardian: boolean;
  is_confidential: boolean;
  student?: { id: number; first_name: string; last_name: string; student_code: string };
  type?: { id: number; name: string; kind: string } | null;
}

export interface BehaviorSummary {
  student: { id: number; full_name: string; student_code: string };
  totals: { points: number; praise: number; warnings: number; records: number };
  last30: { points: number; warnings: number; praise: number };
}

export interface CaseRow {
  id: number;
  student_id: number;
  counselor_id: number | null;
  title: string;
  reason: string | null;
  status: 'open' | 'monitoring' | 'closed';
  opened_on: string;
  closed_on: string | null;
  summary: string | null;
  student?: { id: number; first_name: string; last_name: string; student_code: string };
  sessions_count?: number;
  referrals_count?: number;
}

export interface SessionRow {
  id: number;
  session_at: string;
  duration_minutes: number | null;
  notes: string | null;
  result: string | null;
  follow_up_on: string | null;
}

export interface ReferralRow {
  id: number;
  student_id: number;
  case_id: number | null;
  reason: string;
  status: 'pending' | 'accepted' | 'done' | 'canceled';
  referred_at: string;
  accepted_at: string | null;
  note: string | null;
}

export interface GoalRow {
  id: number;
  plan_id: number;
  title: string;
  progress: number;
  status: string;
  due_on: string | null;
  note: string | null;
}

export interface PlanRow {
  id: number;
  student_id: number;
  case_id: number | null;
  title: string;
  description: string | null;
  start_on: string;
  end_on: string | null;
  status: string;
  visible_to_guardian: boolean;
  goals?: GoalRow[];
  student?: { id: number; first_name: string; last_name: string; student_code: string };
}

export interface SupportActionRow {
  id: number;
  student_id: number;
  case_id: number | null;
  kind: string;
  title: string;
  description: string | null;
  performed_on: string;
  result: string | null;
}

export interface ContactRow {
  id: number;
  student_id: number;
  channel: string;
  summary: string;
  contacted_at: string;
  guardian_notified: boolean;
  student?: { id: number; first_name: string; last_name: string };
}

export interface RiskRow {
  student: { id: number; full_name: string; student_code: string };
  level: 'high' | 'medium' | 'low';
  score: number;
  reasons: string[];
  metrics: {
    absences: number;
    unexcused: number;
    late: number;
    warnings: number;
    behavior_points: number;
    grade_recent: number | null;
    grade_drop: number | null;
    overdue_homework: number;
  };
}

export interface MyBehavior {
  student: { id: number; full_name: string };
  totals: { praise: number; warnings: number; points: number };
  records: { id: number; kind: string; title: string; description: string | null; points: number; occurred_on: string }[];
  plans: {
    id: number; title: string; description: string | null; start_on: string; end_on: string | null;
    status: string; progress: number; goals: { id: number; title: string; progress: number; status: string }[];
  }[];
}

export const BEHAVIOR_KIND_LABELS: Record<string, string> = {
  praise: 'تشویق',
  warning: 'تذکر',
  violation: 'تخلف',
  note: 'یادداشت',
};

export const CASE_STATUS_LABELS: Record<string, string> = {
  open: 'باز',
  monitoring: 'در پایش',
  closed: 'بسته',
};

export const PLAN_STATUS_LABELS: Record<string, string> = {
  active: 'در اجرا',
  completed: 'تکمیل‌شده',
  canceled: 'لغو‌شده',
};

export const SUPPORT_KIND_LABELS: Record<string, string> = {
  educational: 'آموزشی',
  financial: 'مالی',
  psychological: 'روانی',
  other: 'سایر',
};

export const CONTACT_CHANNEL_LABELS: Record<string, string> = {
  phone: 'تماس تلفنی',
  message: 'پیام',
  meeting: 'جلسه',
};

export function behaviorBadge(kind: string): string {
  switch (kind) {
    case 'praise':
    case 'completed':
    case 'accepted':
    case 'done':
      return 'badge badge-ok';
    case 'violation':
    case 'high':
      return 'badge badge-danger';
    case 'warning':
    case 'medium':
      return 'badge badge-warn';
    default:
      return 'badge';
  }
}
