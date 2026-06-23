/**
 * @jest-environment jsdom
 */

// Load the utility into the global scope
require('../src/utils/filters.js');
const { filterUtils } = global;

describe('Filter & Sorting Utilities', () => {
  const mockTasks = [
    { id: '1', title: 'Task A', priority: 'High', assignee: 'Alice', column: 'todo', dueDate: '2026-06-25' },
    { id: '2', title: 'Task B', priority: 'Low', assignee: 'Bob', column: 'in-progress', dueDate: '2026-06-26' },
    { id: '3', title: 'Find API', priority: 'High', assignee: 'Alice', column: 'done', dueDate: '2026-06-24' },
    { id: '4', title: 'Task C', priority: 'Medium', assignee: 'Charlie', column: 'todo', dueDate: '' },
  ];

  describe('getTasksForColumn', () => {
    it('should return only tasks in the specified column', () => {
      const todoTasks = filterUtils.getTasksForColumn(mockTasks, 'todo');
      expect(todoTasks.length).toBe(2);
      expect(todoTasks[0].id).toBe('1');
      expect(todoTasks[1].id).toBe('4');
    });
  });

  describe('getFilteredTasks (Conjunctive AND logic)', () => {
    it('should filter by title search query', () => {
      const filters = { searchQuery: 'api', priority: null, assignee: null };
      const filtered = filterUtils.getFilteredTasks(mockTasks, filters);
      expect(filtered.length).toBe(1);
      expect(filtered[0].title).toBe('Find API');
    });

    it('should filter by priority', () => {
      const filters = { searchQuery: '', priority: 'High', assignee: null };
      const filtered = filterUtils.getFilteredTasks(mockTasks, filters);
      expect(filtered.length).toBe(2);
      expect(filtered.every(t => t.priority === 'High')).toBe(true);
    });

    it('should apply composite AND logic (Search + Priority + Assignee)', () => {
      const filters = { searchQuery: 'api', priority: 'High', assignee: 'Alice' };
      const filtered = filterUtils.getFilteredTasks(mockTasks, filters);
      expect(filtered.length).toBe(1);
      expect(filtered[0].id).toBe('3');
    });

    it('should return no tasks if AND logic is not met', () => {
      const filters = { searchQuery: 'Task A', priority: 'Low', assignee: null };
      const filtered = filterUtils.getFilteredTasks(mockTasks, filters);
      expect(filtered.length).toBe(0);
    });
  });

  describe('sortTasks', () => {
    it('should sort by priority descending', () => {
      const sorted = filterUtils.sortTasks(mockTasks, 'priority', 'desc');
      // High (3) -> Medium (2) -> Low (1)
      expect(sorted[0].priority).toBe('High');
      expect(sorted[1].priority).toBe('High');
      expect(sorted[2].priority).toBe('Medium');
      expect(sorted[3].priority).toBe('Low');
    });

    it('should sort by due date ascending, placing empty dates at the end', () => {
      const sorted = filterUtils.sortTasks(mockTasks, 'dueDate', 'asc');
      expect(sorted[0].dueDate).toBe('2026-06-24');
      expect(sorted[1].dueDate).toBe('2026-06-25');
      expect(sorted[2].dueDate).toBe('2026-06-26');
      expect(sorted[3].dueDate).toBe('');
    });
  });

  describe('getUniqueAssignees', () => {
    it('should return a sorted array of unique assignees', () => {
      const assignees = filterUtils.getUniqueAssignees(mockTasks);
      expect(assignees).toEqual(['Alice', 'Bob', 'Charlie']);
    });
  });
});
