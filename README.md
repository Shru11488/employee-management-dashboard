# Employee Management Dashboard

A responsive React 19 and Vite employee operations dashboard for a junior frontend portfolio. It includes an admin directory, employee workspace, attendance tracking, leave workflows, reports, and light/dark themes.

## Live deployment

https://employee-management-dashboard-mocha.vercel.app/

## Features

- Admin employee CRUD with search, department/status filters, sorting, pagination, profile details, and confirmed deletion
- Photo upload preview with JPG, PNG, and WebP validation and a 750 KB size limit
- Employee registration and individual-password login
- Separate Admin and employee navigation and dashboards
- Employee check-in/check-out, personal attendance history, saved leave request history, and profile
- Employee dashboard, team directory, and attendance marking
- Employee leave submission, overlap prevention, request history, and status tracking
- Admin leave filtering, approval/rejection, and persisted rejection reasons
- Admin task CRUD, assignment, priorities, deadlines, employee progress, and filtering
- Employee task status updates, task history, and task-specific queries with Admin replies
- Admin and employee task metrics derived only from saved task records
- Department headcount, payroll, salary, and joining data derived from employee records
- CSV export using the current filtered employee list
- Persisted employee, session, theme, leave, attendance, task, and task discussion data
- Recoverable snapshots before updates to existing leave and task records
- Fresh browser origins receive a one-time fictional demo; malformed or existing records are preserved
- Deterministic employee/account loading and explicit storage write errors
- Account/profile relationship recovery and duplicate identity validation
- Private JSON backup export and validated, non-overwriting merge restore
- Responsive desktop, tablet, and mobile layouts
- Keyboard labels, visible focus styles, dialogs, and generic login errors

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@company.com` | `Admin@123` |
| Employee | `maya.chen@company.com` | `PortalDemo2026` |
| Employee | `ethan.brooks@company.com` | `TasksDemo2026` |
| Employee | `priya.nair@company.com` | `ReportsDemo2026` |

These are fictional portfolio-demo accounts. A fresh browser origin receives three fictional employee profiles with linked accounts and sample attendance, leave, task, and task-discussion records. The employee credentials above are for demonstration only. The Admin account remains available and cannot be registered through the employee signup flow.

## Technology

- React 19
- Vite
- JavaScript ES6+
- React Hooks and `useReducer`
- Plain CSS
- localStorage
- Node.js built-in test runner

## Architecture

The app is organized around reusable layout, table, modal, badge, and page components. Employee state is managed through a reducer, while small service modules handle localStorage. Pure validation, filtering, sorting, analytics, formatting, and CSV helpers live in `src/lib/employeeUtils.js`.

```text
src/
  components/  Shared UI and forms
  constants/   Navigation and storage constants
  lib/         Validation and business calculations
  pages/       Dashboard, employee, attendance, leave, tasks, reports, settings views
  reducers/    Employee CRUD state
  services/    Storage and session persistence
```

## Employee account flow

1. An administrator creates an employee profile.
2. An Admin-created profile starts with `accountStatus: "not_registered"`; seeded demo profiles are already linked to their demo accounts.
3. The employee opens Employee Sign Up and enters the exact company email and employee ID assigned by the administrator.
4. The employee creates an individual password.
5. The application stores a salted PBKDF2 password hash in browser localStorage and updates the employee profile to `registered`.
6. The employee signs in from the Sign In page and receives an employee session linked only when both normalized identity fields match.

Outside the one-time portfolio demo initialization, creating an employee profile never creates an account or leave request automatically. Duplicate registration is rejected. An exact profile/account match can safely reconcile an existing orphaned account without changing its credentials.

## Local setup

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Deployment

The project is a static Vite frontend and can be deployed to Vercel without a backend:

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

The repository does not require a custom Vercel routing configuration because navigation is handled within the React application. Vercel deployments and local development use separate browser origins and therefore have separate localStorage data.

## Quality checks

```bash
npm run lint
npm run test
npm run build
npm run preview
```

## Data and security

This application intentionally uses localStorage and client-side demo authentication; it is not a secure backend system. Employee records, separate account records, leave records, attendance changes, tasks and their discussions, the session, and theme preference persist in the browser. Employee passwords are stored as salted PBKDF2 hashes where browser Web Crypto is available, but browser-local hashing is not production-grade authentication.

On a genuinely fresh browser origin, the app initializes a fictional portfolio demo once. Existing app records (including partial or malformed records) prevent initialization; those records are not replaced, merged, or deleted. A recovery journal and per-key conflict checks protect an interrupted first-time initialization. After initialization, demo records persist through refresh and logout/login. Leave requests and tasks can still be created through their explicit role-specific workflows. These client-side checks are not server authorization. Real passwords, payroll information, and sensitive employee data should not be added to this demo.

## Browser data and recovery

- Employee, account, attendance, leave, task, session, and theme data are isolated by browser origin and browser profile.
- The localhost application does not share data with the Vercel deployment. Different devices and browsers do not share data.
- The fictional demo is initialized once only when no employee, account, attendance, leave, or task data already exists. Existing account credentials and records are not overwritten or re-seeded. A browser that already has app records will remain unchanged and show a notice instead of receiving demo records.
- The Admin Settings page provides JSON backup export and validated merge restore. Existing employee and account records are never replaced or removed by import.
- JSON exports include salted password hashes for account restoration. They contain no plaintext passwords, but exports are sensitive and must be kept private.
- Existing records are never automatically linked merely by matching employee IDs. A profile and account must match both normalized employee ID and email.
- Conflicting or orphaned accounts are shown in Admin Settings. The Admin can enter the missing profile details and reconcile an account without changing or exposing the account credentials.
- Account links are confirmed only by both normalized employee ID and email. An ID-only collision is shown as a conflict and is never linked automatically.
- Outside first-run demo seeding, employee profile creation does not create an account unless it exactly matches an existing account, in which case that original account is linked. Registered account counts come from active account records with stored credentials.
- Existing legacy leave requests and the separate leave-status map are read without rewriting. New leave decisions are stored on their requests, and existing leave data is snapshotted before updates.
- Tasks, status history, and task-scoped query/reply threads are stored together. Existing task data is snapshotted before updates, and malformed task or leave storage is reported without replacing it.
- After one-time demo initialization, attendance is shown from saved records or explicit employee check-in actions; empty user storage is not repopulated on refresh.

## Known limitations

- No backend or database
- No real backend authentication or server-side authorization; password protection is browser-local hashing only
- No multi-user synchronization
- Attendance, leave, and task workflows are browser-local and do not synchronize across users or devices
- Export is CSV only
- Project and performance metrics are not backed by configured business policies; leave quotas and balances display as "Not configured"
- Demo passwords are public portfolio credentials and must never be reused for personal accounts

## Future improvements

- Add an API and relational database
- Introduce server-side authentication and role enforcement
- Add real attendance, leave policy, and payroll services
- Add PDF reporting and audit logs
- Connect employee metrics to a verified business data service
