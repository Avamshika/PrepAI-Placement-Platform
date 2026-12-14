(function () {
  const PREFERENCES_KEY = 'prepAIPreferencesV1';
  const CURRENT_PLAN_KEY = 'prepAIPlanCurrentV1';
  const PLAN_HISTORY_KEY = 'prepAIPlanHistoryV1';
  const $ = (id) => document.getElementById(id);
  const safeRead = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch (_) { return fallback; }
  };
  const profile = safeRead('prepAIUser', {});
  let preferences = safeRead(PREFERENCES_KEY, {});

  function inferYear(semester) {
    const n = Number(semester);
    return n ? Math.min(4, Math.max(1, Math.ceil(n / 2))) : '';
  }
  function loadForm() {
    const form = $('preferencesForm');
    form.elements.branch.value = preferences.branch || profile.branch || '';
    form.elements.academicYear.value = String(preferences.academicYear || inferYear(profile.semester) || '');
    form.elements.targetRole.value = preferences.targetRole || profile.targetRole || '';
    form.elements.placementTimeline.value = preferences.placementTimeline || '';
    const suggestedMinutes = Math.min(120, Math.max(30, Math.round((Number(profile.studyHours) || 1) * 60 / 30) * 30));
    form.elements.dailyMinutes.value = String(preferences.dailyMinutes || suggestedMinutes);
    const selfReports = preferences.selfReports || {};
    ['dsa', 'aptitude', 'coreCS', 'interview'].forEach((id) => { form.elements[id].value = selfReports[id] || 'unknown'; });
    const studyDays = preferences.studyDays || [];
    form.querySelectorAll('input[name="studyDays"]').forEach((input) => { input.checked = studyDays.includes(input.value); });
  }
  function completedActivityCount() {
    const saved = safeRead('prepAIPlanChecklistV1', {});
    return Object.values(saved).filter((status) => status === 'completed').length;
  }
  function savePlanVersion(tasks, statuses) {
    const context = { branch: preferences.branch || profile.branch || '', academicYear: preferences.academicYear || '', targetRole: preferences.targetRole || '', placementTimeline: preferences.placementTimeline || '', dailyMinutes: preferences.dailyMinutes || 60, studyDays: preferences.studyDays || [], selfReports: preferences.selfReports || {}, graduationYear: profile.graduationYear || '' };
    const signature = JSON.stringify({ context, taskIds: tasks.map((task) => task.id) });
    let current = safeRead(CURRENT_PLAN_KEY, null);
    if (current && current.signature !== signature) {
      const history = safeRead(PLAN_HISTORY_KEY, []);
      history.unshift(current);
      localStorage.setItem(PLAN_HISTORY_KEY, JSON.stringify(history));
      current = null;
    }
    if (!current) {
      const snapshot = { id: `plan-${Date.now()}`, createdAt: new Date().toISOString(), signature, context, tasks: tasks.map((task) => ({ id: task.id, title: task.title, reasonCode: task.reasonCode, reason: task.reason, status: statuses[task.id] || 'todo' })) };
      localStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(snapshot));
    } else {
      current.tasks = tasks.map((task) => ({ id: task.id, title: task.title, reasonCode: task.reasonCode, reason: task.reason, status: statuses[task.id] || 'todo' }));
      localStorage.setItem(CURRENT_PLAN_KEY, JSON.stringify(current));
    }
    renderPlanHistory();
  }
  function renderPlanHistory() {
    const history = safeRead(PLAN_HISTORY_KEY, []);
    const host = $('planHistory');
    host.replaceChildren();
    if (!history.length) { host.textContent = 'No earlier plan versions yet.'; return; }
    history.forEach((version) => {
      const details = document.createElement('details'); details.className = 'plan-version';
      const summary = document.createElement('summary'); summary.textContent = `Plan from ${new Date(version.createdAt).toLocaleString()} · ${version.context.branch || 'Branch not set'} · ${version.context.targetRole || 'Goal not set'}`;
      const list = document.createElement('ul');
      version.tasks.forEach((task) => { const item=document.createElement('li'); item.textContent=`${task.title} — ${task.status}. Why: ${task.reason}`; list.append(item); });
      details.append(summary,list); host.append(details);
    });
  }
  function render() {
    const enrichedProfile = { ...profile, branch: preferences.branch || profile.branch };
    const tasks = PrepAIPlanner.buildTasks(enrichedProfile, preferences, { completedCount: completedActivityCount() });
    const statuses = PrepAIPlanner.getChecklist(localStorage, tasks.map((task) => task.id));
    savePlanVersion(tasks, statuses);
    const list = $('taskList');
    list.innerHTML = '';
    tasks.forEach((task) => {
      const status = statuses[task.id];
      const article = document.createElement('article');
      article.className = 'plan-task'; article.dataset.state = status;
      const check = document.createElement('input');
      check.type = 'checkbox'; check.className = 'task-check'; check.checked = status === 'completed'; check.disabled = task.locked; check.setAttribute('aria-label', `Mark ${task.title} completed`);
      check.addEventListener('change', () => {
        PrepAIPlanner.setChecklistStatus(localStorage, task.id, check.checked ? 'completed' : 'in-progress', task.locked);
        render();
      });
      const main = document.createElement('div'); main.className = 'task-main';
      const title = document.createElement('h3'); title.textContent = task.title;
      const meta = document.createElement('div'); meta.className = 'task-meta';
      [task.area, `${task.minutes} min`, task.priority, task.reasonCode].forEach((part) => { const span = document.createElement('span'); span.textContent = part; meta.append(span); });
      const reason = document.createElement('p'); reason.className = 'task-reason'; reason.textContent = `Why this: ${task.reason}`;
      const link = document.createElement('a'); link.href = task.href; link.textContent = 'Open activity';
      main.append(title, meta, reason, link);
      const action = document.createElement('div'); action.className = 'task-actions';
      const select = document.createElement('select'); select.setAttribute('aria-label', `Status for ${task.title}`); select.disabled = task.locked;
      [['todo','To do'],['in-progress','In progress'],['completed','Completed'],['skipped','Skipped'],['revision-due','Revision due']].forEach(([value,label]) => { const option = document.createElement('option'); option.value=value; option.textContent=label; select.append(option); });
      select.value = status;
      select.addEventListener('change', () => { PrepAIPlanner.setChecklistStatus(localStorage, task.id, select.value, task.locked); render(); });
      const stateHint = document.createElement('span'); stateHint.className = 'task-status'; stateHint.textContent = task.locked ? 'Complete prerequisite first' : 'Checklist status only · not a mastery result';
      action.append(select, stateHint); article.append(check, main, action); list.append(article);
    });
    const done = Object.values(statuses).filter((status) => status === 'completed').length;
    const completed = Object.values(safeRead('prepAIPlanChecklistV1', {})).filter((status) => status === 'completed').length;
    const remaining = tasks.length - done;
    const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    $('doneCount').textContent = String(done); $('remainingCount').textContent = String(remaining); $('planProgress').value = percent; $('progressLabel').textContent = `${percent}%`;
    const selectedDays = preferences.studyDays || [];
    const todayIsStudyDay = !selectedDays.length || selectedDays.includes(String(new Date().getDay()));
    $('profileSummary').textContent = [preferences.academicYear ? `Year ${preferences.academicYear}` : '', preferences.branch || 'Branch not set', preferences.targetRole || 'Goal not set', preferences.placementTimeline || 'Timeline not set', `${preferences.dailyMinutes || 60} min/day`, selectedDays.length ? (todayIsStudyDay ? 'Today is a preferred study day' : 'Today is outside preferred study days') : 'Study days flexible'].filter(Boolean).join(' · ');
    $('preferencesStatus').dataset.previousCompleted = String(completed);
  }
  $('preferencesForm').addEventListener('submit', (event) => {
    event.preventDefault(); const form = event.currentTarget;
    preferences = {
      ...preferences, branch: form.elements.branch.value, academicYear: form.elements.academicYear.value ? Number(form.elements.academicYear.value) : null,
      targetRole: form.elements.targetRole.value, dailyMinutes: Number(form.elements.dailyMinutes.value),
      placementTimeline: form.elements.placementTimeline.value,
      studyDays: Array.from(form.querySelectorAll('input[name="studyDays"]:checked'), (input) => input.value),
      selfReports: Object.fromEntries(['dsa','aptitude','coreCS','interview'].map((id) => [id, form.elements[id].value]).filter(([,value]) => value !== 'unknown')),
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences)); $('preferencesStatus').textContent = 'Context saved on this device. Plan suggestions refreshed.'; render();
  });
  loadForm(); render();
})();
