export interface Roster {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  student_code: string;
  photo_url: string | null;
}

export interface MyContext {
  is_manager: boolean;
  staff: { id: number; full_name: string } | null;
  academic_year: { id: number; title: string } | null;
  assignments: {
    id: number;
    classroom_id: number;
    subject_id: number;
    classroom?: { id: number; name: string; grade_id: number };
    subject?: { id: number; name: string };
  }[];
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceRow {
  student_id: number;
  status: AttendanceStatus;
  participation: number | null;
  note: string | null;
  student?: Roster;
}

export interface ClassSession {
  id: number;
  academic_year_id: number;
  classroom_id: number;
  subject_id: number;
  staff_id: number;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  status: 'held' | 'not_held';
  not_held_reason: string | null;
  topic: string | null;
  content: string | null;
  curriculum_item_id: number | null;
  classroom?: { id: number; name: string; grade_id: number };
  subject?: { id: number; name: string };
  staff?: { id: number; full_name: string };
  curriculum_item?: { id: number; title: string } | null;
  attendances?: AttendanceRow[];
  activities?: Activity[];
  present_count?: number;
  absent_count?: number;
  late_count?: number;
}

export interface Activity {
  id: number;
  classroom_id: number;
  session_id: number | null;
  type: 'group' | 'project' | 'other';
  title: string;
  description: string | null;
  activity_date: string;
  students?: { id: number; full_name: string }[];
}

export interface Attachment {
  id: number;
  original_name: string;
  mime: string | null;
  size: number;
  created_at: string;
}

export interface StudentNote {
  id: number;
  category: 'note' | 'educational' | 'behavioral';
  visibility: 'private' | 'school';
  body: string;
  created_at: string;
  mine?: boolean;
  author?: { id: number; name: string };
}

export interface PendingSession {
  id: string;
  userId: number;
  label: string;
  createdAt: number;
  payload: any;
  error?: string;
}

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: 'حاضر',
  absent: 'غایب',
  late: 'تأخیر',
  excused: 'موجه',
};
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

export const NOTE_CATEGORY_LABELS: Record<string, string> = { note: 'یادداشت', educational: 'مشکل آموزشی', behavioral: 'مشکل رفتاری' };
export const ACTIVITY_TYPE_LABELS: Record<string, string> = { group: 'فعالیت گروهی', project: 'پروژه کلاسی', other: 'سایر' };

export function attendanceBadgeClass(status: string): string {
  switch (status) {
    case 'present':
      return 'badge badge-ok';
    case 'absent':
      return 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300';
    case 'late':
      return 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
    default:
      return 'badge bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300';
  }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
