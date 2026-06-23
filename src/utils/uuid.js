/**
 * UUID Generator Utility
 * Generates RFC 4122 compliant UUIDs
 */
(function (global) {
  'use strict';

  /**
   * Generate a random UUID v4
   * @returns {string} A UUID string e.g. "550e8400-e29b-41d4-a716-446655440000"
   */
  function generateUUID() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }

    // Polyfill for environments without crypto.randomUUID
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // Expose globally
  global.generateUUID = generateUUID;
})(window);
