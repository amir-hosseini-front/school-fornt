export type QType = 'mcq' | 'true_false' | 'fill_blank' | 'matching' | 'essay';
export type Difficulty = 'easy' | 'medium' | 'hard';

export const QTYPE_LABELS: Record<QType, string> = {
  mcq: 'چهارگزینه‌ای',
  true_false: 'درست/غلط',
  fill_blank: 'جای‌خالی',
  matching: 'وصل‌کردنی',
  essay: 'تشریحی',
};

export const DIFF_LABELS: Record<Difficulty, string> = { easy: 'آسان', medium: 'متوسط', hard: 'دشوار' };

export const MODE_LABELS: Record<string, string> = { timed: 'زمان‌دار', practice: 'تمرینی' };

export const FLAG_LABELS: Record<string, string> = {
  too_easy: 'بیش از حد آسان',
  too_hard: 'بیش از حد دشوار',
  weak_discrimination: 'تمایز ضعیف',
  negative_discrimination: 'تمایز منفی (بررسی کلید)',
};

export const QUALITY_LABELS: Record<string, string> = {
  excellent: 'عالی',
  good: 'خوب',
  acceptable: 'قابل قبول',
  weak: 'ضعیف',
  insufficient: 'داده کافی نیست',
};

/** داده وابسته به نوع سؤال */
export interface QData {
  options?: string[];
  correct?: number | boolean;
  blanks?: string[][];
  pairs?: { left: string; right: string }[];
  guide?: string | null;
}

export interface BankQuestion {
  id: number;
  subject_id: number;
  grade_id: number | null;
  chapter: string | null;
  topic: string | null;
  type: QType;
  text: string;
  data: QData;
  explanation: string | null;
  default_points: number;
  difficulty: Difficulty;
  has_media: boolean;
  media_mime: string | null;
  media_name: string | null;
  created_by: number | null;
  subject?: { id: number; name: string };
  grade?: { id: number; name: string } | null;
  usage_count?: number;
  answered_count?: number;
  correct_count?: number;
}

export interface ExamQuestionFull {
  id: number;
  question_id: number | null;
  sort_order: number;
  type: QType;
  text: string;
  data: QData;
  explanation: string | null;
  points: number;
  has_media: boolean;
  media_mime: string | null;
  media_name: string | null;
}

export interface Exam {
  id: number;
  title: string;
  description: string | null;
  mode: 'timed' | 'practice';
  starts_at: string | null;
  ends_at: string | null;
  duration_minutes: number | null;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  negative_ratio: number;
  show_result: 'immediate' | 'after_review';
  show_answers: boolean;
  max_attempts: number | null;
  track_activity: boolean;
  target: 'class' | 'students';
  is_published: boolean;
  total_points: number;
  classroom_id: number;
  subject_id: number;
  classroom?: { id: number; name: string };
  subject?: { id: number; name: string };
  staff?: { id: number; full_name: string };
  questions_count?: number;
  attempts_count?: number;
  target_count?: number;
}

export interface AttemptSummary {
  id: number;
  attempt_no: number;
  status: 'in_progress' | 'submitted' | 'graded';
  score: number | null;
  pending_manual: number;
  submitted_at: string | null;
  auto_submitted: boolean;
  result_released: boolean;
  activity: Record<string, number>;
}

export interface ParticipantRow {
  student: { id: number; full_name: string; student_code: string };
  best_score: number | null;
  attempts: AttemptSummary[];
}

// ---------- پنل دانش‌آموز ----------

export interface MyExamItem {
  id: number;
  title: string;
  subject: string | null;
  teacher: string | null;
  mode: 'timed' | 'practice';
  starts_at: string | null;
  ends_at: string | null;
  duration_minutes: number | null;
  total_points: number;
  questions_count: number | null;
  max_attempts: number | null;
  window: 'upcoming' | 'open' | 'closed';
  attempts_used: number;
  running_attempt_id: number | null;
  can_start: boolean;
  reason: string | null;
  best_score: number | null;
  has_pending_result: boolean;
  server_now: string;
}

/** سؤال برای دانش‌آموز (بدون پاسخ صحیح) */
export interface PublicQuestion {
  id: number;
  type: QType;
  text: string;
  points: number;
  has_media: boolean;
  media_mime: string | null;
  options?: { i: number; text: string }[];
  blank_count?: number;
  lefts?: { i: number; text: string }[];
  rights?: { i: number; text: string }[];
}

export function stateLabel(window: string, running: boolean): string {
  if (running) return 'در حال انجام';
  return window === 'upcoming' ? 'به‌زودی' : window === 'closed' ? 'پایان‌یافته' : 'باز';
}

/** متن پاسخ دانش‌آموز برای نمایش به معلم */
export function responseText(q: ExamQuestionFull, r: any): string {
  const none = '— بدون پاسخ —';
  switch (q.type) {
    case 'mcq':
      return r === null || r === undefined ? none : (q.data.options?.[r] ?? none);
    case 'true_false':
      return r === null || r === undefined ? none : r ? 'درست' : 'غلط';
    case 'fill_blank': {
      const list: string[] = Array.isArray(r) ? r : [];
      if (!list.some((x) => x)) return none;
      return list.map((x, i) => `${i + 1}) ${x || '—'}`).join('   ');
    }
    case 'matching': {
      const pairs = q.data.pairs ?? [];
      if (!r || !Object.keys(r).length) return none;
      return pairs.map((p, i) => `${p.left} ← ${r[i] !== undefined && pairs[r[i]] ? pairs[r[i]].right : '—'}`).join('\n');
    }
    default:
      return r ? String(r) : none;
  }
}

/** پاسخ صحیح (برای معلم) */
export function correctText(q: ExamQuestionFull): string {
  switch (q.type) {
    case 'mcq':
      return q.data.options?.[q.data.correct as number] ?? '';
    case 'true_false':
      return q.data.correct ? 'درست' : 'غلط';
    case 'fill_blank':
      return (q.data.blanks ?? []).map((b, i) => `${i + 1}) ${b.join(' / ')}`).join('   ');
    case 'matching':
      return (q.data.pairs ?? []).map((p) => `${p.left} ← ${p.right}`).join('\n');
    default:
      return q.data.guide ?? '';
  }
}

export function extractError(e: any, fallback: string): string {
  const errors = e?.error?.errors;
  if (errors) {
    const first = Object.values(errors)[0] as string[];
    if (first?.[0]) return first[0];
  }
  return e?.error?.message || fallback;
}
