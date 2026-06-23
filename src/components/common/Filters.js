/**
 * Filters Component
 * Manages the search, priority, and assignee filter controls.
 * Syncs DOM inputs with store state and dispatches filter actions.
 */
(function (global) {
  'use strict';

  // DOM references
  const searchInput = document.getElementById('search-input');
  const priorityFilter = document.getElementById('priority-filter');
  const assigneeFilter = document.getElementById('assignee-filter');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const activeFiltersDisplay = document.getElementById('active-filters-display');
  const assigneeSuggestions = document.getElementById('assignee-suggestions');

  let debounceTimer = null;

  /**
   * Initialize the filters component
   */
  function init() {
    attachEventListeners();
    updateAssigneeDropdown();
  }

  /**
   * Attach event listeners to filter inputs
   */
  function attachEventListeners() {
    // Search input with debounce
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          store.setSearchQuery(e.target.value);
        }, 200);
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          searchInput.value = '';
          store.setSearchQuery('');
          searchInput.blur();
        }
      });
    }

    // Priority filter
    if (priorityFilter) {
      priorityFilter.addEventListener('change', (e) => {
        store.setPriorityFilter(e.target.value);
      });
    }

    // Assignee filter
    if (assigneeFilter) {
      assigneeFilter.addEventListener('change', (e) => {
        store.setAssigneeFilter(e.target.value);
      });
    }

    // Clear filters button
    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener('click', () => {
        clearAllFilterInputs();
        store.clearFilters();
      });
    }
  }

  /**
   * Update the assignee filter dropdown with current unique assignees
   */
  function updateAssigneeDropdown() {
    if (!assigneeFilter) return;

    const currentValue = assigneeFilter.value;
    const assignees = store.getUniqueAssignees();

    // Clear existing options (except "All Assignees")
    while (assigneeFilter.options.length > 1) {
      assigneeFilter.remove(1);
    }

    // Add assignee options
    assignees.forEach(assignee => {
      const option = document.createElement('option');
      option.value = assignee;
      option.textContent = `👤 ${assignee}`;
      assigneeFilter.appendChild(option);
    });

    // Restore previous selection if still valid
    if (currentValue && assignees.includes(currentValue)) {
      assigneeFilter.value = currentValue;
    } else if (currentValue && !assignees.includes(currentValue)) {
      // Previously selected assignee no longer exists (was deleted)
      assigneeFilter.value = '';
      store.setAssigneeFilter('');
    }

    // Update datalist for task form
    if (assigneeSuggestions) {
      assigneeSuggestions.innerHTML = '';
      assignees.forEach(assignee => {
        const option = document.createElement('option');
        option.value = assignee;
        assigneeSuggestions.appendChild(option);
      });
    }
  }

  /**
   * Sync filter DOM inputs to current state (for external resets)
   */
  function syncFromState() {
    const filters = store.getFilters();

    if (searchInput && searchInput.value !== filters.searchQuery) {
      searchInput.value = filters.searchQuery || '';
    }

    if (priorityFilter) {
      priorityFilter.value = filters.priority || '';
    }

    if (assigneeFilter) {
      assigneeFilter.value = filters.assignee || '';
    }
  }

  /**
   * Clear all filter input elements (DOM only)
   */
  function clearAllFilterInputs() {
    if (searchInput) searchInput.value = '';
    if (priorityFilter) priorityFilter.value = '';
    if (assigneeFilter) assigneeFilter.value = '';
  }

  /**
   * Update the active filters display badge
   */
  function updateActiveFiltersDisplay() {
    if (!activeFiltersDisplay) return;

    const filters = store.getFilters();
    const tags = [];

    if (filters.searchQuery && filters.searchQuery.trim()) {
      tags.push(`<span class="filter-tag">🔍 "${escapeHtml(filters.searchQuery.trim())}"</span>`);
    }
    if (filters.priority) {
      const icons = { High: '🔴', Medium: '🟡', Low: '🟢' };
      tags.push(`<span class="filter-tag">${icons[filters.priority] || ''} ${escapeHtml(filters.priority)}</span>`);
    }
    if (filters.assignee) {
      tags.push(`<span class="filter-tag">👤 ${escapeHtml(filters.assignee)}</span>`);
    }

    if (tags.length > 0) {
      const filteredCount = store.getFilteredTasks().length;
      const totalCount = store.getTasks().length;
      activeFiltersDisplay.innerHTML = `
        <span style="color: var(--color-text-tertiary); font-size: var(--text-xs);">Active filters:</span>
        ${tags.join('')}
        <span style="color: var(--color-text-tertiary); font-size: var(--text-xs); margin-left: auto;">
          Showing ${filteredCount} of ${totalCount} tasks
        </span>
      `;
      activeFiltersDisplay.removeAttribute('hidden');
    } else {
      activeFiltersDisplay.setAttribute('hidden', '');
    }
  }

  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Expose globally
  global.filtersComponent = {
    init,
    updateAssigneeDropdown,
    syncFromState,
    updateActiveFiltersDisplay
  };
})(window);
