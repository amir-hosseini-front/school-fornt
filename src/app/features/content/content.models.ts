export interface ContentFileRow {
  id: number;
  item_id?: number;
  url: string | null;
  original_name: string | null;
  mime: string | null;
  size: number;
  is_link?: boolean;
}

export interface ContentItemRow {
  id: number;
  kind: string;
  title: string;
  description: string | null;
  subject_id: number | null;
  grade_id: number | null;
  classroom_id: number | null;
  subject?: { id: number; name: string } | null;
  grade?: { id: number; name: string } | null;
  classroom?: { id: number; name: string } | null;
  is_published: boolean;
  allow_download: boolean;
  tags: string | null;
  cards?: { front: string; back: string }[] | null;
  files?: ContentFileRow[];
  files_count?: number;
  progress_count?: number;
}

export interface StudentItem {
  id: number;
  kind: string;
  title: string;
  subject: string | null;
  grade: string | null;
  allow_download: boolean;
  files_count: number;
  progress: { status: 'not_started' | 'in_progress' | 'completed'; percent: number };
}

export interface StudentItemDetail extends StudentItem {
  description: string | null;
  cards: { front: string; back: string }[];
  files: { id: number; name: string; is_link: boolean; url: string | null; mime: string | null; size: number; downloadable: boolean }[];
}

export interface ContentPathRow {
  id: number;
  title: string;
  description: string | null;
  subject_id: number | null;
  grade_id: number | null;
  is_published: boolean;
  items: { id: number; title: string }[];
  items_count?: number;
}

export interface StudentPath {
  id: number;
  title: string;
  description: string | null;
  items: StudentItem[];
  total: number;
  completed: number;
  percent: number;
}

export interface LibraryBookRow {
  id: number;
  title: string;
  author: string | null;
  isbn: string | null;
  category: string;
  grade_id: number | null;
  publisher: string | null;
  year: number | null;
  copies_total: number;
  copies_available: number;
  shelf: string | null;
  description: string | null;
  is_active: boolean;
  active_loans?: number;
  overdue_loans?: number;
}

export interface LoanRow {
  id: number;
  book: { id: number; title: string; author: string | null } | null;
  student?: { id: number; first_name: string; last_name: string; student_code: string };
  borrowed_at: string;
  due_at: string;
  returned_at: string | null;
  status: 'active' | 'returned' | 'lost';
  renewals: number;
  overdue_days?: number;
  fine_amount: number;
  fine_paid: boolean;
  note?: string | null;
}

export interface ReservationRow {
  id: number;
  book: { id: number; title: string } | null;
  student?: { id: number; first_name: string; last_name: string; student_code: string };
  status: 'waiting' | 'ready' | 'canceled' | 'fulfilled';
  created_at: string;
}

export interface MyLoans {
  student: { id: number; full_name: string };
  loans: LoanRow[];
  reservations: { id: number; book: { id: number; title: string } | null; status: string; created_at: string }[];
  fine_total: number;
}

export const CONTENT_KIND_LABELS: Record<string, string> = {
  document: 'جزوه',
  video: 'ویدئو',
  audio: 'صوت',
  presentation: 'ارائه',
  book: 'کتاب',
  link: 'لینک',
  flashcards: 'فلش‌کارت',
};

export const BOOK_CATEGORY_LABELS: Record<string, string> = {
  story: 'داستان',
  science: 'علمی',
  reference: 'مرجع',
  religion: 'دینی',
  art: 'هنر',
  other: 'سایر',
};

export const LOAN_STATUS_LABELS: Record<string, string> = {
  active: 'در امانت',
  returned: 'بازگردانده',
  lost: 'مفقود',
  waiting: 'در انتظار',
  ready: 'آماده تحویل',
  canceled: 'لغو‌شده',
  fulfilled: 'تحویل‌شده',
};

export function contentBadge(status: string): string {
  switch (status) {
    case 'completed':
    case 'returned':
    case 'ready':
      return 'badge badge-ok';
    case 'overdue':
    case 'lost':
      return 'badge badge-danger';
    case 'in_progress':
    case 'active':
    case 'waiting':
      return 'badge badge-warn';
    default:
      return 'badge';
  }
}
