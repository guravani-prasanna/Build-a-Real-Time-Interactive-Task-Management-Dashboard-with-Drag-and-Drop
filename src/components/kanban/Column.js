/**
 * Kanban Column Component
 * Manages each column's drop zone behavior and task card rendering.
 */
(function (global) {
  'use strict';

  const COLUMN_IDS = ['todo', 'in-progress', 'done'];

  // Column metadata
  const COLUMN_META = {
    'todo': { bodyId: 'cards-todo', countId: 'count-todo', label: 'To Do' },
    'in-progress': { bodyId: 'cards-inprogress', countId: 'count-inprogress', label: 'In Progress' },
    'done': { bodyId: 'cards-done', countId: 'count-done', label: 'Done' }
  };

  /**
   * Initialize drop zone events for all columns
   */
  function initDropZones() {
    COLUMN_IDS.forEach(columnId => {
      const columnEl = document.getElementById(`column-${columnId}`);
      if (!columnEl) return;

      // dragover: allow drop + visual feedback
      columnEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        columnEl.classList.add('drag-over');
      });

      // dragenter: highlight column
      columnEl.addEventListener('dragenter', (e) => {
        e.preventDefault();
        columnEl.classList.add('drag-over');
      });

      // dragleave: remove highlight when leaving the column entirely
      columnEl.addEventListener('dragleave', (e) => {
        // Only remove if leaving the column, not entering a child element
        if (!columnEl.contains(e.relatedTarget)) {
          columnEl.classList.remove('drag-over');
        }
      });

      // drop: execute the move
      columnEl.addEventListener('drop', (e) => {
        e.preventDefault();
        columnEl.classList.remove('drag-over');

        const taskId = e.dataTransfer.getData('text/plain');
        if (!taskId) return;

        const result = store.moveTask(taskId, columnId);
        if (result) {
          toast.taskMoved(result.task.title, result.fromColumn, result.toColumn);
        }
      });
    });
  }

  /**
   * Render all tasks into their respective column bodies
   */
  function renderAllColumns() {
    COLUMN_IDS.forEach(columnId => renderColumn(columnId));
  }

  /**
   * Render tasks for a specific column
   * @param {string} columnId
   */
  function renderColumn(columnId) {
    const meta = COLUMN_META[columnId];
    if (!meta) return;

    const bodyEl = document.getElementById(meta.bodyId);
    const countEl = document.getElementById(meta.countId);
    if (!bodyEl) return;

    // Get filtered tasks for this column
    const tasks = store.getTasksForColumn(columnId);

    // Clear existing cards
    bodyEl.innerHTML = '';

    // Update column count badge
    if (countEl) {
      countEl.textContent = tasks.length;
      countEl.setAttribute('aria-label', `${tasks.length} task${tasks.length !== 1 ? 's' : ''}`);
      if (tasks.length > 0) {
        countEl.classList.add('has-tasks');
      } else {
        countEl.classList.remove('has-tasks');
      }
    }

    // Show empty state or task cards
    if (tasks.length === 0) {
      const emptyTemplate = document.getElementById('empty-state-template');
      if (emptyTemplate) {
        const emptyClone = emptyTemplate.content.cloneNode(true);
        bodyEl.appendChild(emptyClone);
      }
    } else {
      const fragment = document.createDocumentFragment();
      tasks.forEach(task => {
        const card = cardComponent.createCard(task);
        fragment.appendChild(card);
      });
      bodyEl.appendChild(fragment);
    }
  }

  /**
   * Initialize column "add task" quick buttons
   */
  function initColumnAddButtons() {
    document.querySelectorAll('.btn-column-add').forEach(btn => {
      btn.addEventListener('click', () => {
        const column = btn.dataset.column;
        store.openModal(null, column);
      });
    });
  }

  // Expose globally
  global.columnComponent = {
    initDropZones,
    renderAllColumns,
    renderColumn,
    initColumnAddButtons,
    COLUMN_IDS,
    COLUMN_META
  };
})(window);
