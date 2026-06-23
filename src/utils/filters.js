/**
 * Filter & Sorting Utility Functions
 * Pure functions for derived state calculation.
 * These are the "selectors" that compute filtered/sorted subsets
 * from the master task array without mutating it.
 */
(function (global) {
  'use strict';

  // Priority ordering for sort operations
  const PRIORITY_ORDER = { High: 3, Medium: 2, Low: 1 };

  // Column ordering for sort operations
  const COLUMN_ORDER = { 'todo': 1, 'in-progress': 2, 'done': 3 };

  /**
   * Get all tasks for a specific column
   * @param {Task[]} tasks - Master task array
   * @param {string} columnId - Column identifier
   * @returns {Task[]}
   */
  function getTasksForColumn(tasks, columnId) {
    return tasks.filter(task => task.column === columnId);
  }

  /**
   * Apply composite (AND logic) filters to a task array
   * @param {Task[]} tasks - Master task array
   * @param {Object} filters - Active filter criteria
   * @param {string} filters.searchQuery - Text to search in title
   * @param {string|null} filters.priority - Priority tier filter
   * @param {string|null} filters.assignee - Assignee name filter
   * @returns {Task[]} Filtered task array (new array, master unchanged)
   */
  function getFilteredTasks(tasks, filters) {
    const { searchQuery = '', priority = null, assignee = null } = filters;

    return tasks.filter(task => {
      // Search filter: case-insensitive substring match on title
      const normalizedQuery = searchQuery.trim().toLowerCase();
      const matchesSearch = normalizedQuery === '' ||
        task.title.toLowerCase().includes(normalizedQuery);

      // Priority filter: exact match or "all"
      const matchesPriority = !priority || task.priority === priority;

      // Assignee filter: exact match or "all"
      const matchesAssignee = !assignee || task.assignee === assignee;

      // AND logic: all conditions must be satisfied
      return matchesSearch && matchesPriority && matchesAssignee;
    });
  }

  /**
   * Check if any filter is currently active
   * @param {Object} filters
   * @returns {boolean}
   */
  function hasActiveFilters(filters) {
    return Boolean(
      (filters.searchQuery && filters.searchQuery.trim() !== '') ||
      filters.priority ||
      filters.assignee
    );
  }

  /**
   * Sort tasks by a given field
   * @param {Task[]} tasks - Array to sort (will not be mutated)
   * @param {string} field - Field to sort by
   * @param {string} direction - 'asc' or 'desc'
   * @returns {Task[]} Sorted task array (new array)
   */
  function sortTasks(tasks, field, direction) {
    if (!field) return tasks;

    const multiplier = direction === 'desc' ? -1 : 1;

    return [...tasks].sort((a, b) => {
      let aVal, bVal;

      switch (field) {
        case 'priority':
          aVal = PRIORITY_ORDER[a.priority] || 0;
          bVal = PRIORITY_ORDER[b.priority] || 0;
          return (aVal - bVal) * multiplier;

        case 'dueDate':
          // Handle empty dates (push to end)
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          aVal = new Date(a.dueDate).getTime();
          bVal = new Date(b.dueDate).getTime();
          return (aVal - bVal) * multiplier;

        case 'column':
          aVal = COLUMN_ORDER[a.column] || 0;
          bVal = COLUMN_ORDER[b.column] || 0;
          return (aVal - bVal) * multiplier;

        case 'title':
          aVal = (a.title || '').toLowerCase();
          bVal = (b.title || '').toLowerCase();
          return aVal < bVal ? -1 * multiplier : aVal > bVal ? 1 * multiplier : 0;

        case 'assignee':
          aVal = (a.assignee || '').toLowerCase();
          bVal = (b.assignee || '').toLowerCase();
          return aVal < bVal ? -1 * multiplier : aVal > bVal ? 1 * multiplier : 0;

        case 'createdAt':
        default:
          aVal = new Date(a.createdAt).getTime();
          bVal = new Date(b.createdAt).getTime();
          return (aVal - bVal) * multiplier;
      }
    });
  }

  /**
   * Get unique assignees from task array
   * @param {Task[]} tasks
   * @returns {string[]} Sorted unique assignee names
   */
  function getUniqueAssignees(tasks) {
    const set = new Set();
    tasks.forEach(t => {
      if (t.assignee && t.assignee.trim()) {
        set.add(t.assignee.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  }

  /**
   * Format a date string for display
   * @param {string} dateStr - ISO date string (YYYY-MM-DD)
   * @returns {string} Formatted date
   */
  function formatDate(dateStr) {
    if (!dateStr) return '—';
    try {
      const date = new Date(dateStr + 'T00:00:00');
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  }

  /**
   * Determine due date status relative to today
   * @param {string} dateStr
   * @returns {'overdue'|'due-soon'|'on-time'|''}
   */
  function getDueDateStatus(dateStr) {
    if (!dateStr) return '';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr + 'T00:00:00');
    const diff = (due - today) / (1000 * 60 * 60 * 24);
    if (diff < 0) return 'overdue';
    if (diff <= 3) return 'due-soon';
    return 'on-time';
  }

  /**
   * Validate a task object has all required fields
   * @param {Object} task
   * @returns {boolean}
   */
  function isValidTask(task) {
    return (
      task &&
      typeof task.id === 'string' &&
      typeof task.title === 'string' &&
      task.title.trim().length > 0 &&
      ['Low', 'Medium', 'High'].includes(task.priority) &&
      ['todo', 'in-progress', 'done'].includes(task.column)
    );
  }

  /**
   * Sanitize task data loaded from storage
   * @param {Object[]} raw - Raw data from localStorage
   * @returns {Task[]} Valid tasks
   */
  function sanitizeTasks(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(isValidTask).map(task => ({
      id: task.id,
      title: String(task.title || '').slice(0, 100),
      description: String(task.description || '').slice(0, 1000),
      priority: task.priority,
      assignee: String(task.assignee || '').slice(0, 50),
      dueDate: String(task.dueDate || ''),
      column: task.column,
      createdAt: task.createdAt || new Date().toISOString()
    }));
  }

  // Expose all utilities globally
  global.filterUtils = {
    getTasksForColumn,
    getFilteredTasks,
    hasActiveFilters,
    sortTasks,
    getUniqueAssignees,
    formatDate,
    getDueDateStatus,
    isValidTask,
    sanitizeTasks,
    PRIORITY_ORDER,
    COLUMN_ORDER
  };
})(window);
