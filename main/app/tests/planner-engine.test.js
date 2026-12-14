const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const planner = require('../planner-engine.js');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'projects.json'), 'utf8'));

test('academic branch aliases normalize without assuming an unknown branch is CSE', () => {
  assert.equal(planner.normalizeBranch('Computer Science and Engineering'), 'CSE / IT');
  assert.equal(planner.normalizeBranch('Electronics and Communication'), 'ECE');
  assert.equal(planner.normalizeBranch('Aerospace Engineering'), 'Other engineering branches');
  assert.equal(planner.normalizeBranch(''), '');
});

test('profile evidence changes daily plan focus and reasons remain explicit', () => {
  const base = { dailyMinutes: 120, selfReports: { dsa: 'beginner', aptitude: 'comfortable', coreCS: 'comfortable' } };
  const changed = { ...base, selfReports: { dsa: 'comfortable', aptitude: 'beginner', coreCS: 'comfortable' } };
  const a = planner.buildTasks({ branch: 'CSE' }, base, { completedCount: 0 });
  const b = planner.buildTasks({ branch: 'CSE' }, changed, { completedCount: 0 });
  assert.notEqual(a[0].id, b[0].id);
  assert.equal(a[0].reasonCode, 'SELF_REPORTED_GAP');
  assert.match(a[0].reason, /self-report/i);
  assert.equal(b[0].reasonCode, 'CONTENT_NOT_AVAILABLE');
  assert.match(b[0].reason, /not available/i);
});

test('missing assessment evidence is reported as unknown rather than a gap or mastery', () => {
  const tasks = planner.buildTasks({}, { dailyMinutes: 120, selfReports: {} }, { completedCount: 0 });
  assert.equal(tasks[0].reasonCode, 'INSUFFICIENT_EVIDENCE');
  assert.match(tasks[0].reason, /not measured results/i);
  assert.ok(tasks.some((task) => /No diagnostic scores/.test(task.reason)));
  assert.ok(tasks.every((task) => !/mastered|mastery score/i.test(task.title)));
});

test('daily task allocation respects a short available time budget', () => {
  const tasks = planner.buildTasks({}, { dailyMinutes: 30, selfReports: { dsa: 'beginner', coreCS: 'developing' } }, { completedCount: 0 });
  assert.ok(tasks.reduce((sum, task) => sum + task.minutes, 0) <= 30);
});

test('saved completion evidence can add a review task without becoming mastery evidence', () => {
  const preferences = { dailyMinutes: 120, selfReports: { dsa: 'beginner' } };
  const early = planner.buildTasks({}, preferences, { completedCount: 0 });
  const later = planner.buildTasks({}, preferences, { completedCount: 3 });
  assert.ok(!early.some((task) => task.reasonCode === 'COMPLETION_REVIEW'));
  assert.ok(later.some((task) => task.reasonCode === 'COMPLETION_REVIEW'));
  assert.match(later.find((task) => task.reasonCode === 'COMPLETION_REVIEW').reason, /not mastery/i);
});

test('branch, year, role and experience produce different project ordering', () => {
  const cse = planner.rankProjects(catalog, { branch: 'CSE', projects: 0 }, { academicYear: 1, targetRole: 'Software development' });
  const ece = planner.rankProjects(catalog, { branch: 'ECE', projects: 2 }, { academicYear: 3, targetRole: 'Core engineering' });
  assert.notEqual(cse[0].project.id, ece[0].project.id);
  assert.ok(cse.every((entry) => entry.project.branches.includes('CSE / IT')));
  assert.ok(ece.every((entry) => entry.project.branches.includes('ECE')));
  assert.ok(cse[0].reasons.length > 0);
});

test('project catalog covers requested branches, academic stages and project levels', () => {
  const branchSet = new Set(catalog.flatMap((project) => project.branches));
  for (const branch of ['CSE / IT','ECE','EEE','Mechanical','Civil','Chemical','Other engineering branches']) assert.ok(branchSet.has(branch), `${branch} is covered`);
  for (const level of ['Beginner','Intermediate','Advanced']) assert.ok(catalog.some((project) => project.difficulty === level), `${level} projects exist`);
  for (const project of catalog) {
    assert.ok(project.id && project.title && project.description && project.year && project.stage);
    for (const field of ['technologies','skills','prerequisites','milestones','deliverables','extensions','sources']) assert.ok(Array.isArray(project[field]) && project[field].length, `${project.id} has ${field}`);
    assert.ok(project.hours > 0 && project.github);
  }
});

test('checklist state persists valid statuses and refuses locked completion', () => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.equal(planner.setChecklistStatus(storage, 'task-a', 'completed', true), false);
  assert.equal(storage.getItem(planner.statusKey), null);
  assert.equal(planner.setChecklistStatus(storage, 'task-a', 'completed', false), true);
  assert.equal(planner.getChecklist(storage, ['task-a'])['task-a'], 'completed');
  assert.equal(planner.setChecklistStatus(storage, 'task-a', 'unknown-status', false), false);
});
