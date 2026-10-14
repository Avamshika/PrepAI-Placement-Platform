document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('placementForm');
  const resultCard = document.getElementById('resultCard');
  const chanceText = document.getElementById('chanceText');
  const salaryText = document.getElementById('salaryText');
  const suggestionsList = document.getElementById('suggestionsList');

  if (!form) return;

  try {
    const profile = JSON.parse(localStorage.getItem('prepAIUser') || 'null');
    const profileFields = {
      cgpa: profile?.cgpa,
      branch: profile?.branch,
      internships: profile?.internships,
      projects: profile?.projects,
      coding: profile?.coding,
      aptitude: profile?.aptitude,
      communication: profile?.communication,
      mock: profile?.mock,
      studyHours: profile?.studyHours
    };
    Object.entries(profileFields).forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input && value !== undefined && value !== null && value !== '') input.value = value;
    });
  } catch {}

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const value = (id) => parseFloat(document.getElementById(id)?.value) || 0;
    const cgpa = value('cgpa');
    const internships = value('internships');
    const projects = value('projects');
    const certifications = value('certifications');
    const coding = value('coding');
    const aptitude = value('aptitude');
    const communication = value('communication');
    const logical = value('logical');
    const mock = value('mock');
    const backlogs = value('backlogs');
    const studyHours = value('studyHours');

    const score = cgpa * 5 + coding * 0.25 + aptitude * 0.15 + projects * 3 + internships * 4 + certifications * 1.5 + communication * 0.2 + logical * 0.18 + mock * 0.22 + studyHours * 2 - backlogs * 8;
    const chance = Math.min(96, Math.max(20, Math.round(score / 10)));
    const salary = (8 + cgpa * 0.5 + internships * 0.7 + projects * 0.5 + coding * 0.02).toFixed(1);
    const suggestions = [];

    if (coding < 70) suggestions.push('Practice DSA daily');
    if (communication < 70) suggestions.push('Improve communication skills');
    if (projects < 3) suggestions.push('Build more real-world projects');
    if (internships === 0) suggestions.push('Apply for internships');
    if (backlogs > 0) suggestions.push('Clear all backlogs');
    if (studyHours < 3) suggestions.push('Increase study hours');
    if (suggestions.length === 0) suggestions.push('Excellent profile! Keep practicing consistently.');

    chanceText.textContent = `Profile readiness estimate: ${chance}%`;
    salaryText.textContent = `Illustrative salary estimate: INR ${salary} LPA. Actual outcomes vary widely.`;
    suggestionsList.innerHTML = suggestions.map((item) => `<li>${item}</li>`).join('');
    resultCard.style.display = 'block';

    localStorage.setItem('placementPrediction', JSON.stringify({ chance, salary, cgpa, internships, projects, coding, communication, aptitude, logical }));

    const chartCanvas = document.getElementById('radarChart');
    if (chartCanvas && window.Chart) {
      window.placementChart?.destroy();
      window.placementChart = new Chart(chartCanvas, {
        type: 'radar',
        data: {
          labels: ['Coding', 'Projects', 'Communication', 'Aptitude', 'Logical reasoning', 'Mock interview'],
          datasets: [{
            label: 'Profile strength',
            data: [coding, Math.min(projects * 20, 100), communication, aptitude, logical, mock],
            backgroundColor: 'rgba(59, 130, 246, 0.22)',
            borderColor: '#60a5fa',
            borderWidth: 2,
            pointBackgroundColor: '#bfdbfe'
          }]
        },
        options: {
          maintainAspectRatio: false,
          scales: { r: { min: 0, max: 100, ticks: { display: false } } },
          plugins: { legend: { display: false } }
        }
      });
    }
  });
});
