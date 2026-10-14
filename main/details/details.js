const detailsForm = document.getElementById('detailsForm');
const savedUser = JSON.parse(localStorage.getItem('prepAIUser') || '{}');

const fields = {
  name: savedUser.name || savedUser.fullName || '',
  college: savedUser.college || '',
  branch: savedUser.branch || '',
  semester: savedUser.semester || 3,
  graduationYear: savedUser.graduationYear || 2026,
  targetCompany: savedUser.targetCompany || 'General',
  goal: savedUser.goal || 'Placement',
  studyHours: savedUser.studyHours || 3,
  cgpa: savedUser.cgpa || 0,
  projects: savedUser.projects || 0,
  internships: savedUser.internships || 0,
  coding: savedUser.coding || 0,
  aptitude: savedUser.aptitude || 0,
  communication: savedUser.communication || 0,
  mock: savedUser.mock || 0
};

Object.entries(fields).forEach(([id, value]) => {
  const input = document.getElementById(id);
  if (input) input.value = value;
});

document.getElementById('skillsInput').value = Array.isArray(savedUser.skills) ? savedUser.skills.join(', ') : '';

detailsForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const user = {
    ...savedUser,
    name: document.getElementById('name').value.trim(),
    college: document.getElementById('college').value.trim(),
    branch: document.getElementById('branch').value.trim(),
    semester: document.getElementById('semester').value,
    graduationYear: document.getElementById('graduationYear').value,
    targetCompany: document.getElementById('targetCompany').value.trim(),
    goal: document.getElementById('goal').value,
    studyHours: Number(document.getElementById('studyHours').value),
    cgpa: Number(document.getElementById('cgpa').value),
    projects: Number(document.getElementById('projects').value),
    internships: Number(document.getElementById('internships').value),
    coding: Number(document.getElementById('coding').value),
    aptitude: Number(document.getElementById('aptitude').value),
    communication: Number(document.getElementById('communication').value),
    mock: Number(document.getElementById('mock').value),
    skills: document.getElementById('skillsInput').value
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean)
  };

  localStorage.setItem('prepAIUser', JSON.stringify(user));
  window.location.href = '../common/index.html';
});
