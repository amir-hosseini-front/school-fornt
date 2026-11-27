# ماژول ۲۰ — امنیت و دسترسی (فرانت‌اند)
محتوای `frontend/` را روی پروژهٔ Angular کپی کنید (`app.routes.ts` و `core/nav.ts` جایگزین می‌شوند).
- مسیرها: `/security` (نمای کلی)، `roles`، `users`، `logs`، `settings`، `confidential`، `backups`، `account` و `privacy` (برای همهٔ کاربران) و `/security-verify` (تأیید دومرحله‌ای).
- `securityGateGuard` پس از ورود، در صورت لزوم به تأیید دومرحله‌ای، تغییر رمز یا پذیرش رضایت‌نامه هدایت می‌کند.
- محدودیت کلاس/درس از `/structure/classrooms|subjects|grades?all=1` گزینه‌ها را می‌خواند (فیلد `name` یا `title`).
