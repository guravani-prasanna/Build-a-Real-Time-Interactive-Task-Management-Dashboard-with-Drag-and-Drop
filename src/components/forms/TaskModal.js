/**
 * Task Modal Component
 * Handles the Create/Edit task modal dialog.
 * Implements: focus trapping, keyboard dismissal, validation,
 * and both create/edit modes.
 */
(function (global) {
  'use strict';

  // DOM references
  const modal = document.getElementById('task-modal');
  const modalTitle = document.getElementById('modal-title');
  const taskForm = document.getElementById('task-form');
  const taskIdInput = document.getElementById('task-id');
  const taskColumnHidden = document.getElementById('task-column-hidden');
  const taskTitleInput = document.getElementById('task-title');
  const taskDescriptionInput = document.getElementById('task-description');
  const taskPriorityInput = document.getElementById('task-priority');
  const taskColumnSelect = document.getElementById('task-column-select');
  const taskAssigneeInput = document.getElementById('task-assignee');
  const taskDueDateInput = document.getElementById('task-due-date');
  const titleError = document.getElementById('title-error');
  const descCount = document.getElementById('desc-count');
  const submitBtn = document.getElementById('modal-submit-btn');
  const deleteBtn = document.getElementById('delete-task-btn');
  const cancelBtn = document.getElementById('modal-cancel-btn');
  const closeBtn = document.getElementById('modal-close-btn');

  // Move dialog
  const moveDialog = document.getElementById('move-task-dialog');
  const moveDialogClose = document.getElementById('move-dialog-close');
  const moveDialogTaskTitle = document.getElementById('move-dialog-task-title');
  const moveColBtns = document.querySelectorAll('.btn-move-col');

  // Focus trap state
  let previousFocus = null;

  /**
   * Initialize modal component
   */
  function init() {
    attachModalEvents();
    attachMoveDialogEvents();
  }

  /**
   * Attach all modal event listeners
   */
  function attachModalEvents() {
    // Form submission
    if (taskForm) {
      taskForm.addEventListener('submit', handleFormSubmit);
    }

    // Description character counter
    if (taskDescriptionInput) {
      taskDescriptionInput.addEventListener('input', updateDescCount);
    }

    // Title validation on blur
    if (taskTitleInput) {
      taskTitleInput.addEventListener('input', clearTitleError);
      taskTitleInput.addEventListener('blur', validateTitle);
    }

    // Cancel/Close buttons
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    // Delete button
    if (deleteBtn) {
      deleteBtn.addEventListener('click', handleDelete);
    }

    // Backdrop click to close
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });

      // Keyboard handling within modal
      modal.addEventListener('keydown', handleModalKeydown);
    }
  }

  /**
   * Attach move dialog event listeners
   */
  function attachMoveDialogEvents() {
    if (moveDialogClose) {
      moveDialogClose.addEventListener('click', closeMoveDialog);
    }

    if (moveDialog) {
      moveDialog.addEventListener('click', (e) => {
        if (e.target === moveDialog) closeMoveDialog();
      });

      moveDialog.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMoveDialog();
        handleFocusTrap(e, moveDialog);
      });
    }

    moveColBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetColumn = btn.dataset.target;
        const { movingTaskId } = store.getState().ui;

        if (!movingTaskId || !targetColumn) return;

        const result = store.moveTask(movingTaskId, targetColumn);
        if (result) {
          toast.taskMoved(result.task.title, result.fromColumn, result.toColumn);
        }

        closeMoveDialog();
      });
    });
  }

  // ==========================================
  // MODAL OPEN / CLOSE
  // ==========================================

  /**
   * Open the modal in create or edit mode
   * @param {string|null} editingTaskId - null for create, task ID for edit
   * @param {string} defaultColumn - Default column for new tasks
   */
  function openModal(editingTaskId = null, defaultColumn = 'todo') {
    if (!modal) return;

    // Save focus origin for restoration on close
    previousFocus = document.activeElement;

    const isEditing = Boolean(editingTaskId);
    const task = isEditing ? store.getTaskById(editingTaskId) : null;

    // Reset form
    resetForm();

    if (isEditing && task) {
      // Edit mode: populate fields
      populateForm(task);
      modalTitle.textContent = 'Edit Task';
      submitBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M2 7l4 4 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Save Changes
      `;
      submitBtn.setAttribute('aria-label', 'Save task changes');
      if (deleteBtn) deleteBtn.removeAttribute('hidden');
    } else {
      // Create mode: set defaults
      modalTitle.textContent = 'Create New Task';
      submitBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M2 7l4 4 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Create Task
      `;
      submitBtn.setAttribute('aria-label', 'Create new task');
      if (deleteBtn) deleteBtn.setAttribute('hidden', '');

      // Set default column
      if (taskColumnSelect) taskColumnSelect.value = defaultColumn || 'todo';
      if (taskColumnHidden) taskColumnHidden.value = defaultColumn || 'todo';
    }

    // Show modal
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';

    // Focus first input after animation
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (taskTitleInput) taskTitleInput.focus();
      });
    });
  }

  /**
   * Close the modal and restore focus
   */
  function closeModal() {
    if (!modal) return;

    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';

    store.closeModal();

    // Restore focus
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
    previousFocus = null;
  }

  // ==========================================
  // MOVE DIALOG OPEN / CLOSE
  // ==========================================

  /**
   * Open the move task dialog
   * @param {string} taskId
   */
  function openMoveDialog(taskId) {
    if (!moveDialog) return;

    const task = store.getTaskById(taskId);
    if (!task) return;

    previousFocus = document.activeElement;

    // Update task title display
    if (moveDialogTaskTitle) {
      moveDialogTaskTitle.textContent = `Move: "${task.title}"`;
    }

    // Disable the current column button
    moveColBtns.forEach(btn => {
      btn.disabled = btn.dataset.target === task.column;
    });

    moveDialog.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';

    // Focus the first enabled button
    requestAnimationFrame(() => {
      const firstEnabled = moveDialog.querySelector('.btn-move-col:not([disabled])');
      if (firstEnabled) firstEnabled.focus();
    });
  }

  /**
   * Close the move dialog
   */
  function closeMoveDialog() {
    if (!moveDialog) return;

    moveDialog.setAttribute('hidden', '');
    document.body.style.overflow = '';

    store.closeMoveDialog();

    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
    previousFocus = null;
  }

  // ==========================================
  // FORM MANAGEMENT
  // ==========================================

  /**
   * Reset the form to blank state
   */
  function resetForm() {
    if (taskForm) taskForm.reset();
    if (taskIdInput) taskIdInput.value = '';
    if (taskColumnHidden) taskColumnHidden.value = 'todo';
    if (taskColumnSelect) taskColumnSelect.value = 'todo';
    if (taskPriorityInput) taskPriorityInput.value = 'Medium';
    clearTitleError();
    updateDescCount();
  }

  /**
   * Populate the form with a task's data (edit mode)
   * @param {Task} task
   */
  function populateForm(task) {
    if (taskIdInput) taskIdInput.value = task.id;
    if (taskTitleInput) taskTitleInput.value = task.title;
    if (taskDescriptionInput) taskDescriptionInput.value = task.description || '';
    if (taskPriorityInput) taskPriorityInput.value = task.priority;
    if (taskColumnSelect) taskColumnSelect.value = task.column;
    if (taskColumnHidden) taskColumnHidden.value = task.column;
    if (taskAssigneeInput) taskAssigneeInput.value = task.assignee || '';
    if (taskDueDateInput) taskDueDateInput.value = task.dueDate || '';
    updateDescCount();
  }

  /**
   * Update the description character counter
   */
  function updateDescCount() {
    if (!taskDescriptionInput || !descCount) return;
    const len = taskDescriptionInput.value.length;
    descCount.textContent = `${len} / 1000`;
    descCount.style.color = len > 900 ? 'var(--color-warning)' : 'var(--color-text-muted)';
  }

  /**
   * Validate title field
   * @returns {boolean} Whether the title is valid
   */
  function validateTitle() {
    if (!taskTitleInput || !taskTitleInput.value.trim()) {
      showTitleError();
      return false;
    }
    clearTitleError();
    return true;
  }

  function showTitleError() {
    if (taskTitleInput) {
      taskTitleInput.classList.add('error');
      taskTitleInput.setAttribute('aria-invalid', 'true');
    }
    if (titleError) titleError.removeAttribute('hidden');
  }

  function clearTitleError() {
    if (taskTitleInput) {
      taskTitleInput.classList.remove('error');
      taskTitleInput.removeAttribute('aria-invalid');
    }
    if (titleError) titleError.setAttribute('hidden', '');
  }

  // ==========================================
  // FORM SUBMISSION
  // ==========================================

  /**
   * Handle form submission (create or update)
   * @param {Event} e
   */
  function handleFormSubmit(e) {
    e.preventDefault();

    if (!validateTitle()) {
      taskTitleInput.focus();
      return;
    }

    const formData = {
      title: taskTitleInput ? taskTitleInput.value.trim() : '',
      description: taskDescriptionInput ? taskDescriptionInput.value.trim() : '',
      priority: taskPriorityInput ? taskPriorityInput.value : 'Medium',
      column: taskColumnSelect ? taskColumnSelect.value : 'todo',
      assignee: taskAssigneeInput ? taskAssigneeInput.value.trim() : '',
      dueDate: taskDueDateInput ? taskDueDateInput.value : ''
    };

    const editingTaskId = taskIdInput ? taskIdInput.value : '';

    if (editingTaskId) {
      // Edit mode
      store.updateTask(editingTaskId, formData);
      toast.taskUpdated(formData.title);
    } else {
      // Create mode
      store.addTask(formData);
      toast.taskCreated(formData.title);
    }

    // Update assignee dropdown with new assignees
    filtersComponent.updateAssigneeDropdown();

    closeModal();
  }

  /**
   * Handle task deletion from the modal
   */
  function handleDelete() {
    const taskId = taskIdInput ? taskIdInput.value : '';
    if (!taskId) return;

    const task = store.getTaskById(taskId);
    if (!task) return;

    if (!window.confirm(`Delete "${task.title}"?\n\nThis action cannot be undone.`)) return;

    const title = task.title;
    closeModal();
    store.deleteTask(taskId);
    toast.taskDeleted(title);
  }

  // ==========================================
  // ACCESSIBILITY: FOCUS TRAP
  // ==========================================

  /**
   * Handle keyboard events inside the modal (focus trapping + escape)
   * @param {KeyboardEvent} e
   */
  function handleModalKeydown(e) {
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    handleFocusTrap(e, modal);
  }

  /**
   * Trap keyboard focus within a dialog element
   * @param {KeyboardEvent} e
   * @param {HTMLElement} container
   */
  function handleFocusTrap(e, container) {
    if (e.key !== 'Tab') return;

    // Get all focusable elements within the container
    const focusable = Array.from(container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(el => !el.closest('[hidden]'));

    if (focusable.length === 0) return;

    const firstEl = focusable[0];
    const lastEl = focusable[focusable.length - 1];

    if (e.shiftKey) {
      // Shift+Tab: going backwards
      if (document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      }
    } else {
      // Tab: going forwards
      if (document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }
  }

  // ==========================================
  // STORE-DRIVEN RENDERING
  // ==========================================

  /**
   * React to store UI state changes
   * @param {Object} state
   * @param {string} action
   */
  function onStoreChange(state, prevState, action) {
    const { isModalOpen, editingTaskId, defaultColumn } = state.ui;
    const { isMoveDialogOpen, movingTaskId } = state.ui;

    // Handle modal state changes
    if (action === 'OPEN_MODAL' && isModalOpen) {
      openModal(editingTaskId, defaultColumn);
    }

    if (action === 'OPEN_MOVE_DIALOG' && isMoveDialogOpen) {
      openMoveDialog(movingTaskId);
    }
  }

  // Subscribe to store changes to handle open/close via store dispatch
  store.subscribe(onStoreChange);

  // Expose globally
  global.taskModal = {
    init,
    openModal,
    closeModal,
    openMoveDialog,
    closeMoveDialog
  };
})(window);
