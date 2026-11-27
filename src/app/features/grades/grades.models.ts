export interface Scheme {
  id: number | null;
  name: string;
  type: 'numeric' | 'descriptive' | 'qualitative';
  min: number;
  max: number;
  pass: number;
  decimals: number;
  levels: { id: number; label: string; value: number }[];
}

export interface ExamRow {
  student: { id: number; full_name: string; student_code: string };
  score: { score: number | null; level_id: number | null; status: ScoreStatus; makeup_status: string; note: string | null } | null;
}

export type ScoreStatus = 'scored' | 'absent_excused' | 'absent_unexcused' | 'exempt';
export type ExamStatus = 'draft' | 'submitted' | 'approved' | 'returned';

export interface Exam {
  id: number;
  title: string;
  term_id: number;
  classroom_id: number;
  subject_id: number;
  assessment_type_id: number;
  exam_date: string | null;
  max_score: number;
  weight: number;
  period: 'midterm' | 'final';
  status: ExamStatus;
  return_note: string | null;
  classroom?: { id: number; name: string };
  subject?: { id: number; name: string };
  term?: { id: number; title: string };
  type?: { id: number; name: string; kind: string };
  staff?: { id: number; full_name: string };
  scored_count?: number;
}

export const EXAM_STATUS_LABELS: Record<ExamStatus, string> = {
  draft: 'پیش‌نویس',
  submitted: 'در انتظار تأیید',
  approved: 'تأیید شده',
  returned: 'برگشت‌خورده',
};

export function examStatusClass(s: string): string {
  switch (s) {
    case 'approved':
      return 'badge badge-ok';
    case 'submitted':
      return 'badge bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300';
    case 'returned':
      return 'badge bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300';
    default:
      return 'badge';
  }
}

export const SCORE_STATUS_LABELS: Record<ScoreStatus, string> = {
  scored: 'نمره',
  absent_excused: 'غایب موجه',
  absent_unexcused: 'غایب غیرموجه',
  exempt: 'معاف',
};

export const KIND_LABELS: Record<string, string> = { midterm: 'میان‌ترم', final: 'پایان‌ترم' };

export interface ReportCardData {
  kind: 'midterm' | 'final';
  template: { title: string; header: string; footer: string; principal: string; show_rank: boolean; show_class_average: boolean; school_name: string | null };
  student: { id: number; name: string; code: string; national_id: string | null; father_name: string | null; grade: string | null; classroom: string | null };
  term: { id: number; title: string; starts_on: string | null; ends_on: string | null };
  academic_year: { id: number; title: string | null };
  scheme: { type: string; max: number; pass: number; decimals: number };
  subjects: {
    subject_id: number;
    name: string;
    credits: number;
    final: number | null;
    level: string | null;
    passed: boolean | null;
    complete: boolean;
    class_average: number | null;
    exams: { title: string; score: number | null; max: number; weight: number; status: string }[];
  }[];
  term_average: number | null;
  term_level: string | null;
  class_average: number | null;
  rank: number | null;
  class_size: number;
  attendance: { days: number; late: number; excused: number; unexcused: number; percent: number } | null;
  rewards: { count: number; points: number; titles: string[] };
  year: { average: number | null; failed_subjects: number } | null;
  result: { status: 'promoted' | 'failed' | 'graduated'; reasons: string[] } | null;
  generated_at: string;
}

export const RESULT_LABELS: Record<string, string> = { promoted: 'قبول و ارتقا به پایه بعد', failed: 'مردود', graduated: 'قبول و فارغ‌التحصیل' };
