# 🚀 ZEVANTA — Your Personal Placement Coach

**Prepare smarter. Identify weaknesses. Build skills. Get placement-ready.**

ZEVANTA is a web-based placement preparation platform designed to help engineering students from all branches and academic years prepare for internships and placements through structured learning, progress tracking, project recommendations and personalized study planning.

The goal is simple: instead of giving every student the same preparation roadmap, ZEVANTA aims to help each student understand what to learn next based on their academic background, skills, goals and learning progress.

---

## ✨ Features

### 📊 Personalized Dashboard
- Suggested next learning task.
- Explanation of why a task is recommended.
- Learning checklist summaries.
- Available student profile and progress information.

### 📅 Today's Plan
- Create a study plan based on academic year and engineering branch.
- Set target roles and placement timelines.
- Configure daily study duration and preferred study days.
- Receive recommendations based on self-reported skills.
- Track tasks using multiple progress states.

### ✅ Interactive Learning Checklists
- Mark tasks as To Do, In Progress, Completed, Skipped or Revision Due.
- Track completed and remaining tasks.
- Save progress locally across sessions.
- Revisit previously completed topics.
- Track DSA preparation separately from the existing solved-question count.

### 💡 Year-wise & Branch-wise Project Suggestions
Explore project ideas according to academic stage and engineering branch.

Supported branches include:
- Computer Science / Information Technology
- Electronics and Communication Engineering
- Electrical and Electronics Engineering
- Mechanical Engineering
- Civil Engineering
- Chemical Engineering
- Other Engineering Branches

Project information includes:
- Difficulty level.
- Required technologies.
- Prerequisites.
- Skills to be learned.
- Estimated completion time.
- Step-by-step milestones.
- Expected deliverables.
- GitHub portfolio guidance.
- Possible extensions.

### 💻 DSA Preparation
- Access a collection of 200 coding questions.
- Track preparation status independently.
- Organize coding practice and progress.

### 📚 Learning Resources
- Access existing technical learning guides.
- Use topic-based learning checklists.
- Track learning progress.

### 📈 Placement Readiness
- View a preparation-focused readiness indicator.
- Track preparation progress without presenting it as a hiring probability or salary prediction.

---

## 🎯 Who Is ZEVANTA For?

ZEVANTA is designed for engineering students across all academic years.

| Academic Year | Preparation Journey |
|---|---|
| First Year | Foundation Builder |
| Second Year | Skill Developer |
| Third Year | Placement Accelerator |
| Final Year | Placement Ready |

The platform aims to adapt recommendations based on actual student progress rather than relying only on academic year.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Structure |
| CSS3 | Styling and responsive layouts |
| JavaScript | Application logic and interactivity |
| JSON | Question and project catalog data |
| LocalStorage | Local student preferences and progress |

**Current architecture:** Frontend-based application using HTML, CSS and vanilla JavaScript.

---

## 📂 Project Structure

```text
PrepAI-Placement-Platform/
│
└── main/
    ├── index.html
    ├── common/
    │   ├── index.html
    │   ├── main.js
    │   └── design-tokens.css
    │
    ├── app/
    │   ├── index.html
    │   ├── profile.html
    │   ├── readiness.html
    │   ├── roadmap.html
    │   ├── dsa-arena.html
    │   ├── progress.html
    │   ├── resume-analyzer.html
    │   ├── interview-studio.html
    │   ├── planner.html
    │   ├── projects.html
    │   ├── planner-engine.js
    │   ├── projects.json
    │   └── tests/
    │
    ├── roadmap/
    ├── dsaTracker/
    ├── knowledge/
    ├── placement/
    ├── interview/
    ├── resume/
    ├── details/
    └── tools/
```

---

## 🚀 Run Locally

1. Clone the repository:

```bash
git clone https://github.com/Avamshika/PrepAI-Placement-Platform.git
```

2. Open the project directory:

```bash
cd PrepAI-Placement-Platform/main
```

3. Start a local development server:

```bash
python3 -m http.server 8000
```

4. Open in your browser:

```text
http://localhost:8000/
```

---

## 🧠 Personalization: Current Status

ZEVANTA currently supports initial profile-based recommendations using:
- Academic year.
- Engineering branch.
- Target role.
- Self-reported skills.
- Project experience.
- Available study time.

The full evidence-based personalization engine is under development.

Planned capabilities include:
- Diagnostic assessments.
- Topic-wise skill-gap analysis.
- Performance-based recommendations.
- Evidence-based mastery tracking.
- Adaptive learning roadmaps.
- Personalized daily preparation tasks.

---

## 🗺️ Development Roadmap

- [x] Initial placement preparation platform.
- [x] Public website and student application structure.
- [x] Shared dashboard and navigation.
- [x] Today's Plan and basic recommendation engine.
- [x] Interactive learning checklists.
- [x] Local progress persistence.
- [x] Year-wise and branch-wise project discovery.
- [x] Initial project catalog.
- [ ] Browser and mobile testing.
- [ ] Diagnostic assessment system.
- [ ] Evidence-based personalization engine.
- [ ] Topic mastery and skill-gap analysis.
- [ ] Adaptive roadmap generation.
- [ ] Firebase Authentication.
- [ ] Cloud Firestore integration and security rules.
- [ ] Production deployment and SEO improvements.

---

## 🔐 Current Limitations

- Student data and progress are currently stored locally in the browser.
- Firebase authentication and cloud database integration are not yet configured.
- Profile-based recommendations are not equivalent to measured skill assessment.
- Diagnostic scoring and adaptive mastery tracking are not yet implemented.
- The project catalog is an initial collection and will be expanded after content review.

---

## 🌟 Vision

ZEVANTA aims to become more than a placement preparation website.

It aims to become a personal learning companion that understands where a student stands, identifies what needs improvement and guides them toward their career goals through a structured, adaptable learning journey.

**Different students. Different strengths. Different roadmaps. One platform — ZEVANTA.**

---

## 👩‍💻 Author

**Vamshika Aelpula**

B.Tech Computer Science and Engineering Student

GitHub: [@Avamshika](https://github.com/Avamshika)

---

⭐ If you find this project interesting, consider starring the repository!
