# Student Attendance Tracker

## Project Overview

**Student Attendance Tracker** is a lightweight, client-side web application for managing student rosters, recording daily attendance, and reviewing attendance statistics. Built with clean HTML, CSS, and modular JavaScript, it stores all student and attendance data directly in the browser's `localStorage`—requiring no external database or backend server to get started—and seeds a small starter dataset on first launch so the dashboard and reports can be explored immediately.

## Purpose of the Student Attendance Tracker

Keeping accurate, up-to-date attendance records manually across spreadsheets or paper registers can be time-consuming and error-prone. The purpose of the **Student Attendance Tracker** is to provide instructors, coordinators, and students learning web development with a straightforward, reliable tool to:

- **Centralize student rosters** with unique University Seat Numbers (USNs) and department assignments.
- **Streamline daily roll calls** by recording `Present` or `Absent` statuses per date while automatically preventing duplicate entries for the same student on the same day.
- **Surface actionable attendance insights** through live dashboard metrics, department-level breakdowns, and automated attendance percentage calculations (highlighting `Good (>=75%)` vs. `Low (<75%)` standing).
- **Support record keeping and reporting** with a searchable date-by-date log and one-click CSV export.

## Features

- **Dashboard Overview**
  - Displays four summary KPI cards: **Total Students**, **Present Students**, **Absent Students**, and **Overall Attendance %**.
  - Includes a **Department Breakdown** table and a date-selectable **Daily Roster Status** snapshot.
- **Student Management (CRUD)**
  - Add, edit, and delete student records (**Student Name**, **USN**, and **Department**).
  - Enforces unique USNs across students and prompts with an accessible confirmation modal before deleting a student (and their linked attendance records).
  - Real-time search by name, USN, or department, plus department filtering.
- **Daily Attendance Marking**
  - Mark individual students as **Present** or **Absent** for any selected date, or clear an entry.
  - Bulk-action buttons (**Mark Unmarked Present** / **Mark Unmarked Absent**) to quickly record remaining students.
  - Automatic duplicate prevention ensures at most one attendance record exists per student per date; clicking a different status updates the existing record instead of creating duplicates.
- **Attendance Reports & CSV Export**
  - **Student Percentage Summary** tab showing total classes, present count, absent count, attendance percentage, and academic standing (`Good (>=75%)`, `Low (<75%)`, or `No Records`).
  - **Date-by-Date Attendance Log** tab with search, date, and status filters, plus inline status switching and record deletion.
  - Client-side **Export CSV** button for downloading either the student summary or the detailed attendance log.
- **Browser Persistence & Responsive UI**
  - Saves roster and attendance data automatically in browser `localStorage` (`sat_students`, `sat_attendance`, `sat_initialized`).
  - Responsive sidebar drawer and mobile-friendly layout with toast notifications.

## Technologies Used

- **Frontend UI & Logic**: HTML5 (`index.html`), CSS3 with CSS Custom Properties (`styles.css`), Vanilla JavaScript ES Modules (`app.js`)
- **Typography**: Google Fonts (`Plus Jakarta Sans` and `JetBrains Mono`)
- **Storage**: Browser `localStorage` API and client-side `Blob` CSV download
- **Tooling & Build Configuration**: Node.js, Vite (`vite.config.ts`), TypeScript (`tsconfig.json`), and npm scripts defined in `package.json`

## Installation and Running Locally

### Prerequisites

- [Node.js](https://nodejs.org/) (recommended LTS version) and `npm`

### Steps

1. **Clone or download the repository**, then open a terminal in the project root directory:
   ```bash
   cd student-attendance-tracker
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **(Optional) Configure environment variables**:
   If needed for your local setup, copy `.env.example` to `.env.local` and update values as appropriate.

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   The Vite server runs on port `3000` (e.g., `http://localhost:3000`).

5. **Build for production** (optional):
   ```bash
   npm run build
   npm run preview
   ```

## Project Structure

- `index.html` — Application layout, navigation sidebar, views (Dashboard, Students, Mark Attendance, Reports), and modal/toast markup.
- `styles.css` — Responsive styles, color variables, tables, forms, cards, and mobile drawer styling.
- `app.js` — Application state, `localStorage` persistence, CRUD logic, duplicate-safe attendance marking, reporting calculations, and CSV export.
- `package.json` — Project scripts (`dev`, `build`, `preview`, `lint`, `clean`) and dependencies.
- `vite.config.ts` / `tsconfig.json` — Vite and TypeScript configuration.
- `metadata.json` — Application metadata.
