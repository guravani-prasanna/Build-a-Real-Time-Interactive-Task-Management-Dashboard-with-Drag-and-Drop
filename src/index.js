/**
 * index.js — Application Entry Point
 * Bootstraps the KanFlow application once the DOM is ready.
 * Seeds sample data if no tasks exist in localStorage.
 */
(function () {
  'use strict';

  // Wait for DOM to be fully loaded
  document.addEventListener('DOMContentLoaded', function () {
    try {
      // Initialize app
      app.init();

      // Seed sample data if the board is empty
      if (store.getTasks().length === 0) {
        seedSampleData();
      }
    } catch (error) {
      console.error('[KanFlow] Fatal initialization error:', error);
      showFallbackError();
    }
  });

  /**
   * Seed sample tasks for a rich first-time experience
   */
  function seedSampleData() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const twoWeeks = new Date(today);
    twoWeeks.setDate(today.getDate() + 14);

    const formatISO = (d) => d.toISOString().split('T')[0];

    const sampleTasks = [
      {
        title: 'Design new dashboard homepage',
        description: 'Create Figma mockups for the new analytics dashboard. Include dark mode variants and mobile responsive layouts.',
        priority: 'High',
        assignee: 'Alice Johnson',
        dueDate: formatISO(tomorrow),
        column: 'todo'
      },
      {
        title: 'Implement user authentication',
        description: 'Add OAuth 2.0 login with Google and GitHub. Include JWT token management and refresh token rotation.',
        priority: 'High',
        assignee: 'Bob Smith',
        dueDate: formatISO(nextWeek),
        column: 'in-progress'
      },
      {
        title: 'Write API documentation',
        description: 'Document all REST API endpoints using OpenAPI 3.0 specification. Include request/response examples.',
        priority: 'Medium',
        assignee: 'Carol Williams',
        dueDate: formatISO(nextWeek),
        column: 'todo'
      },
      {
        title: 'Fix critical performance bug',
        description: 'Resolve the N+1 query problem in the task listing endpoint causing 10+ second response times.',
        priority: 'High',
        assignee: 'David Lee',
        dueDate: formatISO(yesterday),
        column: 'in-progress'
      },
      {
        title: 'Set up CI/CD pipeline',
        description: 'Configure GitHub Actions for automated testing, linting, and deployment to staging environment.',
        priority: 'Medium',
        assignee: 'Alice Johnson',
        dueDate: formatISO(twoWeeks),
        column: 'done'
      },
      {
        title: 'Add unit tests for filter logic',
        description: 'Write comprehensive Jest unit tests for all filter and sort utility functions with 100% branch coverage.',
        priority: 'Low',
        assignee: 'Bob Smith',
        dueDate: formatISO(twoWeeks),
        column: 'todo'
      },
      {
        title: 'Migrate database to PostgreSQL',
        description: 'Plan and execute migration from SQLite to PostgreSQL. Update all connection strings and ORM config.',
        priority: 'Medium',
        assignee: 'Carol Williams',
        dueDate: '',
        column: 'todo'
      },
      {
        title: 'Update onboarding email sequence',
        description: 'Revise the 5-email drip sequence with new product screenshots and updated feature highlights.',
        priority: 'Low',
        assignee: 'David Lee',
        dueDate: formatISO(twoWeeks),
        column: 'done'
      },
      {
        title: 'Refactor state management layer',
        description: 'Extract business logic from components into dedicated service classes. Improve testability.',
        priority: 'Medium',
        assignee: 'Alice Johnson',
        dueDate: formatISO(nextWeek),
        column: 'in-progress'
      }
    ];

    sampleTasks.forEach(taskData => {
      store.addTask(taskData);
    });

    console.info('[KanFlow] Seeded', sampleTasks.length, 'sample tasks.');
  }

  /**
   * Show a minimal error state if initialization fails
   */
  function showFallbackError() {
    const app = document.getElementById('app');
    if (app) {
      app.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;gap:16px;font-family:sans-serif;color:#a0a0c0;text-align:center;padding:24px;">
          <div style="font-size:3rem;">⚠️</div>
          <h1 style="font-size:1.5rem;color:#f0f0ff;">Something went wrong</h1>
          <p style="max-width:400px;">KanFlow failed to initialize. Please try refreshing the page.<br>If the problem persists, try clearing your browser's local storage.</p>
          <button onclick="localStorage.clear();location.reload()" style="padding:10px 24px;background:linear-gradient(135deg,#7c3aed,#2563eb);color:white;border:none;border-radius:8px;cursor:pointer;font-size:1rem;">
            Clear Storage & Reload
          </button>
        </div>
      `;
    }
  }
})();
