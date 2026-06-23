# KanFlow - Real-Time Task Management Dashboard

A comprehensive, interactive Single Page Application (SPA) for managing tasks via a Kanban board and Tabular view. Built with Vanilla JavaScript, HTML5 Drag-and-Drop, and LocalStorage persistence.

## Features

- **Kanban Board View**: Drag and drop tasks seamlessly across To Do, In Progress, and Done columns.
- **Tabular View**: Easily toggle to a sortable, dense tabular view of all tasks.
- **State Management**: Robust centralized state store with a publisher/subscriber architecture for instant reactivity across all UI components.
- **Advanced Filtering**: Conjunctive (AND-based) filtering by search query, priority level, and assigned user.
- **Data Persistence**: Automatic client-side synchronization using the Web Storage API (LocalStorage), ensuring no data is lost between sessions.
- **Accessibility (A11y)**: Includes keyboard-navigable "Move Task" dialogs and robust focus trapping within modals.
- **Premium Design**: Dark-mode-first aesthetic with micro-animations, glassmorphism, and responsive layout.

## Project Structure

```text
project-root/
  ├── public/
  │     └── index.html               // App shell and entry point
  ├── src/
  │     ├── components/              // Modular UI components (Kanban, Table, Forms, Common)
  │     ├── store/                   // Centralized State Management (store.js)
  │     ├── utils/                   // Pure logic functions (filters.js, storage.js, uuid.js)
  │     ├── styles/                  // Vanilla CSS tokens and stylesheets
  │     ├── App.js                   // Root application controller
  │     └── index.js                 // App bootstrapping
  ├── tests/                         // Unit test specifications
  ├── docker-compose.yml             // Docker orchestration
  ├── Dockerfile                     // Nginx multi-stage build configuration
  └── .env.example                   // Environment variables blueprint
```

## Running the Application

### Option 1: Docker (Recommended)

The project includes a multi-stage `Dockerfile` and `docker-compose.yml` to serve the static assets through Nginx.

```bash
docker-compose up --build
```
Navigate to `http://localhost:8080`.

### Option 2: Local Node Server

You can also run the application using any static file server, such as `serve`.

```bash
npm install
npm run dev
```
Navigate to `http://localhost:3000`.

## Testing

Comprehensive unit tests are implemented using Jest, focusing on the core business logic (filtering, sorting, state derivation).

To run the test suite:
```bash
npm install
npm run test
```

## Design Decisions
- **Vanilla JavaScript**: Built completely without frameworks (React, Vue, etc.) to demonstrate deep DOM mastery and foundational JavaScript design patterns (Pub/Sub).
- **Native HTML5 Drag & Drop**: Used over third-party libraries (like `dnd-kit`) to natively manage `dragstart`, `dragover`, `drop`, and `dragend` events.
- **CSS Grid & Flexbox**: Extensively used for responsive layout that seamlessly adapts from 3-column desktop layout to vertical mobile layout.
