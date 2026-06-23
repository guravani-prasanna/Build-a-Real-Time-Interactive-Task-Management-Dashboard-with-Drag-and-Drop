/**
 * Task Card Component
 * Generates the HTML for a single Kanban task card.
 * Each card supports: dragging, editing, deleting, and keyboard move.
 */
(function (global) {
  'use strict';

  /**
   * Get priority badge HTML
   * @param {string} priority
   * @returns {string}
   */
  function getPriorityBadge(priority) {
    const config = {
      High: { class: 'priority-badge-high', icon: '🔴', label: 'High Priority' },
      Medium: { class: 'priority-badge-medium', icon: '🟡', label: 'Medium Priority' },
      Low: { class: 'priority-badge-low', icon: '🟢', label: 'Low Priority' }
    };
    const p = config[priority] || config.Medium;
    return `<span class="priority-badge ${p.class}" aria-label="${p.label}" title="${p.label}">
      <span aria-hidden="true">${p.icon}</span>${escapeHtml(priority)}
    </span>`;
  }

  /**
   * Get assignee avatar initials
   * @param {string} name
   * @returns {string}
   */
  function getAvatarInitials(name) {
    if (!name || !name.trim()) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  /**
   * Escape HTML for safe rendering
   * @param {string} str
   * @returns {string}
   */
  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Create a task card DOM element
   * @param {Task} task
   * @returns {HTMLElement}
   */
  function createCard(task) {
    const formattedDate = filterUtils.formatDate(task.dueDate);
    const dueDateStatus = filterUtils.getDueDateStatus(task.dueDate);
    const initials = getAvatarInitials(task.assignee);

    const card = document.createElement('article');
    card.className = 'task-card';
    card.setAttribute('draggable', 'true');
    card.setAttribute('data-task-id', task.id);
    card.setAttribute('data-priority', task.priority);
    card.setAttribute('data-column', task.column);
    card.setAttribute('role', 'listitem');
    card.setAttribute('aria-label', `Task: ${task.title}, Priority: ${task.priority}, ${task.assignee ? 'Assigned to: ' + task.assignee + ', ' : ''}${task.dueDate ? 'Due: ' + formattedDate : 'No due date'}`);
    card.setAttribute('tabindex', '0');

    card.innerHTML = `
      <div class="card-header">
        <h3 class="card-title">${escapeHtml(task.title)}</h3>
        <div class="card-actions" role="group" aria-label="Task actions">
          <button
            class="btn-card-action btn-card-edit"
            data-testid="edit-task-btn-${escapeHtml(task.id)}"
            aria-label="Edit task: ${escapeHtml(task.title)}"
            title="Edit task"
            data-action="edit"
            data-task-id="${escapeHtml(task.id)}"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M8.5 1.5l2 2L4 10H2V8L8.5 1.5z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <button
            class="btn-card-action btn-card-move"
            aria-label="Move task: ${escapeHtml(task.title)} to another column"
            title="Move task (keyboard)"
            data-action="move"
            data-task-id="${escapeHtml(task.id)}"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M6 1v10M1 6h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </button>
          <button
            class="btn-card-action btn-card-delete"
            aria-label="Delete task: ${escapeHtml(task.title)}"
            title="Delete task"
            data-action="delete"
            data-task-id="${escapeHtml(task.id)}"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M1 3h10M4 3V2a1 1 0 011-1h2a1 1 0 011 1v1m3 0l-.8 7.2a1 1 0 01-1 .8H3.8a1 1 0 01-1-.8L2 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </div>
      ${task.description ? `
        <p class="card-description" title="${escapeHtml(task.description)}">${escapeHtml(task.description)}</p>
      ` : ''}
      <div class="card-meta">
        <div class="card-meta-left">
          ${getPriorityBadge(task.priority)}
        </div>
        <div class="card-meta-right">
          ${task.assignee ? `
            <div class="card-assignee" title="Assigned to: ${escapeHtml(task.assignee)}">
              <span class="assignee-avatar" aria-hidden="true">${escapeHtml(initials)}</span>
              <span class="truncate" style="max-width:80px">${escapeHtml(task.assignee)}</span>
            </div>
          ` : ''}
          ${task.dueDate ? `
            <div class="card-due-date ${dueDateStatus}" title="${dueDateStatus === 'overdue' ? 'OVERDUE: ' : dueDateStatus === 'due-soon' ? 'Due soon: ' : ''}Due ${formattedDate}">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <circle cx="5" cy="5" r="4" stroke="currentColor" stroke-width="1.2"/>
                <path d="M5 3v2l1.5 1.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
              </svg>
              ${escapeHtml(formattedDate)}
            </div>
          ` : ''}
        </div>
      </div>
    `;

    // Attach drag events
    attachDragEvents(card, task.id);

    // Attach click events
    attachClickEvents(card);

    // Keyboard navigation
    attachKeyboardEvents(card, task);

    return card;
  }

  /**
   * Attach HTML5 Drag and Drop events to a card
   * @param {HTMLElement} card
   * @param {string} taskId
   */
  function attachDragEvents(card, taskId) {
    card.addEventListener('dragstart', (e) => {
      // Store task ID in dataTransfer for the drop handler
      e.dataTransfer.setData('text/plain', taskId);
      e.dataTransfer.effectAllowed = 'move';

      // Apply dragging visual state after a microtask to avoid
      // the ghost image being affected by opacity change
      requestAnimationFrame(() => {
        card.classList.add('dragging');
      });

      // Track globally which card is being dragged
      global._draggingTaskId = taskId;
    });

    card.addEventListener('dragend', (e) => {
      card.classList.remove('dragging');
      global._draggingTaskId = null;

      // Clean up all column highlights
      document.querySelectorAll('.kanban-column.drag-over').forEach(col => {
        col.classList.remove('drag-over');
      });
    });
  }

  /**
   * Attach click event delegation for card action buttons
   * @param {HTMLElement} card
   */
  function attachClickEvents(card) {
    card.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      const taskId = btn.dataset.taskId;

      e.stopPropagation();

      switch (action) {
        case 'edit':
          store.openModal(taskId);
          break;
        case 'move':
          store.openMoveDialog(taskId);
          break;
        case 'delete':
          handleDeleteCard(taskId);
          break;
      }
    });
  }

  /**
   * Attach keyboard navigation to card
   * @param {HTMLElement} card
   * @param {Task} task
   */
  function attachKeyboardEvents(card, task) {
    card.addEventListener('keydown', (e) => {
      switch (e.key) {
        case 'Enter':
          // Enter to edit (unless focused on a button)
          if (e.target === card) {
            store.openModal(task.id);
          }
          break;
        case 'Delete':
        case 'Backspace':
          if (e.target === card) {
            e.preventDefault();
            handleDeleteCard(task.id);
          }
          break;
        case 'm':
        case 'M':
          if (e.target === card) {
            store.openMoveDialog(task.id);
          }
          break;
      }
    });
  }

  /**
   * Handle delete action with confirmation
   * @param {string} taskId
   */
  function handleDeleteCard(taskId) {
    const task = store.getTaskById(taskId);
    if (!task) return;

    if (!window.confirm(`Delete "${task.title}"?\n\nThis action cannot be undone.`)) return;

    const deletedTitle = task.title;
    store.deleteTask(taskId);
    toast.taskDeleted(deletedTitle);
  }

  // Expose globally
  global.cardComponent = {
    createCard,
    getPriorityBadge,
    escapeHtml
  };
})(window);
