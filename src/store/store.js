/**
 * Global State Store
 * Single source of truth for all application state.
 * Implements a pub/sub pattern for reactive updates.
 * 
 * State shape:
 * {
 *   tasks: Task[],          // Master task array (persisted)
 *   filters: {              // Active filter criteria
 *     searchQuery: string,
 *     priority: string|null,
 *     assignee: string|null
 *   },
 *   view: 'kanban'|'table', // Current view mode
 *   ui: {
 *     isModalOpen: boolean,
 *     isMoveDialogOpen: boolean,
 *     editingTaskId: string|null,
 *     movingTaskId: string|null
 *   },
 *   sort: {                 // Table view sort state
 *     field: string|null,
 *     direction: 'asc'|'desc'
 *   }
 * }
 */
(function (global) {
  'use strict';

  // ==========================================
  // INITIAL STATE
  // ==========================================
  const initialState = {
    tasks: [],
    filters: {
      searchQuery: '',
      priority: null,
      assignee: null
    },
    view: 'kanban',
    ui: {
      isModalOpen: false,
      isMoveDialogOpen: false,
      editingTaskId: null,
      movingTaskId: null,
      defaultColumn: 'todo'
    },
    sort: {
      field: null,
      direction: 'asc'
    }
  };

  // Deep clone initial state
  let state = JSON.parse(JSON.stringify(initialState));

  // Subscriber registry
  const subscribers = new Set();

  // ==========================================
  // SUBSCRIPTION API
  // ==========================================

  /**
   * Subscribe to state changes
   * @param {Function} listener - Called with (state, prevState, action)
   * @returns {Function} Unsubscribe function
   */
  function subscribe(listener) {
    subscribers.add(listener);
    return () => subscribers.delete(listener);
  }

  /**
   * Notify all subscribers of a state change
   * @param {Object} prevState - Previous state snapshot
   * @param {string} action - The action that caused the change
   */
  function notify(prevState, action) {
    subscribers.forEach(listener => {
      try {
        listener(state, prevState, action);
      } catch (err) {
        console.error('[Store] Subscriber error:', err);
      }
    });
  }

  // ==========================================
  // STATE GETTERS (Selectors)
  // ==========================================

  function getState() { return state; }

  function getTasks() { return state.tasks; }

  function getFilters() { return state.filters; }

  function getView() { return state.view; }

  function getSort() { return state.sort; }

  function getFilteredTasks() {
    return filterUtils.getFilteredTasks(state.tasks, state.filters);
  }

  function getTasksForColumn(columnId) {
    const filtered = getFilteredTasks();
    return filterUtils.getTasksForColumn(filtered, columnId);
  }

  function getTaskById(id) {
    return state.tasks.find(t => t.id === id) || null;
  }

  function getUniqueAssignees() {
    return filterUtils.getUniqueAssignees(state.tasks);
  }

  // ==========================================
  // STATE MUTATIONS (Actions)
  // ==========================================

  /**
   * Initialize state from localStorage
   */
  function init() {
    const prevState = { ...state };
    const rawTasks = storage.loadTasks();
    state.tasks = filterUtils.sanitizeTasks(rawTasks);
    notify(prevState, 'INIT');
  }

  /**
   * Add a new task
   * @param {Object} taskData - Partial task data (without id/createdAt)
   * @returns {Task} The created task
   */
  function addTask(taskData) {
    const prevState = { ...state, tasks: [...state.tasks] };

    const newTask = {
      id: generateUUID(),
      title: String(taskData.title || '').trim().slice(0, 100),
      description: String(taskData.description || '').trim().slice(0, 1000),
      priority: ['Low', 'Medium', 'High'].includes(taskData.priority) ? taskData.priority : 'Medium',
      assignee: String(taskData.assignee || '').trim().slice(0, 50),
      dueDate: taskData.dueDate || '',
      column: ['todo', 'in-progress', 'done'].includes(taskData.column) ? taskData.column : 'todo',
      createdAt: new Date().toISOString()
    };

    state.tasks = [...state.tasks, newTask];
    storage.saveTasks(state.tasks);
    notify(prevState, 'ADD_TASK');

    return newTask;
  }

  /**
   * Update an existing task by ID
   * @param {string} taskId
   * @param {Object} updates - Fields to update
   * @returns {Task|null} Updated task or null if not found
   */
  function updateTask(taskId, updates) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return null;

    const prevState = { ...state, tasks: [...state.tasks] };
    const existingTask = state.tasks[taskIndex];

    const updatedTask = {
      ...existingTask,
      ...updates,
      id: existingTask.id,       // ID cannot be changed
      createdAt: existingTask.createdAt // createdAt cannot be changed
    };

    // Sanitize updated fields
    if (updates.title !== undefined) updatedTask.title = String(updates.title).trim().slice(0, 100);
    if (updates.description !== undefined) updatedTask.description = String(updates.description).trim().slice(0, 1000);
    if (updates.assignee !== undefined) updatedTask.assignee = String(updates.assignee).trim().slice(0, 50);
    if (updates.priority && !['Low', 'Medium', 'High'].includes(updates.priority)) {
      updatedTask.priority = existingTask.priority;
    }
    if (updates.column && !['todo', 'in-progress', 'done'].includes(updates.column)) {
      updatedTask.column = existingTask.column;
    }

    const newTasks = [...state.tasks];
    newTasks[taskIndex] = updatedTask;
    state.tasks = newTasks;

    storage.saveTasks(state.tasks);
    notify(prevState, 'UPDATE_TASK');

    return updatedTask;
  }

  /**
   * Delete a task by ID
   * @param {string} taskId
   * @returns {boolean} Whether deletion was successful
   */
  function deleteTask(taskId) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return false;

    const prevState = { ...state, tasks: [...state.tasks] };
    state.tasks = state.tasks.filter(t => t.id !== taskId);

    storage.saveTasks(state.tasks);
    notify(prevState, 'DELETE_TASK');

    return true;
  }

  /**
   * Move a task to a different column (via drag-and-drop or keyboard)
   * @param {string} taskId
   * @param {string} targetColumn
   * @returns {Object|null} { task, fromColumn, toColumn } or null on failure
   */
  function moveTask(taskId, targetColumn) {
    if (!['todo', 'in-progress', 'done'].includes(targetColumn)) return null;
    const task = getTaskById(taskId);
    if (!task) return null;
    if (task.column === targetColumn) return null; // No-op

    const fromColumn = task.column;
    updateTask(taskId, { column: targetColumn });
    return { task, fromColumn, toColumn: targetColumn };
  }

  // ==========================================
  // FILTER MUTATIONS
  // ==========================================

  function setSearchQuery(query) {
    const prevState = { ...state, filters: { ...state.filters } };
    state.filters = { ...state.filters, searchQuery: query };
    notify(prevState, 'SET_SEARCH_QUERY');
  }

  function setPriorityFilter(priority) {
    const prevState = { ...state, filters: { ...state.filters } };
    state.filters = { ...state.filters, priority: priority || null };
    notify(prevState, 'SET_PRIORITY_FILTER');
  }

  function setAssigneeFilter(assignee) {
    const prevState = { ...state, filters: { ...state.filters } };
    state.filters = { ...state.filters, assignee: assignee || null };
    notify(prevState, 'SET_ASSIGNEE_FILTER');
  }

  function clearFilters() {
    const prevState = { ...state, filters: { ...state.filters } };
    state.filters = { searchQuery: '', priority: null, assignee: null };
    notify(prevState, 'CLEAR_FILTERS');
  }

  // ==========================================
  // VIEW MUTATIONS
  // ==========================================

  function setView(view) {
    if (!['kanban', 'table'].includes(view)) return;
    const prevState = { ...state };
    state.view = view;
    notify(prevState, 'SET_VIEW');
  }

  // ==========================================
  // SORT MUTATIONS
  // ==========================================

  function setSort(field) {
    const prevState = { ...state, sort: { ...state.sort } };

    if (state.sort.field === field) {
      // Toggle direction
      state.sort = {
        field,
        direction: state.sort.direction === 'asc' ? 'desc' : 'asc'
      };
    } else {
      state.sort = { field, direction: 'asc' };
    }

    notify(prevState, 'SET_SORT');
  }

  function clearSort() {
    const prevState = { ...state, sort: { ...state.sort } };
    state.sort = { field: null, direction: 'asc' };
    notify(prevState, 'CLEAR_SORT');
  }

  // ==========================================
  // UI MUTATIONS
  // ==========================================

  function openModal(editingTaskId = null, defaultColumn = 'todo') {
    const prevState = { ...state, ui: { ...state.ui } };
    state.ui = {
      ...state.ui,
      isModalOpen: true,
      editingTaskId: editingTaskId,
      defaultColumn: defaultColumn
    };
    notify(prevState, 'OPEN_MODAL');
  }

  function closeModal() {
    const prevState = { ...state, ui: { ...state.ui } };
    state.ui = {
      ...state.ui,
      isModalOpen: false,
      editingTaskId: null
    };
    notify(prevState, 'CLOSE_MODAL');
  }

  function openMoveDialog(taskId) {
    const prevState = { ...state, ui: { ...state.ui } };
    state.ui = {
      ...state.ui,
      isMoveDialogOpen: true,
      movingTaskId: taskId
    };
    notify(prevState, 'OPEN_MOVE_DIALOG');
  }

  function closeMoveDialog() {
    const prevState = { ...state, ui: { ...state.ui } };
    state.ui = {
      ...state.ui,
      isMoveDialogOpen: false,
      movingTaskId: null
    };
    notify(prevState, 'CLOSE_MOVE_DIALOG');
  }

  // ==========================================
  // PUBLIC API
  // ==========================================
  const store = {
    // Subscription
    subscribe,
    getState,

    // Selectors
    getTasks,
    getFilters,
    getView,
    getSort,
    getFilteredTasks,
    getTasksForColumn,
    getTaskById,
    getUniqueAssignees,

    // Task actions
    init,
    addTask,
    updateTask,
    deleteTask,
    moveTask,

    // Filter actions
    setSearchQuery,
    setPriorityFilter,
    setAssigneeFilter,
    clearFilters,

    // View actions
    setView,

    // Sort actions
    setSort,
    clearSort,

    // UI actions
    openModal,
    closeModal,
    openMoveDialog,
    closeMoveDialog
  };

  global.store = store;
})(window);
