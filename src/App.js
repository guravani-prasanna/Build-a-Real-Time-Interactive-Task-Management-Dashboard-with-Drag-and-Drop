/**
 * App.js — Root Application Controller
 * Wires together all components, sets up the store subscription,
 * and handles global keyboard shortcuts.
 */
(function (global) {
  'use strict';

  const addTaskBtn = document.getElementById('add-task-btn');

  /**
   * Initialize the application
   */
  function init() {
    // 1. Initialize components
    filtersComponent.init();
    tableViewComponent.init();
    boardComponent.init();
    taskModal.init();

    // 2. Load persisted state from localStorage
    store.init();

    // 3. Subscribe to store for reactive re-renders
    store.subscribe(onStoreChange);

    // 4. Attach global event listeners
    attachGlobalEvents();

    console.info('[KanFlow] App initialized. Tasks loaded:', store.getTasks().length);
  }

  /**
   * Main store subscriber — the single render loop
   * @param {Object} state - Current state
   * @param {Object} prevState - Previous state
   * @param {string} action - Action that caused the change
   */
  function onStoreChange(state, prevState, action) {
    // Task mutations: re-render board
    if (['INIT', 'ADD_TASK', 'UPDATE_TASK', 'DELETE_TASK', 'MOVE_TASK'].includes(action)) {
      rerenderBoard();
      filtersComponent.updateAssigneeDropdown();
      return;
    }

    // Filter changes: re-render board
    if (['SET_SEARCH_QUERY', 'SET_PRIORITY_FILTER', 'SET_ASSIGNEE_FILTER', 'CLEAR_FILTERS'].includes(action)) {
      rerenderBoard();
      return;
    }

    // View changes: switch visible panel
    if (action === 'SET_VIEW') {
      boardComponent.renderBoard();
      return;
    }

    // Sort changes: re-render table (only)
    if (['SET_SORT', 'CLEAR_SORT'].includes(action)) {
      if (state.view === 'table') {
        tableViewComponent.render();
      }
      return;
    }

    // Task CRUD triggers partial or full re-render
    rerenderBoard();
  }

  /**
   * Re-render the entire board (both views based on current view state)
   */
  function rerenderBoard() {
    boardComponent.renderBoard();
  }

  /**
   * Attach global event listeners
   */
  function attachGlobalEvents() {
    // Add Task button (header)
    if (addTaskBtn) {
      addTaskBtn.addEventListener('click', () => {
        store.openModal(null, 'todo');
      });
    }

    // Global keyboard shortcuts
    document.addEventListener('keydown', handleGlobalKeydown);
  }

  /**
   * Handle global keyboard shortcuts
   * @param {KeyboardEvent} e
   */
  function handleGlobalKeydown(e) {
    const state = store.getState();

    // Don't trigger shortcuts when typing in inputs
    const tag = document.activeElement ? document.activeElement.tagName : '';
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);

    // Ctrl/Cmd + N: Add new task
    if ((e.ctrlKey || e.metaKey) && e.key === 'n' && !isTyping) {
      e.preventDefault();
      store.openModal(null, 'todo');
    }

    // Ctrl/Cmd + K: Focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      const searchEl = document.getElementById('search-input');
      if (searchEl) {
        searchEl.focus();
        searchEl.select();
      }
    }

    // Escape: handled at component level for modals
    // B: Switch to Board view
    if (e.key === 'b' && !isTyping && !state.ui.isModalOpen) {
      store.setView('kanban');
    }

    // T: Switch to Table view
    if (e.key === 't' && !isTyping && !state.ui.isModalOpen) {
      store.setView('table');
    }
  }

  // Expose globally
  global.app = { init };
})(window);
