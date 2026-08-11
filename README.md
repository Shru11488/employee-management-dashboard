# Employee Management Dashboard

A portfolio-ready React + Vite dashboard for managing employee records, team analytics, attendance, leave requests, and role-based employee workflows.

## Features

- Role-based login with Admin and Employee modes
- Persistent employee records using a mock `localStorage` API layer
- Multi-section frontend with Dashboard, Employees, Attendance, Leave, Reports, and Settings
- Add, edit, delete, search, filter, sort, and paginate employees
- Employee profile panel with salary history and document placeholders for admins
- Employee-side dashboard with personal tasks, projects, leave balance, salary roll, and growth
- Employee directory privacy so employees only see contact info and job roles
- Attendance marking with daily check-in status visibility
- Leave request form with admin approval/rejection actions
- Reports page with department payroll and headcount summaries
- Profile photo upload stored with employee records
- Department distribution, salary overview, and hiring growth charts
- CSV export for the current filtered employee list
- Light and dark themes
- Responsive dashboard layout
- Unit tests for validation, filtering, sorting, analytics, and CSV generation

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@company.com` | `Admin@123` |
| Employee | `aarav@company.com` | `Employee@123` |

Admin can manage employee records. Employee users can view their own dashboard, mark attendance, submit leave requests, view reports, and browse limited coworker contact details.

## Tech Stack

- React 19
- Vite
- JavaScript
- Plain CSS
- Node test runner for pure business logic tests

## Getting Started

```bash
npm install
npm run dev
```

## Quality Checks

```bash
npm run lint
npm run test
npm run build
```

## Project Structure

```text
src/
  components/   Reusable UI pieces
  constants/    Shared app constants
  data/         Seed employee data
  lib/          Validation, analytics, formatting, and export helpers
  pages/        Dashboard, Employees, Attendance, Leave, Reports, Settings
  reducers/     Employee CRUD reducer
  services/     localStorage persistence helpers
```

## Portfolio Notes

This project demonstrates product-style React work without requiring external services. The persistence layer is intentionally easy to replace with Firebase, Supabase, or an Express API later because employee validation, analytics, and data transformation logic live outside the main UI component.

## Frontend Roadmap Completed

- Navigation shell and professional page structure
- Employee directory plus employee profile view
- Attendance module UI
- Leave management module UI
- Reports module UI
- Settings page for account and preferences

## Backend Roadmap

- Add real authentication
- Replace `localStorage` with database APIs
- Store attendance and leave requests in a backend
- Add protected routes based on user roles
- Generate PDF reports from backend data

## Author

Shruti
