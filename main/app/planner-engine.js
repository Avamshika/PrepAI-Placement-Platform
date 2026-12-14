(function (root) {
  const LABELS = { dsa: 'DSA', aptitude: 'Aptitude', coreCS: 'Core CS', interview: 'Interview preparation' };
  const STATUS_KEY = 'prepAIPlanChecklistV1';

  function normalizeBranch(value) {
    const branch = String(value || '').toLowerCase();
    if (/computer|cse|information technology|\bit\b/.test(branch)) return 'CSE / IT';
    if (/electronics|\bece\b/.test(branch)) return 'ECE';
    if (/electrical|\beee\b/.test(branch)) return 'EEE';
    if (/mechanical/.test(branch)) return 'Mechanical';
    if (/civil/.test(branch)) return 'Civil';
    if (/chemical/.test(branch)) return 'Chemical';
    return branch ? 'Other engineering branches' : '';
  }

  function buildTasks(profile, preferences, completion) {
    const selfReports = preferences && preferences.selfReports || {};
    const known = Object.entries(selfReports).filter(([, value]) => ['beginner', 'developing', 'comfortable'].includes(value));
    const tasks = [];
    if (!known.length) {
      tasks.push({ id: 'profile-self-report', title: 'Add your current preparation levels', area: 'Profile', minutes: 5, href: 'planner.html#planSettings', reasonCode: 'INSUFFICIENT_EVIDENCE', reason: 'You have not added optional self-reported levels. These are starting context, not measured results.', priority: 'Set up', locked: false });
    }
    const rank = { beginner: 0, developing: 1, comfortable: 2 };
    const ranked = known.slice().sort((a, b) => rank[a[1]] - rank[b[1]]);
    const selected = ranked[0]?.[0] || null;
    const taskByArea = {
      dsa: { title: 'Work through two array or string problems', area: 'DSA', minutes: 30, href: 'dsa-arena.html?topic=__arrays_strings__', reasonCode: 'SELF_REPORTED_GAP', reason: 'Your self-report marks DSA as an area you are still building. Practice completion is tracked separately from mastery.' },
      coreCS: { title: 'Read one Core CS study note and write a short summary', area: 'Core CS', minutes: 25, href: '../knowledge/knowledge.html', reasonCode: 'SELF_REPORTED_GAP', reason: 'Your self-report marks Core CS as an area you are still building. The notes page contains the available material.' },
      interview: { title: 'Practice one interview prompt and note an example', area: 'Interview', minutes: 20, href: 'interview-studio.html', reasonCode: 'SELF_REPORTED_GAP', reason: 'Your self-report marks interview practice as an area you are still building.' },
      aptitude: { title: 'Review your aptitude preparation goal', area: 'Aptitude', minutes: 15, href: 'profile.html', reasonCode: 'CONTENT_NOT_AVAILABLE', reason: 'Aptitude content and trusted assessment are not available in this release; no practice score is inferred.' }
    };
    if (selected) {
      const selfReport = selfReports[selected];
      const baseTask = taskByArea[selected];
      const recommendation = selfReport === 'comfortable'
        ? { ...baseTask, title: baseTask.title.replace(/^Work through/, 'Keep practicing').replace(/^Read one/, 'Review one').replace(/^Practice one/, 'Keep practicing one'), reasonCode: 'SELF_REPORTED_MAINTENANCE', reason: `You self-reported feeling comfortable in ${baseTask.area}. This maintenance activity is a suggestion, not a measured mastery result.` }
        : baseTask;
      tasks.push({ id: `focus-${selected}`, ...recommendation, priority: selfReport === 'comfortable' ? 'Maintain' : 'Focus', locked: false });
      const secondary = selected === 'dsa' ? 'coreCS' : 'dsa';
      const secondaryLevel = selfReports[secondary];
      const secondaryTask = secondaryLevel === 'comfortable'
        ? { ...taskByArea[secondary], reasonCode: 'SELF_REPORTED_MAINTENANCE', reason: `You self-reported feeling comfortable in ${taskByArea[secondary].area}; this is an optional maintenance activity.` }
        : secondaryLevel
          ? taskByArea[secondary]
          : { ...taskByArea[secondary], reasonCode: 'INSUFFICIENT_EVIDENCE', reason: `There is no self-report or diagnostic evidence for ${taskByArea[secondary].area}; this is an exploratory activity, not a skill-gap classification.` };
      tasks.push({ id: `maintain-${secondary}`, ...secondaryTask, priority: 'Maintain', locked: false });
    } else {
      tasks.push({ id: 'diagnostic-needed', title: 'Review the preparation evidence available', area: 'Assessment', minutes: 10, href: 'planner.html#planSettings', reasonCode: 'INSUFFICIENT_EVIDENCE', reason: 'No diagnostic scores are available in this release. Self-reported levels are optional and are not treated as measured results.', priority: 'Evidence needed', locked: false });
      tasks.push({ id: 'maintain-dsa', ...taskByArea.dsa, priority: 'Explore', locked: false, reasonCode: 'INSUFFICIENT_EVIDENCE', reason: 'Start with existing DSA questions while the platform has insufficient evidence to identify a skill gap.' });
    }
    tasks.push({ id: 'review-project-idea', title: 'Review a branch-matched project idea', area: 'Projects', minutes: 20, href: 'projects.html', reasonCode: 'PROFILE_MATCH', reason: `${normalizeBranch(profile && profile.branch) || 'Your selected engineering branch'} and your selected academic stage filter the project catalog.`, priority: 'Explore', locked: false });
    if (preferences && preferences.placementTimeline === '0-3 months' && completion && completion.completedCount > 0) {
      tasks.push({ id: 'near-term-revision', title: 'Revisit a completed task before adding new material', area: 'Revision', minutes: 15, href: 'roadmap.html', reasonCode: 'TIMELINE_REVISION', reason: 'You selected a placement timeline within three months. This adds a review reminder; it does not infer readiness or predict an outcome.', priority: 'Review', locked: false });
    }
    if (completion && completion.completedCount >= 3) {
      tasks.push({ id: 'revisit-completed', title: 'Revisit one completed activity and review what changed', area: 'Revision', minutes: 15, href: 'roadmap.html', reasonCode: 'COMPLETION_REVIEW', reason: 'You have marked several activities complete. Completion is not mastery, so this is a reminder to revisit one.' , priority: 'Revision', locked: false });
    }
    const limit = Math.max(1, Number(preferences && preferences.dailyMinutes) || 60);
    let used = 0;
    return tasks.filter((task) => {
      if (used + task.minutes > limit) return false;
      used += task.minutes;
      return true;
    });
  }

  function getChecklist(storage, taskIds) {
    let saved = {};
    try { saved = JSON.parse(storage.getItem(STATUS_KEY) || '{}'); } catch (_) { saved = {}; }
    const result = {};
    taskIds.forEach((id) => { result[id] = saved[id] || 'todo'; });
    return result;
  }

  function setChecklistStatus(storage, taskId, status, locked) {
    if (locked || !['todo', 'in-progress', 'completed', 'skipped', 'revision-due'].includes(status)) return false;
    let saved = {};
    try { saved = JSON.parse(storage.getItem(STATUS_KEY) || '{}'); } catch (_) { saved = {}; }
    saved[taskId] = status;
    storage.setItem(STATUS_KEY, JSON.stringify(saved));
    return true;
  }

  function rankProjects(catalog, profile, preferences) {
    const branch = preferences && preferences.branch || normalizeBranch(profile && profile.branch);
    const semesterYear = Number(profile && profile.semester) ? Math.ceil(Number(profile.semester) / 2) : null;
    const year = Number(preferences && preferences.academicYear) || semesterYear;
    const role = preferences && preferences.targetRole || profile && profile.targetRole || '';
    if (!branch || !year) return [];
    const stageEligible = catalog.filter((project) => project.year <= year);
    const direct = stageEligible.filter((project) => project.branches.includes(branch));
    const pool = direct.length ? direct : stageEligible.filter((project) => project.branches.includes('Other engineering branches'));
    return pool.map((project) => {
      let points = 0; const reasons = [];
      if (branch && project.branches.includes(branch)) { points += 12; reasons.push(`matches ${branch}`); }
      else if (branch && project.branches.includes('Other engineering branches')) { points += 3; reasons.push('supports cross-branch practice'); }
      points += Math.max(0, 7 - Math.abs(project.year - year) * 3);
      reasons.push(project.year === year ? `recommended for year ${year}` : `year ${project.year} project is available as a foundation step for year ${year}`);
      if (role && project.roleTags.includes(role)) { points += 5; reasons.push(`connects to ${role}`); }
      const experience = Number(profile && profile.projects) || 0;
      if (profile && profile.projects !== undefined && profile.projects !== '') {
        if (experience > 0 && project.difficulty === 'Beginner') points -= 3;
        if (experience === 0 && project.difficulty === 'Beginner') points += 2;
        reasons.push(`ordered using your self-reported ${experience} prior project${experience === 1 ? '' : 's'}`);
      }
      const listedSkills = Array.isArray(profile && profile.skills) ? profile.skills.map((skill) => String(skill).toLowerCase()) : [];
      if (project.technologies.some((technology) => listedSkills.some((skill) => skill.includes(technology.toLowerCase())))) {
        points += 2; reasons.push('uses a technology you listed in your profile');
      }
      return { project, points, reasons };
    }).sort((a, b) => b.points - a.points || a.project.year - b.project.year);
  }

  const api = { normalizeBranch, buildTasks, rankProjects, getChecklist, setChecklistStatus, statusKey: STATUS_KEY, labels: LABELS };
  root.PrepAIPlanner = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
