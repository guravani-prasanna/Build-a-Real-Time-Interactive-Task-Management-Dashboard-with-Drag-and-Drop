/**
 * Toast Notification System
 * Provides transient, non-blocking visual feedback for user actions.
 * Toasts auto-dismiss after a configurable duration.
 */
(function (global) {
  'use strict';

  const DEFAULT_DURATION = 4000; // ms
  const toastContainer = document.getElementById('toast-container');

  const ICONS = {
    success: '✅',
    info: 'ℹ️',
    warning: '⚠️',
    error: '❌',
    move: '↗️',
    create: '✨',
    delete: '🗑️',
    edit: '✏️'
  };

  /**
   * Show a toast notification
   * @param {Object} options
   * @param {string} options.title - Toast title
   * @param {string} [options.message] - Optional body message
   * @param {'success'|'info'|'warning'|'error'} [options.type='success'] - Type
   * @param {number} [options.duration=4000] - Auto-dismiss duration in ms
   * @param {string} [options.icon] - Custom emoji/icon override
   */
  function showToast({ title, message = '', type = 'success', duration = DEFAULT_DURATION, icon = null }) {
    if (!toastContainer) return;

    const id = generateUUID();
    const iconEmoji = icon || ICONS[type] || ICONS.info;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.id = `toast-${id}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.setAttribute('data-toast-id', id);
    toast.style.setProperty('--toast-duration', `${duration}ms`);

    // Set progress bar animation duration
    const style = document.createElement('style');
    style.textContent = `#toast-${id}::after { animation-duration: ${duration}ms; }`;
    document.head.appendChild(style);

    toast.innerHTML = `
      <div class="toast-icon" aria-hidden="true">${iconEmoji}</div>
      <div class="toast-content">
        <div class="toast-title">${escapeHtml(title)}</div>
        ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ''}
      </div>
      <button class="toast-close" aria-label="Dismiss notification" title="Dismiss">×</button>
    `;

    // Close button handler
    toast.querySelector('.toast-close').addEventListener('click', () => {
      removeToast(toast, style);
    });

    toastContainer.appendChild(toast);

    // Auto-dismiss
    const timer = setTimeout(() => {
      removeToast(toast, style);
    }, duration);

    // Cancel auto-dismiss on hover (pause)
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', () => {
      setTimeout(() => removeToast(toast, style), 1000);
    });

    // Limit to 5 toasts at once
    const existingToasts = toastContainer.querySelectorAll('.toast:not(.removing)');
    if (existingToasts.length > 5) {
      removeToast(existingToasts[0]);
    }
  }

  /**
   * Remove a toast with exit animation
   * @param {HTMLElement} toast
   * @param {HTMLStyleElement} [styleEl] - Optional style element to clean up
   */
  function removeToast(toast, styleEl = null) {
    if (!toast || toast.classList.contains('removing')) return;
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => {
      toast.remove();
      if (styleEl) styleEl.remove();
    }, { once: true });
  }

  /**
   * Escape HTML to prevent XSS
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

  // ==========================================
  // CONVENIENCE METHODS
  // ==========================================

  function toastSuccess(title, message) {
    showToast({ title, message, type: 'success', icon: ICONS.success });
  }

  function toastInfo(title, message) {
    showToast({ title, message, type: 'info', icon: ICONS.info });
  }

  function toastWarning(title, message) {
    showToast({ title, message, type: 'warning', icon: ICONS.warning });
  }

  function toastError(title, message) {
    showToast({ title, message, type: 'error', icon: ICONS.error });
  }

  function toastTaskCreated(taskTitle) {
    showToast({
      title: 'Task Created',
      message: `"${taskTitle}" has been added to your board.`,
      type: 'success',
      icon: ICONS.create
    });
  }

  function toastTaskUpdated(taskTitle) {
    showToast({
      title: 'Task Updated',
      message: `"${taskTitle}" has been updated successfully.`,
      type: 'info',
      icon: ICONS.edit
    });
  }

  function toastTaskDeleted(taskTitle) {
    showToast({
      title: 'Task Deleted',
      message: `"${taskTitle}" has been permanently removed.`,
      type: 'warning',
      icon: ICONS.delete
    });
  }

  function toastTaskMoved(taskTitle, fromColumn, toColumn) {
    const columnNames = {
      'todo': 'To Do',
      'in-progress': 'In Progress',
      'done': 'Done'
    };
    showToast({
      title: 'Task Moved',
      message: `"${taskTitle}" moved to ${columnNames[toColumn] || toColumn}.`,
      type: 'success',
      icon: ICONS.move
    });
  }

  // Expose globally
  global.toast = {
    show: showToast,
    success: toastSuccess,
    info: toastInfo,
    warning: toastWarning,
    error: toastError,
    taskCreated: toastTaskCreated,
    taskUpdated: toastTaskUpdated,
    taskDeleted: toastTaskDeleted,
    taskMoved: toastTaskMoved
  };
})(window);
