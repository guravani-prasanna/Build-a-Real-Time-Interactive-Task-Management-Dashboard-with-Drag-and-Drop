/**
 * Kanban Board Component
 * Orchestrates the overall board, view switching, and statistics updates.
 */
(function (global) {
  'use strict';

  const kanbanView = document.getElementById('kanban-view');
  const tableView = document.getElementById('table-view');

  // View toggle buttons
  const viewToggleBoard = document.getElementById('view-toggle');
  const viewToggleTable = document.getElementById('view-toggle-table');

  /**
   * Initialize the board
   */
  function init() {
    columnComponent.initDropZones();
    columnComponent.initColumnAddButtons();
    initViewToggle();
    renderBoard();
  }

  /**
   * Initialize view toggle buttons
   */
  function initViewToggle() {
    if (viewToggleBoard) {
      viewToggleBoard.addEventListener('click', () => {
        store.setView('kanban');
      });
    }

    if (viewToggleTable) {
      viewToggleTable.addEventListener('click', () => {
        store.setView('table');
      });
    }
  }

  /**
   * Render the entire board: both Kanban and Table views based on current state
   */
  function renderBoard() {
    const view = store.getView();

    if (view === 'kanban') {
      showKanbanView();
      columnComponent.renderAllColumns();
    } else {
      showTableView();
      tableViewComponent.render();
    }

    updateStats();
    filtersComponent.updateActiveFiltersDisplay();
  }

  /**
   * Show the Kanban board view, hide table view
   */
  function showKanbanView() {
    if (kanbanView) kanbanView.removeAttribute('hidden');
    if (tableView) tableView.setAttribute('hidden', '');

    // Update toggle button states
    if (viewToggleBoard) {
      viewToggleBoard.classList.add('active');
      viewToggleBoard.setAttribute('aria-pressed', 'true');
    }
    if (viewToggleTable) {
      viewToggleTable.classList.remove('active');
      viewToggleTable.setAttribute('aria-pressed', 'false');
    }
  }

  /**
   * Show the table view, hide Kanban board
   */
  function showTableView() {
    if (kanbanView) kanbanView.setAttribute('hidden', '');
    if (tableView) tableView.removeAttribute('hidden');

    // Update toggle button states
    if (viewToggleBoard) {
      viewToggleBoard.classList.remove('active');
      viewToggleBoard.setAttribute('aria-pressed', 'false');
    }
    if (viewToggleTable) {
      viewToggleTable.classList.add('active');
      viewToggleTable.setAttribute('aria-pressed', 'true');
    }
  }

  /**
   * Update the header statistics counters
   */
  function updateStats() {
    const tasks = store.getTasks();

    const todoCount = tasks.filter(t => t.column === 'todo').length;
    const inProgressCount = tasks.filter(t => t.column === 'in-progress').length;
    const doneCount = tasks.filter(t => t.column === 'done').length;
    const totalCount = tasks.length;

    updateStatEl('stat-total', totalCount);
    updateStatEl('stat-todo', todoCount);
    updateStatEl('stat-inprogress', inProgressCount);
    updateStatEl('stat-done', doneCount);
  }

  /**
   * Update a single stat element's value
   * @param {string} id - Element ID
   * @param {number} count
   */
  function updateStatEl(id, count) {
    const el = document.getElementById(id);
    if (!el) return;

    const valueEl = el.querySelector('.stat-value');
    if (valueEl) {
      const prev = parseInt(valueEl.textContent) || 0;
      valueEl.textContent = count;

      // Animate on change
      if (prev !== count) {
        valueEl.classList.remove('stat-changed');
        requestAnimationFrame(() => {
          valueEl.classList.add('stat-changed');
        });
      }
    }
  }

  // Expose globally
  global.boardComponent = {
    init,
    renderBoard,
    updateStats,
    showKanbanView,
    showTableView
  };
})(window);
