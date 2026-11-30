# Forms Management System

## Setup
1. Create a Supabase project and run `database.sql` in the SQL editor.
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `js/supabase.js`.
3. In Supabase Authentication, create the first user (or enable sign-ups and register one). Promote that user's profile to administrator in the SQL editor:
   ```sql
   update public.profiles set role = 'admin' where email = lower('admin@example.com');
   ```
4. Serve the folder with a static server that supports extensionless page routes (e.g. `npx serve .`) and sign in at `index.html` with that Supabase account. Email confirmation and password-reset behavior follow your Supabase Auth settings.

## Features
- Create/Edit/Save DR, PR, PO forms
- Sample-inspired DR, PR, and PO data-entry and document layouts
- Dynamic item rows with calculated amounts and retained accounting/approval details
- PO stock/property numbers included in preview and Excel export
- Search and filter saved records
- Selective record printing and PDF/Excel exports
- Filtered reports with monthly/yearly and status summaries
- PDF preview, download, print
- Supabase Auth profile, email, password, and TOTP two-factor settings
- Per-account theme, locale, time zone, date/number formatting, and notification preferences

DR, PR, and PO records are stored in this browser's LocalStorage. Supabase is used for authentication and account profile settings. Email alerts are saved as a preference but require a server-side delivery workflow; browser alerts work only while the app is open and are not web push.

## Structure
See project prompt.
