# Employee Management System — Frontend

Vue 3 frontend for the Laravel Employee Management API. Built with Vite, Vue Router, and custom CSS.

---

## Features Implemented

### Authentication (Laravel Sanctum Integration)
- Supports cookie-based Sanctum SPA sessions and Bearer-token login responses.
- Calls `/sanctum/csrf-cookie` before sign-in when the backend exposes the standard Sanctum endpoint.
- Includes `credentials: 'include'` on requests and forwards the `XSRF-TOKEN` cookie as `X-XSRF-TOKEN` for state-changing requests.
- Centralized `401` handling resets auth state, clears cached department data, and redirects back to `/login`.

### Employee Management
- **Search & Filters**: Live searching by text query, filtering by department, and filtering by active status.
- **Pagination**: Fully responsive pagination controls with customizable page sizes (10, 25, 50 limits).
- **Multi-Column Sorting**: Allows ordering records by `created_at`, `employee_code`, `first_name`, and `email` in ascending or descending directions.
- **State Synchronization via URL**: All filter states, search parameters, and pages sync reactively with Vue Router query strings, allowing copy-pasteable URLs.
- **CSV Data Export**: Direct streaming download with dynamic filename extraction from response headers.

### Department Master Data
- **Master Directory**: High-fidelity listing of departments displaying code and name components.
- **CRUD Operations**: Support for creating new departments, updating details, and deletion.
- **Optimized caching**: Pre-fetches and maintains a local cache (`knownDepartments`) that invalidates automatically when departments are mutated, avoiding redundant API requests.

### Form Validation & Safety Guardrails
- **Pre-Flight Validation**: Client-side validation runs instantly on form submission, checking field constraints and email patterns to prevent unnecessary network requests.
- **API Error Normalization**: Gracefully intercepts `422 Unprocessable Entity` responses and maps error payloads into inline, field-specific UI alerts.
- **Race-Condition Safety**: Employs an incrementing request ID tracker in all async queries to guarantee that stale out-of-order network responses never overwrite newer filtered pages.

### Accessibility (A11y) & UX Polish
- **Semantic Structure**: Built using pure HTML5 landmark tags (`<main>`, `<header>`, `<nav>`, `<section>`).
- **Screen Reader Friendly**: Utilizes `aria-busy` states, `aria-live` announcements, and `aria-invalid` field tags.
- **Focus Management**: Clean focus outline rings, skip-to-content anchors, and skeleton-screen loading states.
- **Premium Styling**: Features a modern dark-mode aesthetic with radial background gradients, harmonized color palettes, and glassmorphic panels.

---

## Tech Stack & Patterns

- **Core**: Vue 3 (Composition API, `<script setup>`, reactive ref models)
- **Tooling & Dev Server**: Vite + Vitest
- **Routing**: Vue Router 4
- **State Engine**: Reusable composable hooks (`useAsync`, `useAuth`, `useFlash`)
- **Styling**: Modern Custom CSS Variables + Responsive Flexbox/Grid

---

## Directory Structure

```text
src/
├── components/          # Reusable UI component blocks (e.g., EmployeeForm)
├── lib/                 # Core engine, API client, hooks, and helpers
│   ├── api.js           # Low-level fetch client with centralized 401 interceptor
│   ├── auth.js          # Authentication state machine and logout cache clearing
│   ├── employees.js     # Department cache and employee API bindings
│   └── useAsync.js      # Reusable async query composable with race protection
├── views/               # Page controllers and layouts
├── router.js            # Route configurations and navigation guards
├── styles.css           # Vanilla styling sheet and color tokens
└── main.js              # Entrypoint file initializing app
```

---

## Setup & Execution

### Prerequisites
- Node.js 18+
- Active backend Laravel API server

### 1. Installation
```bash
npm install
```

### 2. Environment Variables
Create a local environment file:
```bash
cp .env.example .env.local
```
Inside `.env.local`, specify your running Laravel API endpoint:
```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

If you use Sanctum cookie sessions across subdomains, the backend also needs the usual Sanctum/CORS configuration such as stateful domains and credentialed requests.

### 3. Running Development Server
```bash
npm run dev
```

### 4. Code Quality & Formatting
```bash
npm run lint
```

### 5. Running Vitest Unit & Composable Tests
Runs all unit tests, verifying hooks, authentication state changes, caching, and views.
```bash
npm run test
```

### 6. Playwright E2E Browser Testing
Make sure the backend is running and seeded.
```bash
npm run test:e2e
```

The E2E test covers login, filtering, CSV export, view/edit flow, and deletion against a live backend.
