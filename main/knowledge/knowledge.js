const articles = [
  { id: 'arrays', topic: 'DSA', title: 'Arrays and two-pointer patterns', level: 'Foundations', read: '5 min', text: 'Use two pointers when the problem has an ordered sequence, a pair condition, or a need to shrink a search window. State the invariant before moving either pointer. For sorted two-sum, compare the current sum with the target; for in-place filtering, keep a write pointer for the next retained value. Check empty input, one element, duplicates, and boundary indices. Typical time is O(n), with O(1) extra space when modifying the input is allowed.' },
  { id: 'hashmaps', topic: 'DSA', title: 'Hash maps: trade time for space', level: 'Foundations', read: '4 min', text: 'A hash map stores key-value pairs for average O(1) insertion and lookup. Reach for it when you need counts, membership, or a link from a value to its previous position. A common pattern scans once, checks whether a complement or prior state exists, then records the current value. Mention average-case assumptions and account for the O(n) extra storage.' },
  { id: 'trees', topic: 'DSA', title: 'Tree traversal at a glance', level: 'Practice', read: '6 min', text: 'Depth-first search explores a branch before returning; preorder visits node-left-right, inorder left-node-right, and postorder left-right-node. Breadth-first search uses a queue to visit level by level. For recursive solutions, define what each call returns and the base case. Check a null root, a single node, and a skewed tree. Traversal takes O(n) time; auxiliary space is O(h) for DFS or up to O(n) for BFS.' },
  { id: 'complexity', topic: 'DSA', title: 'Explain complexity with confidence', level: 'Interview prep', read: '3 min', text: 'Describe the input size, count how many times the main work runs, and simplify the growth rate. Separate time from extra space. A nested loop is not automatically O(n²): inspect whether its total iterations are bounded by n or n². For recursion, consider the number of calls and memory on the call stack. State assumptions and compare trade-offs instead of naming a Big O in isolation.' },
  { id: 'sql', topic: 'Core CS', title: 'SQL joins and grouping', level: 'Foundations', read: '5 min', text: 'INNER JOIN keeps rows with matching keys on both sides; LEFT JOIN keeps all left-side rows and fills unmatched right-side columns with NULL. GROUP BY forms groups for aggregates such as COUNT and AVG. WHERE filters rows before grouping, while HAVING filters groups after aggregation. Watch for duplicate rows from one-to-many joins and use COUNT(DISTINCT ...) only when the question calls for unique entities.' },
  { id: 'index', topic: 'Core CS', title: 'Database indexes and their trade-offs', level: 'Practice', read: '4 min', text: 'An index is an auxiliary structure that helps the database locate rows without scanning every record. It can speed up selective filters, joins, and ordering, but uses storage and adds work to inserts, updates, and deletes. The best index depends on the query shape and column selectivity. Read the query plan and measure before adding indexes; an index is not automatically useful for every column.' },
  { id: 'star', topic: 'Interviews', title: 'Shape a behavioral story with STAR', level: 'Interview prep', read: '4 min', text: 'Situation gives brief context; Task names the responsibility or goal; Action focuses on what you personally did; Result closes with an outcome and learning. Keep context short and spend most of the answer on actions. Use a real example, quantify the result when you can, and be clear about your contribution even when the work was collaborative. Prepare a few flexible stories rather than memorizing a script.' },
  { id: 'project', topic: 'Interviews', title: 'Tell a clear project story', level: 'Interview prep', read: '5 min', text: 'Frame the user problem, your role, the architecture choice, one difficult trade-off, and the result. Expect follow-ups about alternatives, failures, testing, scale, and what you would change. Be precise about what you implemented versus what a team member or library provided. A small project you can explain deeply is stronger evidence than an inflated claim.' },
  { id: 'resume', topic: 'Career', title: 'Write evidence-led resume bullets', level: 'Career basics', read: '4 min', text: 'A useful bullet connects an action to its scope and outcome: what you changed, which tools you used, and what improved. Add a number only when you can explain how it was measured. Use consistent dates and headings, put relevant skills in plain text, and avoid tables or decorative columns if machine readability matters. Tailor emphasis to the role without claiming experience you do not have.' },
  { id: 'http', topic: 'Core CS', title: 'What happens in an HTTPS request?', level: 'Foundations', read: '6 min', text: 'A client resolves a hostname, establishes a transport connection, negotiates TLS and verifies the certificate, then sends an HTTP request. The server or an intermediary processes it and returns a status, headers, and body. Persistent connections can reuse a connection; caches may satisfy a request earlier. In an interview, clarify whether you are discussing HTTP/1.1, HTTP/2, or HTTP/3 when protocol details matter.' }
];

const articleList = document.getElementById('articleList');
const searchInput = document.getElementById('kbSearch');
const savedKey = 'prepAISavedGuides';
const guideChecklistKey = 'prepAIGuideChecklistV1';
let activeTopic = 'All topics';
let savedOnly = false;

function getSaved() {
  try { return JSON.parse(localStorage.getItem(savedKey) || '[]'); } catch { return []; }
}

function getGuideChecklist() {
  try { const value = JSON.parse(localStorage.getItem(guideChecklistKey) || '{}'); return value && typeof value === 'object' ? value : {}; } catch { return {}; }
}

function renderFilters() {
  const container = document.getElementById('topicFilters');
  const topics = ['All topics', ...new Set(articles.map((article) => article.topic))];
  container.replaceChildren();
  topics.forEach((topic) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = topic;
    button.setAttribute('aria-pressed', String(activeTopic === topic));
    button.addEventListener('click', () => { activeTopic = topic; renderFilters(); renderArticles(); });
    container.append(button);
  });
}

