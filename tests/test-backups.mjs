import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_TASKS, parseBackup } from '../js/storage.js';
import { tasksAsMarkdown } from '../js/tasks.js';

test('JSON preserves a full board and repeated imports keep local edits', () => {
  const text = JSON.stringify(DEFAULT_TASKS);
  const { tasks, skipped } = parseBackup(text, []);
  assert.deepEqual(tasks, DEFAULT_TASKS);
  assert.equal(skipped, 0);
  tasks[0].title = 'Local edit';
  assert.deepEqual(parseBackup(text, tasks), { tasks: [], skipped: tasks.length });
  assert.equal(tasks[0].title, 'Local edit');
});

test('a mixed backup keeps only the first valid copy and recognized fields', () => {
  const task = { id: '1', title: ' New ', completed: false, label: 'other', extra: true };
  const text = JSON.stringify([
    null, { ...task, title: ' ' }, { ...task, completed: 0 }, { ...task, description: [] },
    task, { ...task, title: 'Duplicate' }
  ]);
  const { tasks, skipped } = parseBackup(text, []);
  assert.equal(skipped, 5);
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].title, 'New');
  assert.equal(tasks[0].label, 'task');
  assert.equal('extra' in tasks[0], false);
  assert.ok(Number.isFinite(Date.parse(tasks[0].createdAt)));
});

test('invalid JSON and non-array backups are rejected', () => {
  assert.throws(() => parseBackup('{', []), SyntaxError);
  assert.throws(() => parseBackup('{}', []), TypeError);
});

test('Markdown keeps pipes, HTML and newlines inside a single task row', () => {
  const table = tasksAsMarkdown([
    { title: 'A | B', label: 'bug', description: '<b>\r\nnext', completed: true },
    { title: 'Pending', label: 'task', completed: false }
  ]);
  assert.deepEqual(table.trim().split('\n').slice(2), [
    '| [x] | A \\| B | bug | &lt;b&gt;<br>next |',
    '| [ ] | Pending | task |  |'
  ]);
});
