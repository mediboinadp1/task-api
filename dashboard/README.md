# Task Management Dashboard

React + TypeScript + Vite single-page dashboard for the Task Management API.

## Features

- List tasks with status, priority, and sort filters
- Cursor-based pagination ("Load more")
- Create new tasks
- Update task status inline
- Delete tasks
- Structured API error display

## Prerequisites

- Node.js 20+
- A running Task Management API (deployed or local)

## Setup

```bash
cd dashboard
npm install
```

Copy the example env file and set your API base URL:

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_BASE_URL=https://{api-id}.execute-api.us-east-1.amazonaws.com/v1
```

## Run locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Build for production

```bash
npm run build
npm run preview
```

## Project structure

| Path | Purpose |
|------|---------|
| `src/App.tsx` | Main dashboard page (single route) |
| `src/api/client.ts` | `fetch()` wrapper with error handling |
| `src/components/TaskForm.tsx` | Create-task form |
| `src/components/TaskFiltersBar.tsx` | Status / priority / sort filters |
| `src/components/TaskList.tsx` | Task list with pagination |
| `src/components/TaskCard.tsx` | Individual task card |
| `src/components/ErrorBanner.tsx` | API error display |
| `src/types/task.ts` | Shared TypeScript types |

## API endpoints used

| Method | Path | Usage |
|--------|------|-------|
| `GET` | `/tasks` | List and filter tasks |
| `POST` | `/tasks` | Create task |
| `PATCH` | `/tasks/{id}` | Update task status |
| `DELETE` | `/tasks/{id}` | Delete task |

See [../api-docs.md](../api-docs.md) for the full API contract.
