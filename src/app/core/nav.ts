export interface NavItem {
  label: string;
  path: string;
  icon: string;
  /** مجوز لازم برای دیدن آیتم (چند مجوز با | = یکی کافی است) */
  permission?: string;
  /** فعال‌بودن فقط با تطابق دقیق مسیر */
  exact?: boolean;
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

const VIEW = 'structure.view|structure.manage';
const STUDENTS = 'students.view|students.manage';
const STAFF = 'staff.view|staff.manage';
const PAYROLL = 'payroll.view|payroll.manage';
const ATTENDANCE = 'attendance.view|attendance.record|attendance.manage';
const GRADES = 'grades.view|grades.record|grades.approve|grades.manage';
const HOMEWORK = 'homework.view|homework.record|homework.manage';
const C_INBOX = 'comms.inbox|comms.manage';
const C_SEND = 'comms.send|comms.manage';
const C_TICKET = 'comms.ticket|comms.manage';
const TIMETABLE = 'timetable.view|timetable.manage';
const TT_MANAGE = 'timetable.manage';
const EXAMS = 'exams.view|exams.record|exams.manage';
const CLASSBOOK = 'classbook.view|classbook.record|classbook.manage';
const FINANCE = 'finance.view|finance.manage';

/** منوی کناری. با اضافه‌شدن هر ماژول، گروه آن اینجا اضافه می‌شود. */
/**
 * مسیرهایی که پوشهٔ ماژولشان در این پروژه نیست؛ منوی آن‌ها نمایش داده نمی‌شود.
 * پس از افزودن هر ماژول (و فعال‌کردن مسیرش در app.routes.ts) پیشوندش را از این فهرست بردارید.
 */
const UNAVAILABLE_PREFIXES: string[] = [];

const isAvailable = (path: string): boolean => !UNAVAILABLE_PREFIXES.some((p) => path === p || path.startsWith(p + '/'));

const ALL_NAV: NavGroup[] = [
  { items: [{ label: 'داشبورد', path: '/', icon: 'home' }] },
  {
    title: 'حضور و غیاب',
    items: [
      { label: 'حضور روزانه دانش‌آموزان', path: '/attendance/students', icon: 'users', permission: ATTENDANCE },
      { label: 'حضور کارکنان', path: '/attendance/staff', icon: 'user', permission: 'attendance.manage' },
      { label: 'هشدار غیبت و تأخیر', path: '/attendance/alerts', icon: 'calendar', permission: ATTENDANCE },
      { label: 'گزارش‌ها', path: '/attendance/reports', icon: 'layers', permission: ATTENDANCE },
      { label: 'درخواست‌های موجه‌سازی', path: '/attendance/requests', icon: 'book', permission: ATTENDANCE },
      { label: 'کلاس‌های فوق‌برنامه', path: '/attendance/extracurricular', icon: 'school', permission: 'attendance.manage' },
      { label: 'اعلان‌های والدین', path: '/attendance/notifications', icon: 'user', permission: 'attendance.manage' },
    ],
  },
  {
    title: 'تکالیف',
    items: [
      { label: 'تکالیف من', path: '/my/homework', icon: 'book', permission: 'homework.submit' },
      { label: 'تکالیف کلاس‌ها', path: '/homework', icon: 'book', permission: HOMEWORK, exact: true },
      { label: 'گزارش انجام تکالیف', path: '/homework/reports', icon: 'layers', permission: HOMEWORK },
    ],
  },
  {
    title: 'آزمون آنلاین',
    items: [
      { label: 'آزمون‌های من', path: '/my-exams', icon: 'book', permission: 'exams.take' },
      { label: 'آزمون‌های آنلاین', path: '/exams', icon: 'book', permission: EXAMS, exact: true },
      { label: 'بانک سؤال', path: '/exams/bank', icon: 'layers', permission: EXAMS },
    ],
  },
  {
    title: 'برنامه هفتگی',
    items: [
      { label: 'برنامه من', path: '/my-schedule', icon: 'calendar', permission: 'timetable.own' },
      { label: 'برنامه مطالعه من', path: '/my-study', icon: 'book', permission: 'timetable.study' },
      { label: 'برنامه کلاس‌ها و معلمان', path: '/timetable', icon: 'calendar', permission: TIMETABLE, exact: true },
      { label: 'ویرایش برنامه هفتگی', path: '/timetable/editor', icon: 'edit', permission: TT_MANAGE },
      { label: 'زنگ‌ها', path: '/timetable/periods', icon: 'layers', permission: TT_MANAGE },
      { label: 'تغییرات اضطراری', path: '/timetable/changes', icon: 'layers', permission: TT_MANAGE },
      { label: 'امتحانات و رویدادها', path: '/timetable/events', icon: 'calendar', permission: TIMETABLE },
      { label: 'تعطیلات', path: '/timetable/holidays', icon: 'calendar', permission: TIMETABLE },
      { label: 'تقویم آموزشی', path: '/timetable/calendar', icon: 'calendar', permission: TIMETABLE },
    ],
  },
  {
    title: 'کلاس آنلاین',
    items: [
      { label: 'کلاس‌های آنلاین', path: '/vc', icon: 'monitor', permission: 'vc.manage|vc.teach|vc.join', exact: true },
      { label: 'جلسه جدید', path: '/vc/new', icon: 'plus', permission: 'vc.manage|vc.teach' },
      { label: 'آرشیو ضبط‌ها', path: '/vc/recordings', icon: 'layers', permission: 'vc.manage|vc.teach|vc.join' },
    ],
  },
  {
    title: 'پنل کاربری',
    items: [
      { label: 'پنل دانش‌آموز', path: '/student', icon: 'school', permission: 'portal.student', exact: true },
      { label: 'نمرات و کارنامه', path: '/student/grades', icon: 'book', permission: 'portal.student' },
      { label: 'حضور و غیاب', path: '/student/attendance', icon: 'calendar', permission: 'portal.student' },
      { label: 'تکالیف و امتحان‌ها', path: '/student/tasks', icon: 'layers', permission: 'portal.student' },
      { label: 'فوق‌برنامه', path: '/student/extracurricular', icon: 'users', permission: 'portal.student' },
      { label: 'سرویس و خدمات جانبی', path: '/student/services', icon: 'school', permission: 'services.own' },
      { label: 'منابع درسی من', path: '/student/resources', icon: 'book', permission: 'content.study' },
      { label: 'پنل والدین', path: '/parent', icon: 'users', permission: 'portal.guardian', exact: true },
      { label: 'نمرات فرزند', path: '/parent/grades', icon: 'book', permission: 'portal.guardian' },
      { label: 'حضور و غیاب فرزند', path: '/parent/attendance', icon: 'calendar', permission: 'portal.guardian' },
      { label: 'تکالیف و آزمون‌ها', path: '/parent/tasks', icon: 'layers', permission: 'portal.guardian' },
      { label: 'درخواست‌های من', path: '/parent/requests', icon: 'edit', permission: 'portal.request' },
      { label: 'اردوها و رضایت‌نامه', path: '/parent/camps', icon: 'school', permission: 'portal.guardian' },
      { label: 'تنظیمات اعلان', path: '/parent/settings', icon: 'calendar', permission: 'portal.guardian' },
      { label: 'سوابق ارتباط', path: '/parent/history', icon: 'layers', permission: 'portal.guardian' },
      { label: 'شهریه و پرداخت', path: '/parent/fees', icon: 'book', permission: 'finance.pay' },
      { label: 'منابع فرزند', path: '/parent/resources', icon: 'book', permission: 'content.study' },
      { label: 'وضعیت رفتاری', path: '/parent/behavior', icon: 'user', permission: 'behavior.own' },
      { label: 'سرویس و خدمات جانبی', path: '/parent/services', icon: 'school', permission: 'services.own' },
    ],
  },
  {
    title: 'مدیریت پنل',
    items: [
      { label: 'درخواست‌های والدین', path: '/portal/requests', icon: 'edit', permission: 'portal.manage' },
      { label: 'مدیریت اردوها', path: '/portal/camps', icon: 'school', permission: 'portal.manage' },
    ],
  },
  {
    title: 'ارتباطات',
    items: [
      { label: 'صندوق پیام', path: '/comms/inbox', icon: 'users', permission: C_INBOX },
      { label: 'ارسال پیام و اطلاعیه', path: '/comms/compose', icon: 'plus', permission: C_SEND },
      { label: 'پیام‌های ارسالی', path: '/comms', icon: 'layers', permission: C_SEND, exact: true },
      { label: 'تیکت‌ها', path: '/comms/tickets', icon: 'book', permission: C_TICKET },
      { label: 'نظرسنجی‌ها', path: '/comms/surveys', icon: 'layers', permission: C_INBOX },
      { label: 'جلسات ملاقات', path: '/comms/meetings', icon: 'calendar', permission: C_INBOX },
      { label: 'قالب‌ها و تنظیمات', path: '/comms/settings', icon: 'edit', permission: 'comms.manage' },
    ],
  },
  {
    title: 'نمرات و کارنامه',
    items: [
      { label: 'آزمون‌ها و نمرات', path: '/grades/exams', icon: 'book', permission: GRADES },
      { label: 'تحلیل کلاس و افت تحصیلی', path: '/grades/class-stats', icon: 'layers', permission: GRADES },
      { label: 'کارنامه‌ها', path: '/grades/report-cards', icon: 'school', permission: GRADES },
      { label: 'اعتراض به نمره', path: '/grades/objections', icon: 'user', permission: GRADES },
      { label: 'تنظیمات نمره‌دهی', path: '/grades/settings', icon: 'calendar', permission: 'grades.manage' },
    ],
  },
  {
    title: 'دفتر کلاسی',
    items: [
      { label: 'جلسات کلاس', path: '/classbook', icon: 'book', permission: CLASSBOOK, exact: true },
      { label: 'گزارش‌های کلاسی', path: '/classbook/reports', icon: 'layers', permission: CLASSBOOK },
      { label: 'برنامه درسی مصوب', path: '/classbook/curriculum', icon: 'calendar', permission: 'classbook.manage' },
    ],
  },
  {
    title: 'دانش‌آموزان',
    items: [{ label: 'دانش‌آموزان', path: '/students', icon: 'users', permission: STUDENTS }],
  },
  {
    title: 'کارکنان',
    items: [
      { label: 'معلمان و کارکنان', path: '/staff', icon: 'user', permission: STAFF },
      { label: 'مرخصی و مأموریت', path: '/hr/leaves', icon: 'calendar', permission: STAFF },
      { label: 'جانشین معلم', path: '/hr/substitutions', icon: 'users', permission: STAFF },
      { label: 'جلسات معلمان', path: '/hr/meetings', icon: 'calendar', permission: STAFF },
    ],
  },
  {
    title: 'حقوق و دستمزد',
    items: [{ label: 'فیش‌های حقوقی', path: '/payroll', icon: 'book', permission: PAYROLL }],
  },
  {
    title: 'سرویس و خدمات جانبی',
    items: [
      { label: 'نمای کلی', path: '/services', icon: 'home', permission: 'services.view|services.manage', exact: true },
      { label: 'سرویس مدرسه', path: '/services/transport', icon: 'users', permission: 'services.view|services.manage' },
      { label: 'ثبت سوار/پیاده', path: '/services/boarding', icon: 'calendar', permission: 'services.transport|services.manage' },
      { label: 'منو و سفارش غذا', path: '/services/food', icon: 'book', permission: 'services.view|services.manage' },
      { label: 'حساسیت‌های غذایی', path: '/services/allergies', icon: 'user', permission: 'services.allergies' },
      { label: 'بوفه', path: '/services/buffet', icon: 'layers', permission: 'services.view|services.manage', exact: true },
      { label: 'شرکت‌کنندگان اردو', path: '/services/camps', icon: 'school', permission: 'services.view|services.manage' },
      { label: 'کلاس‌های جانبی', path: '/services/classes', icon: 'edit', permission: 'services.view|services.manage' },
    ],
  },
  {
    title: 'گزارش‌ها و داشبورد',
    items: [
      { label: 'داشبورد مدیریتی', path: '/reports', icon: 'home', permission: 'reports.view|reports.finance|reports.manage', exact: true },
      { label: 'گزارش‌ها', path: '/reports/catalog', icon: 'layers', permission: 'reports.view|reports.finance|reports.manage' },
      { label: 'گزارش‌های ارسالی', path: '/reports/schedules', icon: 'calendar', permission: 'reports.view|reports.finance|reports.manage' },
      { label: 'شاخص‌های عملکرد', path: '/reports/kpis', icon: 'school', permission: 'reports.manage' },
    ],
  },
  {
    title: 'امنیت و دسترسی',
    items: [
      { label: 'نمای کلی امنیت', path: '/security', icon: 'home', permission: 'security.view', exact: true },
      { label: 'نقش‌ها و مجوزها', path: '/security/roles', icon: 'layers', permission: 'security.roles' },
      { label: 'کاربران و دسترسی‌ها', path: '/security/users', icon: 'users', permission: 'security.roles|security.users' },
      { label: 'سوابق و رویدادها', path: '/security/logs', icon: 'book', permission: 'security.logs' },
      { label: 'پرونده‌های محرمانه', path: '/security/confidential', icon: 'user', permission: 'security.confidential' },
      { label: 'نسخه‌های قبلی رکوردها', path: '/security/versions', icon: 'edit', permission: 'security.versions' },
      { label: 'پشتیبان‌گیری', path: '/security/backups', icon: 'school', permission: 'security.backup' },
      { label: 'تنظیمات امنیتی', path: '/security/settings', icon: 'edit', permission: 'security.settings' },
      { label: 'سلامت و خطاها', path: '/platform/health', icon: 'layers', permission: 'platform.health' },
      { label: 'مدیریت فایل‌ها', path: '/platform/settings', icon: 'download', permission: 'platform.settings' },
    ],
  },
  {
    title: 'اداری و گردش کار',
    items: [
      { label: 'کارتابل من', path: '/workflow', icon: 'home', permission: 'workflow.use|workflow.view|workflow.manage', exact: true },
      { label: 'درخواست‌ها و تأیید', path: '/workflow/requests', icon: 'edit', permission: 'workflow.use|workflow.view|workflow.manage' },
      { label: 'وظایف', path: '/workflow/tasks', icon: 'calendar', permission: 'workflow.use|workflow.view|workflow.manage' },
      { label: 'جلسات و صورت‌جلسه', path: '/workflow/meetings', icon: 'users', permission: 'workflow.use|workflow.view|workflow.manage' },
      { label: 'نامه‌های ورودی/خروجی', path: '/workflow/letters', icon: 'book', permission: 'workflow.view|workflow.manage' },
      { label: 'آرشیو و جست‌وجو', path: '/workflow/archive', icon: 'layers', permission: 'workflow.view|workflow.manage' },
      { label: 'مجوزهای اداری', path: '/workflow/permits', icon: 'school', permission: 'workflow.view|workflow.manage' },
      { label: 'فرم‌ها و فرآیندها', path: '/workflow/forms', icon: 'user', permission: 'workflow.manage' },
    ],
  },
  {
    title: 'انبار و دارایی‌ها',
    items: [
      { label: 'نمای کلی', path: '/inventory', icon: 'home', permission: 'inventory.view|inventory.manage', exact: true },
      { label: 'اموال و تجهیزات', path: '/inventory/assets', icon: 'layers', permission: 'inventory.view|inventory.manage' },
      { label: 'اموال من', path: '/inventory/my', icon: 'user', permission: 'inventory.request|inventory.view|inventory.manage' },
      { label: 'درخواست تعمیر', path: '/inventory/maintenance', icon: 'edit', permission: 'inventory.request|inventory.view|inventory.manage' },
      { label: 'انبار و موجودی', path: '/inventory/stock', icon: 'book', permission: 'inventory.view|inventory.manage' },
      { label: 'درخواست خرید', path: '/inventory/purchases', icon: 'calendar', permission: 'inventory.request|inventory.view|inventory.manage' },
      { label: 'گزارش هزینه و استهلاک', path: '/inventory/reports', icon: 'school', permission: 'inventory.view|inventory.manage' },
      { label: 'محل‌های نگهداری', path: '/inventory/locations', icon: 'users', permission: 'inventory.view|inventory.manage' },
    ],
  },
  {
    title: 'انضباط و مشاوره',
    items: [
      { label: 'رویدادهای رفتاری', path: '/behavior', icon: 'user', permission: 'behavior.view|behavior.manage', exact: true },
      { label: 'پرونده‌های مشاوره', path: '/behavior/cases', icon: 'book', permission: 'counseling.view|counseling.manage' },
      { label: 'تحلیل ریسک', path: '/behavior/risk', icon: 'layers', permission: 'behavior.view|behavior.manage' },
    ],
  },  {
    title: 'محتوا و کتابخانه',
    items: [
      { label: 'محتواهای آموزشی', path: '/content', icon: 'book', permission: 'content.manage', exact: true },
      { label: 'مسیرهای یادگیری', path: '/content/paths', icon: 'layers', permission: 'content.manage' },
      { label: 'کتابخانه', path: '/content/library', icon: 'school', permission: 'library.view|library.manage' },
    ],
  },  {
    title: 'مالی و شهریه',
    items: [
      { label: 'داشبورد مالی', path: '/finance', icon: 'layers', permission: FINANCE, exact: true },
      { label: 'تعرفه‌های شهریه', path: '/finance/plans', icon: 'book', permission: 'finance.manage' },
      { label: 'شهریه دانش‌آموزان', path: '/finance/fees', icon: 'users', permission: FINANCE },
      { label: 'پرداخت‌ها', path: '/finance/payments', icon: 'layers', permission: FINANCE },
      { label: 'هزینه‌ها', path: '/finance/expenses', icon: 'calendar', permission: 'finance.manage' },
      { label: 'گزارش چاپی', path: '/finance/report', icon: 'print', permission: FINANCE },
    ],
  },  {
    title: 'ساختار مدرسه',
    items: [
      { label: 'سال‌های تحصیلی', path: '/structure/academic-years', icon: 'calendar', permission: VIEW },
      { label: 'ترم‌ها', path: '/structure/terms', icon: 'calendar', permission: VIEW },
      { label: 'مقاطع', path: '/structure/stages', icon: 'layers', permission: VIEW },
      { label: 'پایه‌ها', path: '/structure/grades', icon: 'layers', permission: VIEW },
      { label: 'کلاس‌ها', path: '/structure/classrooms', icon: 'school', permission: VIEW },
      { label: 'دروس', path: '/structure/subjects', icon: 'book', permission: VIEW },
    ],
  },
  {
    title: 'حساب کاربری',
    items: [
      { label: 'امنیت حساب من', path: '/security/account', icon: 'user' },
      { label: 'حریم خصوصی و رضایت‌نامه', path: '/security/privacy', icon: 'book' },
      { label: 'اعلان‌ها', path: '/platform/notifications', icon: 'calendar' },
      { label: 'همگام‌سازی آفلاین', path: '/platform/sync', icon: 'upload' },
      { label: 'راهنمای استفاده', path: '/platform/help', icon: 'book' },
      { label: 'ورود گروهی از فایل', path: '/platform/import', icon: 'upload', permission: 'staff.manage|timetable.manage' },
    ],
  },
];

export const NAV: NavGroup[] = ALL_NAV.map((g) => ({ ...g, items: g.items.filter((i) => isAvailable(i.path)) })).filter((g) => g.items.length > 0);
