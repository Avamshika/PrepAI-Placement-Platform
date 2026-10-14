const prompts = {
  behavioral: [
    'Tell me about a time you had to learn something quickly to finish a project.',
    'Describe a disagreement in a team and how you worked through it.',
    'What project are you most proud of, and what was your specific contribution?',
    'Tell me about a setback. What did you change afterward?',
    'Why are you interested in this role, and what would you bring to the team?'
  ],
  technical: [
    'How would you choose between an array and a hash map for a lookup task?',
    'Explain how you would detect a cycle in a linked list. What is the complexity?',
    'What happens when a browser makes an HTTPS request to a web server?',
    'How would you investigate an API endpoint that became noticeably slower?',
    'Explain a database index and one trade-off it introduces.'
  ],
  mixed: [
    'Walk me through a project you built and one technical decision you made.',
    'How would you find the first repeated value in a list efficiently?',
    'Tell me about a time feedback changed how you approached your work.',
    'How would you debug an application that works locally but fails in production?',
    'What skill are you currently improving, and how are you measuring progress?'
  ]
};

let activeQuestions = [];
let questionIndex = 0;
let answerHistory = [];
const chatLog = document.getElementById('chatLog');

function addMessage(text, kind) {
  const message = document.createElement('div');
  message.className = `chat-message chat-message--${kind}`;
  message.textContent = text;
  chatLog.append(message);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function updateCounts() {
  document.getElementById('questionCount').textContent = `${Math.min(questionIndex + 1, activeQuestions.length)} / ${activeQuestions.length}`;
  document.getElementById('answerCount').textContent = String(answerHistory.length);
}

function askQuestion() {
  if (questionIndex >= activeQuestions.length) {
    document.getElementById('interviewStatus').textContent = 'All prompts answered. Finish the round to review your notes.';
    return;
  }
  const role = document.getElementById('roleName').value.trim();
  const question = activeQuestions[questionIndex];
  addMessage(`${role ? `${role} practice: ` : ''}${question}`, 'interviewer');
  updateCounts();
  document.getElementById('answerText').focus();
}

function assessAnswer(answer, type) {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const checks = [];
  if (words.length >= 45) checks.push('Good depth: you gave enough detail to evaluate.');
  else checks.push('Add a little more context and explain your reasoning.');
  if (/\b(I|my|we|our)\b/i.test(answer)) checks.push('You described your role; make your personal contribution explicit.');
  if (type === 'behavioral') {
    if (/\b(situation|context|when|during)\b/i.test(answer) && /\b(task|goal|needed to)\b/i.test(answer)) checks.push('You set up the situation and goal.');
    else checks.push('Try a clear Situation and Task before explaining your actions.');
    if (/\b(I|we) (built|made|changed|tested|designed|implemented|learned|decided|resolved|improved)\b/i.test(answer)) checks.push('You included an action. Add a concrete result and what you learned.');
    else checks.push('Be specific about the action you took and the result it produced.');
  } else {
    if (/\b(complexity|big o|o\([a-z0-9]+\)|time|space)\b/i.test(answer)) checks.push('You considered efficiency. State time and space complexity precisely.');
    else checks.push('Explain the approach first, then state time and space complexity.');
    if (/\b(test|edge case|empty|null|duplicate|trade-off)\b/i.test(answer)) checks.push('You considered validation or edge cases.');
    else checks.push('Mention an edge case and how you would test your solution.');
  }
  return { words: words.length, checks };
}

function renderFeedback() {
  const panel = document.getElementById('feedbackPanel');
  panel.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = 'Your answer review';
  panel.append(heading);
  const list = document.createElement('ul');
  list.className = 'tool-list';
  answerHistory.forEach((entry, index) => {
    const section = document.createElement('li');
    section.textContent = `Answer ${index + 1} (${entry.words} words): ${entry.checks.join(' ')}`;
    list.append(section);
  });
  panel.append(list);
}

function startRound() {
  activeQuestions = [...prompts[document.getElementById('interviewType').value]];
  questionIndex = 0;
  answerHistory = [];
  chatLog.replaceChildren();
  document.getElementById('feedbackPanel').innerHTML = '<p class="tool-hint">After each answer, you’ll see a clarity checklist and one next step.</p>';
  document.getElementById('setup').hidden = true;
  document.getElementById('interviewRoom').hidden = false;
  document.getElementById('roundTitle').textContent = `${document.getElementById('interviewType').selectedOptions[0].text} practice`;
  document.getElementById('interviewStatus').textContent = 'Practice mode: feedback uses a transparent local checklist, not an AI model.';
  askQuestion();
}

document.getElementById('startInterview').addEventListener('click', startRound);
document.getElementById('restartInterview').addEventListener('click', startRound);
document.getElementById('answerForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const answer = document.getElementById('answerText').value.trim();
  if (answer.length < 10) {
    document.getElementById('interviewStatus').textContent = 'Write a little more before sending your answer.';
    return;
  }
  addMessage(answer, 'candidate');
  answerHistory.push(assessAnswer(answer, document.getElementById('interviewType').value));
  document.getElementById('answerText').value = '';
  questionIndex += 1;
  renderFeedback();
  updateCounts();
  const response = answerHistory.at(-1).words < 45
    ? 'Thanks. Add a little context and a specific outcome to make that answer easier to evaluate.'
    : document.getElementById('interviewType').value === 'behavioral'
      ? 'Thanks. Keep connecting your actions to a clear result in the next example.'
      : 'Thanks. Keep your approach clear, and call out complexity and an edge case as you go.';
  addMessage(response, 'interviewer');
  if (questionIndex < activeQuestions.length) askQuestion();
  else document.getElementById('interviewStatus').textContent = 'That was the final prompt. Finish and review your round.';
});
document.getElementById('answerText').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    document.getElementById('answerForm').requestSubmit();
  }
});
document.getElementById('finishInterview').addEventListener('click', () => {
  if (!answerHistory.length) {
    document.getElementById('interviewStatus').textContent = 'Answer at least one prompt to get a review.';
    return;
  }
  renderFeedback();
  document.getElementById('interviewStatus').textContent = `Review complete: ${answerHistory.length} answer${answerHistory.length === 1 ? '' : 's'} assessed. Take one improvement into your next round.`;
});