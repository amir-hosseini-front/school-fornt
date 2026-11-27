export interface PortalStudent {
  id: number;
  full_name: string;
  student_code: string;
  photo_url: string | null;
  classroom: string | null;
  grade: string | null;
  mobile?: string | null;
}

export interface PortalSummary {
  attendance_rate: number | null;
  absences_month: number;
  late_month: number;
  pending_homework: number;
  overdue_homework: number;
  unread_messages: number;
  open_requests: number;
  pending_consents: number;
  gpa: number | null;
}

export interface UpcomingItem {
  kind: 'exam' | 'homework' | 'camp' | 'event';
  title: string;
  at: string | null;
  meta: string | null;
}

export interface RecentGrade {
  subject: string;
  title: string;
  score: number | null;
  max_score: number;
  date: string | null;
}

export interface CampBadge {
  id: number;
  title: string;
  starts_at: string | null;
  consent_deadline: string | null;
  cost: number;
  consent: 'approved' | 'rejected' | null;
}

export interface Overview {
  role: 'student' | 'guardian' | 'manager';
  students: PortalStudent[];
  student: PortalStudent;
  summary: PortalSummary;
  upcoming: UpcomingItem[];
  recent_grades: RecentGrade[];
  camps: CampBadge[];
}

export interface GradeExam {
  id: number;
  score_id: number;
  subject: string;
  title: string;
  assessment_type: string | null;
  term: string | null;
  period: string | null;
  date: string | null;
  score: number | null;
  max_score: number;
  normalized: number | null;
  status: string;
  note: string | null;
}

export interface GradesPayload {
  student: PortalStudent;
  exams: GradeExam[];
  by_subject: { subject: string; average: number; count: number }[];
  report_cards: { id: number; kind: string; term: number | null; is_current: boolean; issued_at: string | null; average: number | null }[];
  gpa: number | null;
}

export interface AttendanceRecord {
  date: string;
  status: 'present' | 'late' | 'excused' | 'unexcused';
  arrival_time: string | null;
  departure_time: string | null;
  late_minutes: number | null;
  early_leave: boolean;
  reason: string | null;
}

export interface AbsenceRequestRow {
  id: number;
  from_date: string;
  to_date: string;
  reason: string;
  status: string;
  channel: string;
  decision_note: string | null;
}

export interface AttendancePayload {
  student: PortalStudent;
  summary: { present: number; late: number; excused: number; unexcused: number; total: number; absent: number; rate: number | null };
  records: AttendanceRecord[];
  requests: AbsenceRequestRow[];
  range: { from: string; to: string };
}

export interface HomeworkRow {
  id: number;
  title: string;
  subject: string | null;
  teacher: string | null;
  due_at: string | null;
  state: string;
  score: number | null;
  max_score: number | null;
}

export interface OnlineExamRow {
  id: number;
  title: string;
  subject: string | null;
  teacher: string | null;
  starts_at: string | null;
  ends_at: string | null;
  duration_minutes: number | null;
  mode: string;
}

export interface TasksPayload {
  student: PortalStudent;
  homework: HomeworkRow[];
  exams: OnlineExamRow[];
}

export interface CampRow {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string | null;
  ends_at: string | null;
  cost: number;
  capacity: number | null;
  consent_deadline: string | null;
  status: 'draft' | 'published' | 'closed';
  classroom_id: number | null;
  grade_id: number | null;
  consents: { approved: number; rejected: number; total: number; audience: number | null };
  my: { student_id: number; student: string | null; decision: string; signed_name: string | null; signed_at: string | null; note: string | null }[];
}

export interface ConsentRow {
  student: PortalStudent;
  decision: 'approved' | 'rejected' | 'pending';
  signed_name: string | null;
  signed_at: string | null;
  note: string | null;
}

export interface PortalRequestRow {
  id: number;
  student_id: number;
  student?: { id: number; first_name: string; last_name: string; student_code: string; full_name?: string };
  type: 'certificate' | 'leave' | 'meeting';
  subject: string;
  body: string | null;
  from_date: string | null;
  to_date: string | null;
  preferred_at: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'canceled';
  decision_note: string | null;
  created_at: string;
}

export interface PrefCategory {
  key: string;
  label: string;
  inapp: boolean;
  sms: boolean;
  email: boolean;
}

export interface PrefsPayload {
  categories: PrefCategory[];
  students: PortalStudent[];
  school: { quiet_start: string; quiet_end: string; urgent_bypass: boolean; sms_enabled: boolean; email_enabled: boolean; allow_parent_message: boolean; allow_student_message: boolean } | null;
}

export interface HistoryRow {
  at: string | null;
  kind: 'message' | 'thread' | 'meeting' | 'request' | 'consent' | string;
  title: string;
  body: string | null;
  meta: string | null;
  status: string | null;
}

export interface HistoryPayload {
  data: HistoryRow[];
  students: PortalStudent[];
}

export const REQUEST_TYPE_LABELS: Record<string, string> = {
  certificate: 'گواهی اشتغال به تحصیل',
  leave: 'مرخصی',
  meeting: 'وقت ملاقات',
};

export const REQUEST_STATUS_LABELS: Record<string, string> = {
  pending: 'در انتظار بررسی',
  approved: 'تأیید شده',
  rejected: 'رد شده',
  canceled: 'لغو شده',
};

export const ATTENDANCE_LABELS: Record<string, string> = {
  present: 'حاضر',
  late: 'تأخیر',
  excused: 'غیبت موجه',
  unexcused: 'غیبت غیرموجه',
};

export const CAMP_STATUS_LABELS: Record<string, string> = {
  draft: 'پیش‌نویس',
  published: 'منتشرشده',
  closed: 'بسته',
};

export const TASK_STATE_LABELS: Record<string, string> = {
  not_done: 'انجام نشده',
  overdue: 'عقب‌افتاده',
  submitted: 'ارسال شده',
  reviewed: 'بررسی شده',
  needs_revision: 'نیازمند اصلاح',
};

export function statusBadge(status: string): string {
  switch (status) {
    case 'approved':
    case 'present':
    case 'reviewed':
      return 'badge badge-ok';
    case 'rejected':
    case 'unexcused':
    case 'overdue':
      return 'badge badge-danger';
    case 'pending':
    case 'late':
    case 'needs_revision':
      return 'badge badge-warn';
    default:
      return 'badge';
  }
}
