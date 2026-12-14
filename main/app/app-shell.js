const appNavigation = document.getElementById('appNavigation');

if (appNavigation) {
  const nav = document.createElement('header');
  nav.className = 'app-topbar';
  nav.innerHTML = `
    <a class="app-brand" href="index.html">Prep<span>AI</span></a>
    <nav aria-label="Student application">
      <a href="index.html">Dashboard</a>
      <a href="profile.html">Profile</a>
      <a href="readiness.html">Readiness</a>
      <a href="roadmap.html">Roadmap</a>
      <a href="planner.html">Today's plan</a>
      <a href="projects.html">Projects</a>
      <a href="dsa-arena.html">DSA Arena</a>
      <a href="progress.html">Progress</a>
      <a href="resume-analyzer.html">Resume</a>
      <a href="interview-studio.html">Interview</a>
      <a class="public-site-link" href="../common/index.html">Public site</a>
    </nav>`;
  appNavigation.replaceChildren(nav);

  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  nav.querySelectorAll('nav a').forEach((link) => {
    if (link.getAttribute('href') === currentPage) link.setAttribute('aria-current', 'page');
  });
}
