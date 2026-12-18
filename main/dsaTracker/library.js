const catalogPaths = ['../roadmap/coding_questions.json', '../roadmap/additional_questions.json'];
const draftStorageKey = 'prepAICodingDrafts';
const stateStorageKey = 'prepAICodingQuestionState';
const preferenceKey = 'prepAICodingPlatform';
let questions = [];
let selectedQuestion = null;
let searchDebounce;
let pythonRuntimeSourcePromise;

const elements = {
  search: document.getElementById('questionSearch'),
  topic: document.getElementById('topicFilter'),
  difficulty: document.getElementById('difficultyFilter'),
  company: document.getElementById('companyFilter'),
  status: document.getElementById('statusFilter'),
  list: document.getElementById('questionList'),
  detail: document.getElementById('questionDetail'),
  count: document.getElementById('resultCount')
};

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function normalized(value) {
  return String(value || '').toLowerCase().trim();
}

function makeSlug(title) {
  return normalized(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function questionState() {
  return readStorage(stateStorageKey, {});
}

function populateFilters() {
  const topics = [...new Set(questions.map((question) => question.topic))].sort();
  const companies = [...new Set(questions.flatMap((question) => (Array.isArray(question.company) ? question.company : [question.company]).filter(Boolean)))].sort();
  topics.forEach((topic) => elements.topic.add(new Option(topic, topic)));
  companies.forEach((company) => elements.company.add(new Option(company, company)));

  const requestedTopic = new URLSearchParams(window.location.search).get('topic');
  if (requestedTopic) {
    const matches = topicMatches(requestedTopic);
    if (matches.length === 1) elements.topic.value = matches[0];
    else if (matches.length > 10) elements.topic.value = '__all_dsa__';
    else if (matches.includes('Arrays') && matches.includes('Strings')) elements.topic.value = '__arrays_strings__';
    else if (matches.includes('Trees') && matches.includes('Trie')) elements.topic.value = '__trees__';
    renderQuestions();
    const first = filteredQuestions()[0];
    if (first) openQuestion(first.id);
    const cleanedUrl = new URL(window.location.href);
    cleanedUrl.searchParams.delete('topic');
    window.history.replaceState({}, '', cleanedUrl);
  }

  const requestedQuestion = Number(new URLSearchParams(window.location.search).get('question'));
  if (requestedQuestion) openQuestion(requestedQuestion);
}

function topicMatches(topic) {
  const value = normalized(topic);
  if (value.includes('array') || value.includes('string') || value.includes('problem-solving')) return ['Arrays', 'Strings', 'Two Pointers', 'Sliding Window'];
  if (value.includes('dsa') || value.includes('coding practice')) return ['Arrays', 'Strings', 'Two Pointers', 'Sliding Window', 'Linked List', 'Stack/Queue', 'Trees', 'Graphs', 'DP', 'Binary Search', 'Hashing', 'Recursion'];
  if (value.includes('tree')) return ['Trees', 'Trie'];
  if (value.includes('graph')) return ['Graphs'];
  if (value.includes('dynamic program') || value === 'dp') return ['DP'];
  if (value.includes('binary search')) return ['Binary Search'];
  if (value.includes('linked list')) return ['Linked List'];
  if (value.includes('stack') || value.includes('queue')) return ['Stack/Queue'];
  if (value.includes('recursion') || value.includes('backtrack')) return ['Recursion', 'Backtracking'];
  if (value.includes('hash')) return ['Hashing'];
  return questions.map((question) => question.topic).filter((value, index, values) => values.indexOf(value) === index);
}

function filteredQuestions() {
  const query = normalized(elements.search.value);
  const topic = elements.topic.value;
  const difficulty = elements.difficulty.value;
  const company = elements.company.value;
  const status = elements.status.value;
  const state = questionState();
  return questions.filter((question) => {
    const questionCompanies = Array.isArray(question.company) ? question.company : [question.company];
    const matchesQuery = !query || `${question.title} ${question.topic} ${question.focus} ${question.description} ${questionCompanies.join(' ')}`.toLowerCase().includes(query);
    const matchesTopic = !topic
      || question.topic === topic
      || (topic === '__all_dsa__' && !['Core CS'].includes(question.topic))
      || (topic === '__arrays_strings__' && ['Arrays', 'Strings', 'Two Pointers', 'Sliding Window'].includes(question.topic))
      || (topic === '__trees__' && ['Trees', 'Trie'].includes(question.topic));
    const matchesDifficulty = !difficulty || question.difficulty === difficulty;
    const matchesCompany = !company || questionCompanies.includes(company);
    const solved = Boolean(state[question.id]?.solved);
    const matchesStatus = !status || (status === 'solved' ? solved : !solved);
    return matchesQuery && matchesTopic && matchesDifficulty && matchesCompany && matchesStatus;
  });
}

function renderQuestions() {
  const matches = filteredQuestions();
  const state = questionState();
  elements.count.textContent = `${matches.length} of ${questions.length} questions · ${Object.values(state).filter((item) => item?.solved).length} solved`;
  elements.list.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement('p');
    empty.className = 'tool-empty tool-panel';
    empty.textContent = 'No questions match these filters. Try a broader topic, company, or difficulty.';
    elements.list.append(empty);
    return;
  }
  matches.forEach((question) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'question-row';
    button.dataset.questionId = question.id;
    button.setAttribute('aria-current', String(selectedQuestion?.id === question.id));
    const companyLabel = Array.isArray(question.company) ? question.company.join(', ') : question.company;
    button.innerHTML = `<span class="question-id">#${question.id}</span><span><span class="question-row__title">${escapeHtml(question.title)}${state[question.id]?.solved ? ' <span class="solved-mark">✓</span>' : ''}</span><span class="question-row__topic">${escapeHtml(question.topic)}${companyLabel ? ` · ${escapeHtml(companyLabel)}` : ''}</span></span><span class="question-difficulty question-difficulty--${normalized(question.difficulty)}">${escapeHtml(question.difficulty)}</span>`;
    button.addEventListener('click', () => openQuestion(question.id));
    elements.list.append(button);
  });
}

