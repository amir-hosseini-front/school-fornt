export type HwState = 'not_done' | 'overdue' | 'submitted' | 'reviewed' | 'needs_revision';

export const STATE_LABELS: Record<HwState, string> = {
  not_done: 'انجام‌نشده',
  overdue: 'گذشته از مهلت',
  submitted: 'ارسال‌شده',
  reviewed: 'بررسی‌شده',
  needs_revision: 'نیازمند اصلاح',
};

export function stateClass(s: string): string {
  switch (s) {
    case 'reviewed':
      return 'badge badge-ok';
    case 'submitted':
      return 'badge bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300';
    case 'needs_revision':
      return 'badge bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
    case 'overdue':
      return 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300';
    default:
      return 'badge';
  }
}

export interface HwFile {
  id: number;
  original_name: string;
  size: number;
  mime: string | null;
}

export interface Question {
  id?: number;
  text: string;
  options: string[];
  correct_index?: number;
  points: number | null;
}

export interface Homework {
  id: number;
  title: string;
  description: string | null;
  kind: 'regular' | 'quiz';
  assigned_on: string | null;
  due_at: string;
  max_score: number | null;
  allow_resubmit: boolean;
  target: 'class' | 'students';
  remind_hours: number;
  recurrence: string;
  classroom_id: number;
  subject_id: number;
  classroom?: { id: number; name: string };
  subject?: { id: number; name: string };
  staff?: { id: number; full_name: string };
  questions?: Question[];
  submitted_count?: number;
  target_count?: number;
}

export interface MyItem {
  id: number;
  title: string;
  kind: 'regular' | 'quiz';
  subject: string | null;
  teacher: string | null;
  due_at: string;
  max_score: number | null;
  state: HwState;
  score: number | null;
  is_late: boolean;
}
