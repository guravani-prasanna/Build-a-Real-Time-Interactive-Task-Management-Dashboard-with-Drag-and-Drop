/**
 * Table View Component
 * Renders tasks in a sortable tabular format.
 * Consumes the same derived state as the Kanban board.
 */
(function (global) {
  'use strict';

  const tableBody = document.getElementById('table-body');
  const sortButtons = document.querySelectorAll('.sort-btn');

  /**
   * Initialize the table view
   */
  function init() {
    attachSortHandlers();
  }

  /**
   * Attach sort button event handlers
   */
  function attachSortHandlers() {
    sortButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.sort;
        if (field) {
          store.setSort(field);
        }
      });
    });
  }

  /**
   * Render the full table
   */
  function render() {
    if (!tableBody) return;

    // Get filtered tasks
    let tasks = store.getFilteredTasks();

    // Apply current sort
    const sortState = store.getSort();
    if (sortState.field) {
      tasks = filterUtils.sortTasks(tasks, sortState.field, sortState.direction);
    }

    // Update sort button indicators
    updateSortIndicators(sortState);

    // Render rows
    if (tasks.length === 0) {
      renderEmptyState();
    } else {
      const fragment = document.createDocumentFragment();
      tasks.forEach(task => {
        const row = createTableRow(task);
        fragment.appendChild(row);
      });
      tableBody.innerHTML = '';
      tableBody.appendChild(fragment);
    }
  }

  /**
   * Create a table row for a task
   * @param {Task} task
   * @returns {HTMLTableRowElement}
   */
  function createTableRow(task) {
    const row = document.createElement('tr');
    row.dataset.taskId = task.id;

    const formattedDate = filterUtils.formatDate(task.dueDate);
    const dueDateStatus = filterUtils.getDueDateStatus(task.dueDate);
    const statusInfo = getStatusInfo(task.column);
    const assigneeInitials = getAvatarInitials(task.assignee);

    row.innerHTML = `
      <td class="td-title">
        <div class="td-title-text" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</div>
      </td>
      <td class="td-description">
        <div class="td-desc-text" title="${escapeHtml(task.description || '')}">${task.description ? escapeHtml(task.description) : '<span style="color:var(--color-text-muted)">—</span>'}</div>
      </td>
      <td>
        ${cardComponent.getPriorityBadge(task.priority)}
      </td>
      <td>
        ${task.assignee ? `
          <div class="td-assignee" title="${escapeHtml(task.assignee)}">
            <span class="assignee-avatar" aria-hidden="true">${escapeHtml(assigneeInitials)}</span>
            <span class="truncate" style="max-width:100px">${escapeHtml(task.assignee)}</span>
          </div>
        ` : `<span style="color:var(--color-text-muted)">—</span>`}
      </td>
      <td class="td-duedate ${dueDateStatus}">
        ${task.dueDate ? escapeHtml(formattedDate) : '<span style="color:var(--color-text-muted)">—</span>'}
        ${dueDateStatus === 'overdue' ? ' <span title="Overdue" aria-label="Overdue">⚠️</span>' : ''}
      </td>
      <td>
        <span class="status-badge ${statusInfo.class}" aria-label="Status: ${statusInfo.label}">
          <span aria-hidden="true">${statusInfo.icon}</span>${statusInfo.label}
        </span>
      </td>
      <td class="td-actions">
        <div class="table-actions">
          <button
            class="btn-card-action btn-card-edit"
            data-testid="edit-task-btn-${escapeHtml(task.id)}"
            aria-label="Edit task: ${escapeHtml(task.title)}"
            title="Edit task"
            data-action="table-edit"
            data-task-id="${escapeHtml(task.id)}"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M8.5 1.5l2 2L4 10H2V8L8.5 1.5z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <button
            class="btn-card-action btn-card-delete"
            aria-label="Delete task: ${escapeHtml(task.title)}"
            title="Delete task"
            data-action="table-delete"
            data-task-id="${escapeHtml(task.id)}"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M1 3h10M4 3V2a1 1 0 011-1h2a1 1 0 011 1v1m3 0l-.8 7.2a1 1 0 01-1 .8H3.8a1 1 0 01-1-.8L2 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </td>
    `;

    // Click event for action buttons
    row.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      const taskId = btn.dataset.taskId;

      if (action === 'table-edit') {
        store.openModal(taskId);
      } else if (action === 'table-delete') {
        const taskObj = store.getTaskById(taskId);
        if (!taskObj) return;
        if (!window.confirm(`Delete "${taskObj.title}"?\n\nThis action cannot be undone.`)) return;
        const title = taskObj.title;
        store.deleteTask(taskId);
        toast.taskDeleted(title);
      }
    });

    return row;
  }

  /**
   * Render empty state in the table
   */
  function renderEmptyState() {
    if (!tableBody) return;
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding: 60px 20px;">
          <div class="table-empty">
            <div class="table-empty-icon">📋</div>
            <p style="font-size: var(--text-base); font-weight: var(--font-semibold); color: var(--color-text-tertiary); margin-bottom: 8px;">
              No tasks found
            </p>
            <p style="font-size: var(--text-sm); color: var(--color-text-muted);">
              ${filterUtils.hasActiveFilters(store.getFilters())
                ? 'No tasks match your current filters. Try adjusting your search.'
                : 'Add your first task using the button above.'}
            </p>
          </div>
        </td>
      </tr>
    `;
  }

  /**
   * Update sort button visual indicators
   * @param {{ field: string|null, direction: string }} sortState
   */
  function updateSortIndicators(sortState) {
    sortButtons.forEach(btn => {
      const field = btn.dataset.sort;
      const indicator = btn.querySelector('.sort-indicator');

      btn.classList.remove('sort-active', 'sort-asc', 'sort-desc');

      if (field === sortState.field) {
        btn.classList.add('sort-active', `sort-${sortState.direction}`);
        if (indicator) {
          indicator.textContent = sortState.direction === 'asc' ? '↑' : '↓';
          indicator.setAttribute('aria-label', `Sorted ${sortState.direction === 'asc' ? 'ascending' : 'descending'}`);
        }
      } else {
        if (indicator) {
          indicator.textContent = '↕';
          indicator.setAttribute('aria-label', 'Not sorted');
        }
      }
    });
  }

  /**
   * Get status badge info for a column
   * @param {string} column
   */
  function getStatusInfo(column) {
    const map = {
      'todo': { class: 'status-todo', icon: '📋 ', label: 'To Do' },
      'in-progress': { class: 'status-in-progress', icon: '🔄 ', label: 'In Progress' },
      'done': { class: 'status-done', icon: '✅ ', label: 'Done' }
    };
    return map[column] || map['todo'];
  }

  function getAvatarInitials(name) {
    if (!name || !name.trim()) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Expose globally
  global.tableViewComponent = {
    init,
    render
  };
})(window);