function renderDailyQuestions() {
  const now = new Date();
  document.getElementById('dailyDate').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).format(now);
  const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const daily = Array.from({ length: 3 }, (_, index) => questions[(dayNumber * 3 + index) % questions.length]);
  const container = document.getElementById('dailyQuestions');
  container.replaceChildren();
  daily.forEach((question, index) => {
    const card = document.createElement('article');
    card.className = 'daily-question';
    const label = document.createElement('span'); label.className = 'tool-eyebrow'; label.textContent = ['Warm up', 'Build depth', 'Stretch'][index];
    const link = document.createElement('a'); link.href = `#question-${question.id}`; link.textContent = question.title;
    link.addEventListener('click', (event) => { event.preventDefault(); openQuestion(question.id); document.getElementById('questionDetail').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const description = document.createElement('p'); description.textContent = question.description;
    const tags = document.createElement('div'); tags.className = 'question-tags';
    [question.topic, question.difficulty].forEach((value) => { const tag = document.createElement('span'); tag.className = 'question-tag'; tag.textContent = value; tags.append(tag); });
    card.append(label, link, description, tags); container.append(card);
  });
}

function openQuestion(questionId) {
  const question = questions.find((item) => item.id === Number(questionId));
  if (!question) return;
  selectedQuestion = question;
  const drafts = readStorage(draftStorageKey, {});
  const savedState = questionState()[question.id] || {};
  const draft = drafts[question.id] || {};
  const platform = localStorage.getItem(preferenceKey) || 'local';
  const companies = Array.isArray(question.company) ? question.company : [question.company];
  const detail = elements.detail;
  detail.innerHTML = `
    <div class="question-detail__head">
      <p class="tool-eyebrow">${escapeHtml(question.topic)} · ${escapeHtml(question.difficulty)} · Question ${question.id}</p>
      <h2>${escapeHtml(question.title)}</h2>
      <div class="question-tags">${companies.map((company) => `<span class="question-tag">${escapeHtml(company)}</span>`).join('')}<span class="question-tag">${escapeHtml(question.focus)}</span></div>
    </div>
    <div class="question-detail__body">
      <div class="question-description"><p>${escapeHtml(question.description)}</p><p><strong>Think about:</strong> ${escapeHtml(question.focus)}. Clarify the input constraints, describe a straightforward approach, then improve its time and space complexity.</p></div>
      <label class="workspace-label" for="codeDraft">Your solution draft <select id="languageSelect" aria-label="Draft language"><option ${draft.language === 'JavaScript' ? 'selected' : ''}>JavaScript</option><option ${draft.language === 'Python' ? 'selected' : ''}>Python</option><option ${draft.language === 'Java' ? 'selected' : ''}>Java</option><option ${draft.language === 'C++' ? 'selected' : ''}>C++</option></select></label>
      <textarea id="codeDraft" class="practice-editor" spellcheck="false" aria-label="Code solution draft" placeholder="Work through your solution here. Drafts are saved in this browser.">${escapeHtml(draft.code || '')}</textarea>
      <div class="workspace-actions"><button id="runCode" class="tool-button" type="button">Run JavaScript</button><span id="runnerHint" class="tool-hint">JavaScript runs locally in a short-lived worker. This is not an online judge.</span></div>
      <pre id="runOutput" class="run-output" aria-live="polite">Output appears here.</pre>
      <label class="workspace-label" for="questionNotes">Notes and approach</label>
      <textarea id="questionNotes" class="practice-notes" placeholder="Add an algorithm outline, complexity, edge cases, or a reminder for next time.">${escapeHtml(draft.notes || '')}</textarea>
      <div class="workspace-actions"><button id="saveDraft" class="tool-button tool-button--secondary" type="button">Save draft</button><button id="markSolved" class="tool-button" type="button">${savedState.solved ? 'Mark as not solved' : 'Mark solved'}</button></div>
      <label class="workspace-label" for="questionChecklistStatus">Checklist status <select id="questionChecklistStatus" aria-label="Question checklist status"><option value="todo" ${(savedState.prepStatus || (savedState.solved ? 'completed' : 'todo')) === 'todo' ? 'selected' : ''}>To do</option><option value="in-progress" ${savedState.prepStatus === 'in-progress' ? 'selected' : ''}>In progress</option><option value="completed" ${(savedState.prepStatus || (savedState.solved ? 'completed' : 'todo')) === 'completed' ? 'selected' : ''}>Completed</option><option value="skipped" ${savedState.prepStatus === 'skipped' ? 'selected' : ''}>Skipped</option><option value="revision-due" ${savedState.prepStatus === 'revision-due' ? 'selected' : ''}>Revision due</option></select></label>
      <p class="tool-hint">Checklist status is separate from solved tracking and is not a mastery score.</p>
      <div class="workspace-label" for="platformChoice"><span>Optional external practice</span><select id="platformChoice" class="platform-select" aria-label="Choose an optional practice platform"><option value="local" ${platform === 'local' ? 'selected' : ''}>Stay in ZEVANTA</option><option value="leetcode" ${platform === 'leetcode' ? 'selected' : ''}>LeetCode</option><option value="codeforces" ${platform === 'codeforces' ? 'selected' : ''}>Codeforces</option></select></div>
      <div class="workspace-actions"><a id="externalPractice" class="tool-button tool-button--secondary" href="#" target="_blank" rel="noreferrer" ${platform === 'local' ? 'hidden' : ''}>Open this question on selected site</a></div>
      <p class="platform-explainer">You choose whether to leave this page. Drafts and notes stay here. JavaScript and Python run locally; use an optional external judge for test cases or other languages.</p>
      <p id="questionStatus" class="question-status" aria-live="polite"></p>
    </div>`;

  document.querySelectorAll('.question-row').forEach((row) => row.setAttribute('aria-current', String(Number(row.dataset.questionId) === question.id)));
  document.getElementById('codeDraft').addEventListener('input', saveDraftQuietly);
  document.getElementById('questionNotes').addEventListener('input', saveDraftQuietly);
  document.getElementById('languageSelect').addEventListener('change', saveDraftQuietly);
  document.getElementById('saveDraft').addEventListener('click', () => { saveDraft(); setStatus('Draft saved in this browser.'); });
  document.getElementById('markSolved').addEventListener('click', toggleSolved);
  document.getElementById('questionChecklistStatus').addEventListener('change', saveQuestionChecklistStatus);
  document.getElementById('platformChoice').addEventListener('change', updatePlatformLink);
  document.getElementById('runCode').addEventListener('click', runCodeDraft);
  document.getElementById('languageSelect').addEventListener('change', updateRunnerAvailability);
  updateRunnerAvailability();
  updatePlatformLink();
}

function updateRunnerAvailability() {
  const language = document.getElementById('languageSelect')?.value;
  const runButton = document.getElementById('runCode');
  if (!runButton) return;
  const supported = ['JavaScript', 'Python'].includes(language);
  runButton.disabled = !supported;
  runButton.textContent = supported ? `Run ${language}` : `Local runner unavailable for ${language}`;
  const hint = document.getElementById('runnerHint');
  if (hint) {
    hint.textContent = language === 'Python'
      ? 'Python runs in this worker via Skulpt; an internet connection is needed the first time. Not an online judge.'
      : language === 'JavaScript'
        ? 'JavaScript runs locally in a short-lived worker. This is not an online judge.'
        : `${language} drafts save here, but local execution is not available for this language.`;
  }
}

async function loadPythonRuntimeSource() {
  if (!pythonRuntimeSourcePromise) {
    const sources = [
      'https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt.min.js',
      'https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt-stdlib.js'
    ];
    pythonRuntimeSourcePromise = Promise.all(sources.map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Python runtime request failed (${response.status}).`);
      return response.text();
    })).then((scripts) => scripts.join('\n')).catch((error) => {
      pythonRuntimeSourcePromise = null;
      throw error;
    });
  }
  return pythonRuntimeSourcePromise;
}

async function runCodeDraft() {
  const output = document.getElementById('runOutput');
  const source = document.getElementById('codeDraft')?.value || '';
  const language = document.getElementById('languageSelect')?.value || 'JavaScript';
  if (!output) return;
  if (!source.trim()) {
    output.textContent = 'Write a JavaScript solution first.';
    return;
  }
  if (!window.Worker || !window.Blob || !window.URL?.createObjectURL) {
    output.textContent = 'A browser worker is unavailable here. Save your draft or choose an optional external platform.';
    return;
  }

  const runId = `${Date.now()}-${Math.random()}`;
  let pythonRuntimeSource = '';
  if (language === 'Python') {
    output.dataset.state = 'running';
    output.textContent = 'Loading the Python runtime…';
    try {
      pythonRuntimeSource = await loadPythonRuntimeSource();
    } catch (error) {
      output.dataset.state = 'error';
      output.textContent = `${error.message} Check your connection and retry, or use an optional external judge.`;
      return;
    }
  }
  const sharedWorkerSetup = `
    const sendResult = self.postMessage.bind(self);
    const runId = ${JSON.stringify(runId)};
    const code = ${JSON.stringify(source)};
    const logs = [];
    const safeString = (value) => {
      try { const json = JSON.stringify(value); return json === undefined ? String(value) : json; }
      catch { return String(value); }
    };
  `;
  const workerSource = language === 'Python' ? `${pythonRuntimeSource}\n` + `
    ${sharedWorkerSetup}
    self.fetch = undefined;
    self.XMLHttpRequest = undefined;
    self.WebSocket = undefined;
    self.EventSource = undefined;
    self.importScripts = undefined;
    self.Worker = undefined;
    self.SharedWorker = undefined;
    self.BroadcastChannel = undefined;
    Sk.configure({
      output: (text) => logs.push(text),
      read: (file) => {
        const source = Sk.builtinFiles.files[file];
        if (source === undefined) throw new Error('Python standard-library module unavailable: ' + file);
        return source;
      }
    });
    Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true)).then(
      () => sendResult({ runId, output: logs.join('') || 'Program finished without print output.' }),
      (error) => sendResult({ runId, error: String(error && error.toString ? error.toString() : error) })
    );
  ` : `
    ${sharedWorkerSetup}
    self.fetch = undefined;
    self.XMLHttpRequest = undefined;
    self.WebSocket = undefined;
    self.EventSource = undefined;
    self.importScripts = undefined;
    self.Worker = undefined;
    self.SharedWorker = undefined;
    self.BroadcastChannel = undefined;
    const safeConsole = { log: (...values) => logs.push(values.map(safeString).join(' ')), info: (...values) => logs.push(values.map(safeString).join(' ')), error: (...values) => logs.push(values.map(safeString).join(' ')) };
    try {
      new Function('console', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', code)(safeConsole, undefined, undefined, undefined, undefined, undefined);
      sendResult({ runId, output: logs.join('\\n') || 'Program finished without console output.' });
    } catch (error) {
      sendResult({ runId, error: String(error && error.message || error) });
    }
  `;
  const objectUrl = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
  const worker = new Worker(objectUrl);
  output.dataset.state = 'running';
  output.textContent = 'Running…';
  const timeout = window.setTimeout(() => {
    worker.terminate();
    URL.revokeObjectURL(objectUrl);
    output.dataset.state = 'error';
    output.textContent = 'Stopped after 2 seconds. Check for an infinite loop or unusually slow work.';
  }, language === 'Python' ? 12000 : 2000);
  worker.addEventListener('message', (event) => {
    if (event.data?.runId !== runId) return;
    window.clearTimeout(timeout);
    worker.terminate();
    URL.revokeObjectURL(objectUrl);
    output.dataset.state = event.data.error ? 'error' : 'success';
    output.textContent = event.data.error ? `Error: ${event.data.error}` : event.data.output;
  }, { once: true });
  worker.addEventListener('error', (event) => {
    window.clearTimeout(timeout);
    worker.terminate();
    URL.revokeObjectURL(objectUrl);
    output.dataset.state = 'error';
    output.textContent = event.message || 'The browser could not load the runner. Check the Python runtime CDN connection and retry.';
  }, { once: true });
}

function saveDraftQuietly() {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(saveDraft, 250);
}

function saveDraft() {
  if (!selectedQuestion) return;
  const drafts = readStorage(draftStorageKey, {});
  drafts[selectedQuestion.id] = {
    code: document.getElementById('codeDraft')?.value || '',
    notes: document.getElementById('questionNotes')?.value || '',
    language: document.getElementById('languageSelect')?.value || 'JavaScript',
    updatedAt: Date.now()
  };
  localStorage.setItem(draftStorageKey, JSON.stringify(drafts));
}

function setStatus(message) {
  const status = document.getElementById('questionStatus');
  if (status) status.textContent = message;
}

function toggleSolved() {
  const state = questionState();
  const current = state[selectedQuestion.id] || {};
  state[selectedQuestion.id] = { ...current, solved: !current.solved, solvedAt: current.solved ? null : new Date().toISOString() };
  localStorage.setItem(stateStorageKey, JSON.stringify(state));
  syncProgressTracker(state);
  saveDraft();
  renderQuestions();
  openQuestion(selectedQuestion.id);
  setStatus(state[selectedQuestion.id].solved ? 'Marked solved. You can change this status any time.' : 'Marked as not solved.');
}

function saveQuestionChecklistStatus(event) {
  if (!selectedQuestion) return;
  const state = questionState();
  const current = state[selectedQuestion.id] || {};
  state[selectedQuestion.id] = { ...current, prepStatus: event.currentTarget.value, prepStatusUpdatedAt: new Date().toISOString() };
  localStorage.setItem(stateStorageKey, JSON.stringify(state));
  renderQuestions();
  openQuestion(selectedQuestion.id);
  setStatus('Checklist status saved in this browser. It does not change solved status or mastery.');
}

function syncProgressTracker(state) {
  const solvedQuestions = questions.filter((question) => state[question.id]?.solved);
  const previous = readStorage('dsaProgress', {});
  const topicIds = { Arrays: 'arrays', Strings: 'strings', 'Linked List': 'linkedlist', 'Stack/Queue': 'stack', Trees: 'trees', Graphs: 'graphs', DP: 'dp', 'Binary Search': 'bs' };
  const topicCounts = Object.fromEntries(Object.values(topicIds).map((id) => [id, 0]));
  solvedQuestions.forEach((question) => {
    const topicId = topicIds[question.topic];
    if (topicId) topicCounts[topicId] += 1;
  });
  const practiceDates = new Set(readStorage('dsaPracticeDates', []));
  practiceDates.add(new Date().toISOString().slice(0, 10));
  localStorage.setItem('dsaPracticeDates', JSON.stringify([...practiceDates]));
  const streak = getCurrentStreak(practiceDates);
  localStorage.setItem('dsaProgress', JSON.stringify({
    easy: solvedQuestions.filter((question) => question.difficulty === 'Easy').length,
    medium: solvedQuestions.filter((question) => question.difficulty === 'Medium').length,
    hard: solvedQuestions.filter((question) => question.difficulty === 'Hard').length,
    streak: Math.max(1, streak || Number(previous.streak) || 1),
    topics: topicCounts
  }));
}

function getCurrentStreak(practiceDates) {
  const date = new Date();
  if (!practiceDates.has(date.toISOString().slice(0, 10))) date.setUTCDate(date.getUTCDate() - 1);
  let streak = 0;
  while (practiceDates.has(date.toISOString().slice(0, 10))) {
    streak += 1;
    date.setUTCDate(date.getUTCDate() - 1);
  }
  return streak;
}

function updatePlatformLink() {
  const select = document.getElementById('platformChoice');
  if (!select || !selectedQuestion) return;
  const platform = select.value;
  localStorage.setItem(preferenceKey, platform);
  const link = document.getElementById('externalPractice');
  if (!link) return;
  if (platform === 'local') {
    link.hidden = true;
    return;
  }
  const query = encodeURIComponent(selectedQuestion.title);
  link.href = platform === 'leetcode'
    ? `https://leetcode.com/problemset/?search=${query}`
    : `https://codeforces.com/problemset?search=${query}`;
  link.textContent = `Search for this problem on ${platform === 'leetcode' ? 'LeetCode' : 'Codeforces'}`;
  link.hidden = false;
}

async function initializeLibrary() {
  try {
    const lists = await Promise.all(catalogPaths.map(async (path) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`Could not load question list: ${path}`);
      return response.json();
    }));
    questions = lists.flat().sort((left, right) => left.id - right.id);
    if (questions.length !== 200 || new Set(questions.map((question) => question.title.toLowerCase())).size !== questions.length) {
      throw new Error('The practice catalog must contain 200 uniquely titled questions.');
    }
    populateFilters();
    renderDailyQuestions();
    renderQuestions();
    [elements.search, elements.topic, elements.difficulty, elements.company, elements.status].forEach((control) => control.addEventListener(control === elements.search ? 'input' : 'change', renderQuestions));
  } catch (error) {
    elements.list.innerHTML = `<p class="tool-empty tool-panel">${escapeHtml(error.message)} Try opening this page from the local web server.</p>`;
    document.getElementById('dailyQuestions').textContent = 'Questions could not be loaded. Open the app through localhost to load its question data.';
  }
}

initializeLibrary();
