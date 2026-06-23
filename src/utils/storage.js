/**
 * Local Storage Utility
 * Provides safe, serialized read/write operations with error handling.
 * Uses the exact key 'kanban_dashboard_tasks' as required by spec.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'kanban_dashboard_tasks';

  const storage = {
    /**
     * Save data to localStorage
     * @param {string} key - Storage key
     * @param {*} data - Data to serialize and store
     */
    save(key, data) {
      try {
        const serialized = JSON.stringify(data);
        localStorage.setItem(key, serialized);
      } catch (error) {
        console.error('[Storage] Failed to save state to Local Storage:', error);
        // QuotaExceededError: try clearing and retrying
        if (error.name === 'QuotaExceededError') {
          try {
            localStorage.removeItem(key);
            localStorage.setItem(key, JSON.stringify(data));
          } catch (retryError) {
            console.error('[Storage] Retry failed after clearing key:', retryError);
          }
        }
      }
    },

    /**
     * Load data from localStorage
     * @param {string} key - Storage key
     * @param {*} fallback - Default value if not found or parse error
     * @returns {*} Parsed data or fallback
     */
    load(key, fallback = []) {
      try {
        const item = localStorage.getItem(key);
        if (item === null || item === undefined) return fallback;
        const parsed = JSON.parse(item);
        return parsed !== null ? parsed : fallback;
      } catch (error) {
        console.error('[Storage] Failed to load state, returning fallback:', error);
        // Clear corrupted data
        try {
          localStorage.removeItem(key);
        } catch (clearError) {
          console.error('[Storage] Could not clear corrupted key:', clearError);
        }
        return fallback;
      }
    },

    /**
     * Remove a specific key from localStorage
     * @param {string} key - Storage key to remove
     */
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.error('[Storage] Failed to remove key:', error);
      }
    },

    /**
     * Check if localStorage is available
     * @returns {boolean}
     */
    isAvailable() {
      try {
        const testKey = '__storage_test__';
        localStorage.setItem(testKey, '1');
        localStorage.removeItem(testKey);
        return true;
      } catch {
        return false;
      }
    },

    // Shorthand methods for the app's primary storage key
    saveTasks(tasks) {
      this.save(STORAGE_KEY, tasks);
    },

    loadTasks() {
      return this.load(STORAGE_KEY, []);
    },

    clearTasks() {
      this.remove(STORAGE_KEY);
    },

    STORAGE_KEY
  };

  // Expose globally
  global.storage = storage;
})(window);