function renderArticles() {
  const query = searchInput.value.trim().toLowerCase();
  const saved = getSaved();
  const checklist = getGuideChecklist();
  const matches = articles.filter((article) => {
    const matchesTopic = activeTopic === 'All topics' || article.topic === activeTopic;
    const matchesSearch = `${article.title} ${article.text} ${article.topic}`.toLowerCase().includes(query);
    return matchesTopic && matchesSearch && (!savedOnly || saved.includes(article.id));
  });
  articleList.replaceChildren();
  const completedCount = articles.filter((article) => checklist[article.id] === 'completed').length;
  const progress = document.getElementById('guideProgress');
  if (progress) progress.textContent = `${completedCount} of ${articles.length} study guides marked complete. Completion tracks your activity, not mastery.`;
  if (!matches.length) {
    const empty = document.createElement('p'); empty.className = 'tool-empty'; empty.textContent = 'No guides match this search yet.'; articleList.append(empty); return;
  }
  matches.forEach((article) => {
    const item = document.createElement('article'); item.className = 'kb-article';
    const meta = document.createElement('div'); meta.className = 'kb-article__meta';
    const topic = document.createElement('span'); topic.textContent = `${article.topic} · ${article.level} · ${article.read}`;
    const save = document.createElement('button'); save.className = 'kb-save'; save.type = 'button'; save.textContent = saved.includes(article.id) ? 'Saved' : 'Save'; save.setAttribute('aria-pressed', String(saved.includes(article.id)));
    save.addEventListener('click', () => { const next = getSaved(); const index = next.indexOf(article.id); if (index >= 0) next.splice(index, 1); else next.push(article.id); localStorage.setItem(savedKey, JSON.stringify(next)); renderArticles(); });
    const statusLabel = document.createElement('label'); statusLabel.className = 'kb-check-status';
    const complete = document.createElement('input'); complete.type = 'checkbox'; complete.checked = checklist[article.id] === 'completed'; complete.setAttribute('aria-label', `Mark ${article.title} complete`);
    complete.addEventListener('change', () => { const next = getGuideChecklist(); next[article.id] = complete.checked ? 'completed' : 'todo'; localStorage.setItem(guideChecklistKey, JSON.stringify(next)); renderArticles(); });
    statusLabel.append(complete, document.createTextNode('Complete'));
    const state = document.createElement('select'); state.setAttribute('aria-label', `Status for ${article.title}`);
    [['todo','To do'],['in-progress','In progress'],['completed','Completed'],['skipped','Skipped'],['revision-due','Revision due']].forEach(([value,label]) => { const option=document.createElement('option'); option.value=value; option.textContent=label; state.append(option); });
    state.value = checklist[article.id] || 'todo';
    state.addEventListener('change', () => { const next=getGuideChecklist(); next[article.id]=state.value; localStorage.setItem(guideChecklistKey, JSON.stringify(next)); renderArticles(); });
    meta.append(topic, save, statusLabel, state);
    const title = document.createElement('h3'); title.textContent = article.title;
    const text = document.createElement('p'); text.textContent = article.text;
    item.append(meta, title, text); articleList.append(item);
  });
}

searchInput.addEventListener('input', renderArticles);
document.getElementById('showSaved').addEventListener('click', (event) => { savedOnly = !savedOnly; event.currentTarget.setAttribute('aria-pressed', String(savedOnly)); event.currentTarget.textContent = savedOnly ? 'Show all guides' : 'Saved guides'; renderArticles(); });

const quizQuestions = [
  { question: 'What should a behavioral interview answer spend the most time explaining?', options: ['A long background story', 'Your specific actions and their result', 'A list of every tool used'], answer: 1, why: 'STAR keeps context brief and emphasizes the actions you personally took and the result.' },
  { question: 'What is a common cost of adding a database index?', options: ['It prevents all table scans', 'It adds storage and write overhead', 'It guarantees faster queries'], answer: 1, why: 'Indexes consume storage and must be maintained as rows change.' },
  { question: 'What should you do with a missing keyword from a resume comparison?', options: ['Add it even if you have not used it', 'Use it only when you can support it with real experience', 'Copy the full job description'], answer: 1, why: 'A resume should accurately describe your real skills and experience.' }
];
let quizIndex = 0;
function showQuiz() {
  const panel = document.getElementById('quizPanel');
  panel.hidden = false;
  panel.replaceChildren();
  if (quizIndex >= quizQuestions.length) {
    const done = document.createElement('p'); done.textContent = 'Quiz complete. Revisit a guide to reinforce anything that felt uncertain.'; panel.append(done); quizIndex = 0; return;
  }
  const item = quizQuestions[quizIndex];
  const progress = document.createElement('p'); progress.className = 'tool-eyebrow'; progress.textContent = `Quick quiz · ${quizIndex + 1} of ${quizQuestions.length}`;
  const question = document.createElement('h3'); question.textContent = item.question;
  panel.append(progress, question);
  item.options.forEach((option, index) => {
    const button = document.createElement('button'); button.className = 'quiz-option'; button.type = 'button'; button.textContent = option;
    button.addEventListener('click', () => { const result = document.createElement('p'); result.className = 'tool-status'; result.textContent = `${index === item.answer ? 'Correct. ' : 'Not quite. '}${item.why}`; panel.append(result); quizIndex += 1; const next = document.createElement('button'); next.className = 'tool-button tool-button--secondary'; next.type = 'button'; next.textContent = quizIndex < quizQuestions.length ? 'Next question' : 'Finish quiz'; next.addEventListener('click', showQuiz); panel.append(next); panel.querySelectorAll('.quiz-option').forEach((choice) => { choice.disabled = true; }); });
    panel.append(button);
  });
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
document.getElementById('startQuiz').addEventListener('click', () => { quizIndex = 0; showQuiz(); });
renderFilters();
renderArticles();
