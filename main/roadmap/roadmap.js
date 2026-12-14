const roadmapStorageKey = "prepAIroadmapProgress";
const userStorageKey = "prepAIUser";
let roadmapWeeks = [];
let roadmapTemplates = [];
let userProfile = null;
let progressState = [];

function initializeRoadmapPage() {
    loadUserProfile();
    loadProgressState();
    bindEvents();
    loadRoadmapData();
    loadDailyPractice();
}

function bindEvents() {
    const refreshButton = document.getElementById("refreshRoadmap");
    refreshButton?.addEventListener("click", () => {
        loadRoadmapData();
    });
}

function loadUserProfile() {
    const storedUser = localStorage.getItem(userStorageKey);

    if (!storedUser) {
        userProfile = createDefaultUserProfile();
        updateHeaderContent();
        return;
    }

    try {
        const parsedUser = JSON.parse(storedUser);
        userProfile = normalizeUserProfile(parsedUser);
    } catch (error) {
        console.error("Unable to parse saved profile", error);
        userProfile = createDefaultUserProfile();
    }

    updateHeaderContent();
}

function createDefaultUserProfile() {
    return {
        name: "Learner",
        college: "Your college",
        branch: "Your branch",
        semester: "3",
        graduationYear: "2026",
        targetCompany: "General",
        goal: "Placement",
        studyHours: 3,
        cgpa: 0,
        projects: 0,
        internships: 0,
        skills: [],
        skillLevel: "Beginner",
        assessmentFields: []
    };
}

function normalizeUserProfile(rawProfile) {
    const skills = Array.isArray(rawProfile.skills) ? rawProfile.skills.filter(Boolean) : [];
    const goal = normalizeGoal(rawProfile.goal || rawProfile.targetGoal || rawProfile.objective || "Placement");
    const semester = normalizeSemester(rawProfile.semester || rawProfile.currentSemester || rawProfile.year || "3");
    const studyHours = Number(rawProfile.studyHours || rawProfile.study || rawProfile.dailyStudyHours || 3) || 3;
    const targetCompany = rawProfile.targetCompany || rawProfile.company || "General";
    const skillLevel = determineSkillLevel({
        skills,
        coding: Number(rawProfile.coding || 0),
        aptitude: Number(rawProfile.aptitude || 0)
    });

    return {
        name: rawProfile.name || rawProfile.fullName || "Learner",
        college: rawProfile.college || "Your college",
        branch: rawProfile.branch || "Your branch",
        semester,
        graduationYear: rawProfile.graduationYear || rawProfile.graduation || "2026",
        targetCompany,
        goal,
        studyHours,
        cgpa: rawProfile.cgpa,
        projects: rawProfile.projects,
        internships: rawProfile.internships,
        coding: Number(rawProfile.coding || 0),
        aptitude: Number(rawProfile.aptitude || 0),
        communication: Number(rawProfile.communication || 0),
        mock: Number(rawProfile.mock || 0),
        skills,
        skillLevel,
        assessmentFields: ["coding", "aptitude", "communication", "mock", "cgpa", "projects", "internships"]
            .filter((field) => rawProfile[field] !== undefined && rawProfile[field] !== "")
    };
}

function normalizeGoal(goalText) {
    const normalized = (goalText || "Placement").toLowerCase();

    if (normalized.includes("intern") && normalized.includes("place")) {
        return "Both";
    }

    if (normalized.includes("intern")) {
        return "Internship";
    }

    if (normalized.includes("place")) {
        return "Placement";
    }

    return "Placement";
}

function normalizeSemester(semesterText) {
    if (!semesterText) return "3";
    const normalized = String(semesterText).trim().toLowerCase();
    const match = normalized.match(/(\d+)/);
    return match ? match[1] : normalized;
}

function determineSkillLevel(profile) {
    const score = profile.skills.length * 2 + (profile.coding || 0) / 20 + (profile.aptitude || 0) / 20;

    if (score >= 10) return "Advanced";
    if (score >= 5) return "Intermediate";
    return "Beginner";
}

function updateHeaderContent() {
    const welcomeUser = document.querySelector(".welcome-card h1");

    if (!userProfile) return;

    if (welcomeUser) {
        welcomeUser.textContent = `Welcome back, ${userProfile.name}`;
    }

    const profileFields = {
        college: userProfile.college,
        branch: userProfile.branch,
        semester: userProfile.semester,
        company: userProfile.targetCompany,
        goal: userProfile.goal,
        study: `${userProfile.studyHours} hrs/day`,
        gy: userProfile.graduationYear,
        cgpa: userProfile.cgpa || "Not provided",
        projects: userProfile.projects || 0,
        internships: userProfile.internships || 0
    };

    Object.entries(profileFields).forEach(([field, value]) => {
        const element = document.getElementById(field);
        if (element) element.textContent = value;
    });

    const skills = document.getElementById("skills");
    if (skills) {
        skills.innerHTML = userProfile.skills.length
            ? userProfile.skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join("")
            : "<li>No skills added yet</li>";
    }

    renderProfileInsights();
}

function renderProfileInsights() {
    const strengths = document.getElementById("strengths");
    const weaknesses = document.getElementById("weaknesses");
    const scoreElement = document.getElementById("score");
    const scoreMessage = document.getElementById("scoreMessage");
    if (!strengths || !weaknesses) return;

    if (!userProfile.assessmentFields.length) {
        strengths.innerHTML = `<li>Profile saved: ${escapeHtml(userProfile.goal)} preparation for ${escapeHtml(userProfile.targetCompany)}.</li>`;
        weaknesses.innerHTML = '<li>Add your current scores and experience to get specific recommendations.</li><li><a href="../details/details.html">Complete your preparation profile</a></li>';
        if (scoreElement) scoreElement.textContent = "Add profile scores";
        if (scoreMessage) scoreMessage.textContent = "Your readiness estimate will appear after you rate your current preparation.";
        return;
    }

    const measures = [
        { key: "coding", label: "Coding", value: userProfile.coding, strength: "Your coding score gives you a useful base for timed problem practice.", improve: "Build consistency with daily DSA practice and review missed patterns." },
        { key: "aptitude", label: "Aptitude", value: userProfile.aptitude, strength: "Your aptitude score is a strength to maintain with short revision sets.", improve: "Add regular quantitative and logical reasoning drills." },
        { key: "communication", label: "Communication", value: userProfile.communication, strength: "Your communication score supports clearer interview answers.", improve: "Practice concise project explanations and behavioral stories." },
        { key: "mock", label: "Mock interviews", value: userProfile.mock, strength: "Your mock interview practice is building interview familiarity.", improve: "Complete more timed mock rounds and write down feedback." },
        { key: "cgpa", label: "CGPA", value: Math.min(100, Number(userProfile.cgpa || 0) * 10), strength: "Your academic record is a strong part of your profile.", improve: "Keep your academic record steady while building interview skills." },
        { key: "projects", label: "Projects", value: Math.min(100, Number(userProfile.projects || 0) * 35), strength: "Your project experience gives you examples to discuss in interviews.", improve: "Build or polish a project and be ready to explain your decisions." },
        { key: "internships", label: "Internships", value: Math.min(100, Number(userProfile.internships || 0) * 55), strength: "Your internship experience adds evidence of workplace practice.", improve: "Look for practical experience and describe your contribution clearly." }
    ];
    const evaluated = measures.filter((measure) => userProfile.assessmentFields.includes(measure.key));
    const strongest = [...evaluated].sort((left, right) => right.value - left.value).slice(0, 3);
    const areasToImprove = [...evaluated].sort((left, right) => left.value - right.value).slice(0, 3);
    strengths.innerHTML = strongest.map((measure) => `<li><strong>${escapeHtml(measure.label)} (${Math.round(measure.value)}%)</strong>: ${escapeHtml(measure.strength)}</li>`).join("");
    weaknesses.innerHTML = areasToImprove.map((measure) => `<li><strong>${escapeHtml(measure.label)} (${Math.round(measure.value)}%)</strong>: ${escapeHtml(measure.improve)}</li>`).join("");

    const readiness = evaluated.length
        ? Math.round(evaluated.reduce((total, measure) => total + measure.value, 0) / evaluated.length)
        : 0;
    if (scoreElement) scoreElement.textContent = `${readiness}/100`;
    if (scoreMessage) scoreMessage.textContent = "A simple summary of the profile scores you entered, not a hiring probability.";
}

function loadRoadmapData() {
    roadmapTemplates = [];
    renderPersonalizedRoadmap();
}

function renderPersonalizedRoadmap() {
    const selectedTemplate = selectBestTemplate(roadmapTemplates, userProfile);
    const baseWeeks = selectedTemplate?.weeks || createFallbackWeeks(userProfile);

    roadmapWeeks = baseWeeks.map((week, index) => personalizeWeek(week, index, userProfile));
    renderRoadmap(roadmapWeeks);
}

function selectBestTemplate(templates, profile) {
    if (!Array.isArray(templates) || templates.length === 0) {
        return null;
    }

    const scoredTemplates = templates.map((template) => {
        let score = 0;
        const goal = profile.goal.toLowerCase();
        const company = profile.targetCompany.toLowerCase();

        if (template.goals.includes(profile.goal) || template.goals.includes("Both")) {
            score += 4;
        }

        if (template.goals.includes("Both") && (goal === "placement" || goal === "internship")) {
            score += 1;
        }

        if (template.semesters.includes(profile.semester) || template.semesters.includes("All")) {
            score += 3;
        }

        if (template.skillLevels.includes(profile.skillLevel)) {
            score += 3;
        }

        const hasCompanyMatch = template.companies.some((companyOption) => {
            const option = companyOption.toLowerCase();
            return option === "all" || option === "general" || option === company || company.includes(option);
        });

        if (hasCompanyMatch) {
            score += 2;
        }

        return { template, score };
    });

    scoredTemplates.sort((left, right) => right.score - left.score);
    return scoredTemplates[0]?.template || null;
}

function personalizeWeek(weekTemplate, weekIndex, profile) {
    const adaptedTopics = buildTopicList(weekTemplate.topics, profile, weekIndex);
    const leetcodeCount = Math.max(4, weekTemplate.leetcodeCount + (profile.studyHours >= 4 ? 2 : 0) + (profile.skillLevel === "Advanced" ? 2 : 0) - (profile.skillLevel === "Beginner" ? 1 : 0));
    const smartInterviewsProblems = Math.max(2, weekTemplate.smartInterviewsProblems + (profile.goal === "Internship" ? 1 : 0));
    const practiceTime = profile.studyHours >= 5 ? `${Math.max(2, profile.studyHours - 1)} hrs` : `${Math.min(profile.studyHours, 4)} hrs`;

    return {
        ...weekTemplate,
        title: weekTemplate.title,
        topics: adaptedTopics,
        leetcodeCount,
        smartInterviewsProblems,
        practiceTime,
        estimatedCompletion: weekTemplate.estimatedCompletion,
        priority: weekTemplate.priority,
        difficulty: weekTemplate.difficulty,
        weekNumber: weekIndex + 1
    };
}

function buildTopicList(baseTopics, profile, weekIndex) {
    const knownSkills = profile.skills.map((skill) => normalizeText(skill));
    const filteredTopics = baseTopics.filter((topic) => {
        const topicText = normalizeText(topic);
        return !knownSkills.some((skill) => topicText.includes(skill) || skill.includes(topicText));
    });

    const missingSkillAdds = [];
    if (!knownSkills.some((skill) => skill.includes("dsa") || skill.includes("array") || skill.includes("tree"))) {
        missingSkillAdds.push("DSA warm-up drills");
    }
    if (!knownSkills.some((skill) => skill.includes("aptitude") || skill.includes("reasoning"))) {
        missingSkillAdds.push("Aptitude reasoning sets");
    }
    if (!knownSkills.some((skill) => skill.includes("dbms") || skill.includes("sql") || skill.includes("os"))) {
        missingSkillAdds.push("Core subject revision");
    }
    if (!knownSkills.some((skill) => skill.includes("resume") || skill.includes("project"))) {
        missingSkillAdds.push("Resume + project polish");
    }

    const adaptedTopics = [...missingSkillAdds.slice(0, 2), ...filteredTopics];

    if (weekIndex === 0 && profile.goal === "Internship") {
        adaptedTopics.unshift("Internship-ready project story");
    }

    return adaptedTopics.slice(0, 4);
}

function renderRoadmap(weeks) {
    const roadmapResult = document.getElementById("roadmap");
    const progressText = document.getElementById("progressText");
    const currentWeek = document.getElementById("currentWeek");
    const todayTask = document.getElementById("todayTask");
    const remainingWeeks = document.getElementById("remainingWeeks");
    const motivationMessage = document.getElementById("motivationMessage");
    const progressFill = document.getElementById("progressBar");

    if (!roadmapResult) return;

    const summary = buildSummary(weeks);

    if (progressText) {
        progressText.textContent = `${summary.overallProgress}% completed`;
    }
    if (currentWeek) {
        currentWeek.textContent = summary.currentWeekLabel;
    }
    if (todayTask) {
        todayTask.textContent = summary.todayTask;
    }
    if (remainingWeeks) {
        remainingWeeks.textContent = `${summary.remainingWeeks} week${summary.remainingWeeks === 1 ? "" : "s"} left`;
    }
    if (motivationMessage) {
        motivationMessage.textContent = summary.motivationMessage;
    }
    if (progressFill) {
        progressFill.value = summary.overallProgress;
    }

    const weekCards = weeks.map((week, index) => {
        const weekState = progressState[index] || createWeekState();
        const progressPercent = calculateWeekProgress(weekState);
        const isUnlocked = index === 0 || progressState[index - 1]?.weekCompleted;
        const cardClass = weekState.weekCompleted
            ? "week-card completed"
            : isUnlocked
                ? (index === summary.currentWeekIndex ? "week-card active" : "week-card")
                : "week-card locked";

        const buttonLabel = weekState.weekCompleted ? "Completed" : isUnlocked ? "Complete Week" : "Locked";
        const buttonDisabled = !isUnlocked;

        return `
            <article class="week ${cardClass}" data-week-index="${index}">
                <div class="week-card__head">
                    <div>
                        <span class="week-badge">Week ${week.weekNumber}</span>
                        <h3>${escapeHtml(week.title)}</h3>
                    </div>
                    <div class="week-icon"><i class="${getWeekIcon(index)}"></i></div>
                </div>

                <div class="week-meta">
                    <div class="meta-item">
                        <strong>LeetCode</strong>
                        <span>${week.leetcodeCount} problems</span>
                    </div>
                    <div class="meta-item">
                        <strong>Smart Interviews</strong>
                        <span>${week.smartInterviewsProblems} problems</span>
                    </div>
                    <div class="meta-item">
                        <strong>Practice Time</strong>
                        <span>${week.practiceTime}</span>
                    </div>
                    <div class="meta-item">
                        <strong>Est. Completion</strong>
                        <span>${week.estimatedCompletion}</span>
                    </div>
                </div>

                <div class="week-detail">
                    <p class="summary-label">Priority</p>
                    <p class="summary-text">${escapeHtml(week.priority)} · ${escapeHtml(week.difficulty)}</p>
                </div>

                <div class="progress-bar"><span style="width:${progressPercent}%"></span></div>

                <ul class="topic-list">
                    ${week.topics.map((topic) => `<li><a href="../dsaTracker/library.html?topic=${encodeURIComponent(getQuestionTopicFilter(topic))}">${escapeHtml(topic)} <span aria-hidden="true">→</span></a></li>`).join("")}
                </ul>

                <div class="checklist">
                    ${renderWeekChecklistItem("topicCompleted", "Topic completed", index, weekState, isUnlocked)}
                    ${renderWeekChecklistItem("dsaCompleted", "DSA completed", index, weekState, isUnlocked)}
                    ${renderWeekChecklistItem("aptitudeCompleted", "Aptitude completed", index, weekState, isUnlocked)}
                </div>

                <button class="complete-btn" data-week-index="${index}" ${buttonDisabled ? "disabled" : ""}>${buttonLabel}</button>
            </article>
        `;
    }).join("");

    roadmapResult.innerHTML = weekCards;
    attachWeekListeners();
    saveProgressState();
}

function attachWeekListeners() {
    document.querySelectorAll(".week-check").forEach((checkbox) => {
        checkbox.addEventListener("change", handleProgressToggle);
    });

    document.querySelectorAll(".week-status").forEach((select) => {
        select.addEventListener("change", handleStatusChange);
    });

    document.querySelectorAll(".complete-btn").forEach((button) => {
        button.addEventListener("click", () => {
            const weekIndex = Number(button.dataset.weekIndex);
            markWeekCompleted(weekIndex);
        });
    });
}

function handleProgressToggle(event) {
    const checkbox = event.currentTarget;
    const weekIndex = Number(checkbox.dataset.weekIndex);
    const field = checkbox.dataset.field;

    if (!isRoadmapWeekUnlocked(weekIndex)) {
        renderRoadmap(roadmapWeeks);
        return;
    }

    if (!progressState[weekIndex]) {
        progressState[weekIndex] = createWeekState();
    }

    progressState[weekIndex][field] = checkbox.checked;
    progressState[weekIndex][`${field}Status`] = checkbox.checked ? "completed" : "todo";

    if (progressState[weekIndex].topicCompleted && progressState[weekIndex].dsaCompleted && progressState[weekIndex].aptitudeCompleted) {
        progressState[weekIndex].weekCompleted = true;
    } else {
        progressState[weekIndex].weekCompleted = false;
    }

    renderRoadmap(roadmapWeeks);
}

function handleStatusChange(event) {
    const select = event.currentTarget;
    const weekIndex = Number(select.dataset.weekIndex);
    const field = select.dataset.field;
    if (!isRoadmapWeekUnlocked(weekIndex)) return;
    if (!progressState[weekIndex]) progressState[weekIndex] = createWeekState();
    progressState[weekIndex][`${field}Status`] = select.value;
    progressState[weekIndex][field] = select.value === "completed";
    progressState[weekIndex].weekCompleted = ["topicCompleted", "dsaCompleted", "aptitudeCompleted"].every((key) => progressState[weekIndex][key]);
    renderRoadmap(roadmapWeeks);
}

function renderWeekChecklistItem(field, label, index, weekState, isUnlocked) {
    const statusField = `${field}Status`;
    const currentStatus = weekState[statusField] || (weekState[field] ? "completed" : "todo");
    const options = [["todo", "To do"], ["in-progress", "In progress"], ["completed", "Completed"], ["skipped", "Skipped"], ["revision-due", "Revision due"]];
    const selectOptions = options.map(([value, text]) => `<option value="${value}" ${currentStatus === value ? "selected" : ""}>${text}</option>`).join("");
    return `<div class="check-item"><label><input type="checkbox" class="week-check" data-field="${field}" data-week-index="${index}" ${weekState[field] ? "checked" : ""} ${!isUnlocked ? "disabled" : ""}>${label}</label><select class="week-status" data-field="${field}" data-week-index="${index}" aria-label="${label} status" ${!isUnlocked ? "disabled" : ""}>${selectOptions}</select></div>`;
}

function markWeekCompleted(weekIndex) {
    if (!isRoadmapWeekUnlocked(weekIndex)) return;
    if (!progressState[weekIndex]) {
        progressState[weekIndex] = createWeekState();
    }

    progressState[weekIndex].topicCompleted = true;
    progressState[weekIndex].dsaCompleted = true;
    progressState[weekIndex].aptitudeCompleted = true;
    progressState[weekIndex].topicCompletedStatus = "completed";
    progressState[weekIndex].dsaCompletedStatus = "completed";
    progressState[weekIndex].aptitudeCompletedStatus = "completed";
    progressState[weekIndex].weekCompleted = true;

    renderRoadmap(roadmapWeeks);
}

function isRoadmapWeekUnlocked(weekIndex) {
    return weekIndex === 0 || Boolean(progressState[weekIndex - 1]?.weekCompleted);
}

function buildSummary(weeks) {
    const completedWeeks = progressState.filter((week) => week?.weekCompleted).length;
    const completedTasks = progressState.reduce((count, week) => {
        if (!week) return count;
        return count + [week.topicCompleted, week.dsaCompleted, week.aptitudeCompleted].filter(Boolean).length;
    }, 0);

    const totalTasks = weeks.length * 3;
    const overallProgress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
    const currentWeekIndex = progressState.findIndex((week) => !week?.weekCompleted);
    const safeIndex = currentWeekIndex === -1 ? weeks.length - 1 : currentWeekIndex;
    const currentWeekLabel = weeks[safeIndex]?.title || "Roadmap complete";
    const todayTask = weeks[safeIndex]?.topics?.[0] || "Everything is complete. Great work!";
    const remainingWeeks = Math.max(0, weeks.length - completedWeeks);
    const motivationMessage = overallProgress >= 75
        ? "Momentum is strong. Keep your streak alive."
        : overallProgress >= 40
            ? "You are building steady momentum. One more focused session will move you forward."
            : "Your roadmap is ready. One small step at a time will take you far.";

    return {
        overallProgress,
        currentWeekIndex: safeIndex,
        currentWeekLabel,
        todayTask,
        remainingWeeks,
        motivationMessage
    };
}

function calculateWeekProgress(weekState) {
    const completedTasks = [weekState.topicCompleted, weekState.dsaCompleted, weekState.aptitudeCompleted].filter(Boolean).length;
    return Math.round((completedTasks / 3) * 100);
}

function createWeekState() {
    return {
        topicCompleted: false,
        dsaCompleted: false,
        aptitudeCompleted: false,
        topicCompletedStatus: "todo",
        dsaCompletedStatus: "todo",
        aptitudeCompletedStatus: "todo",
        weekCompleted: false
    };
}

function loadProgressState() {
    const savedState = localStorage.getItem(roadmapStorageKey);

    if (!savedState) {
        progressState = [];
        return;
    }

    try {
        const parsedState = JSON.parse(savedState);
        progressState = Array.isArray(parsedState) ? parsedState : [];
    } catch (error) {
        console.error("Unable to restore roadmap progress", error);
        progressState = [];
    }
}

function saveProgressState() {
    localStorage.setItem(roadmapStorageKey, JSON.stringify(progressState));
}

function getWeekIcon(index) {
    const icons = ["fa-solid fa-bolt", "fa-solid fa-chart-line", "fa-solid fa-layer-group", "fa-solid fa-code", "fa-solid fa-rocket", "fa-solid fa-users", "fa-solid fa-file-lines", "fa-solid fa-star"];
    return icons[index % icons.length];
}

function normalizeText(value) {
    return String(value || "").toLowerCase().trim();
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function createFallbackWeeks(profile) {
    const skillNames = profile.skills.map(normalizeText);
    const hasSkill = (...terms) => skillNames.some((skill) => terms.some((term) => skill.includes(term)));
    const weakAreas = [
        { score: Number(profile.coding) || 0, topic: "DSA foundations and timed problem solving" },
        { score: Number(profile.aptitude) || 0, topic: "Quantitative aptitude and logical reasoning" },
        { score: Number(profile.communication) || 0, topic: "Clear communication and behavioral stories" },
        { score: Number(profile.mock) || 0, topic: "Technical interview practice and reflection" }
    ].sort((left, right) => left.score - right.score);
    const foundations = [
        hasSkill("array", "dsa", "algorithm") ? "Trees, graphs, and problem patterns" : "Arrays, strings, and problem-solving patterns",
        hasSkill("sql", "dbms", "database") ? "Operating systems and computer networks" : "SQL, DBMS, and core computer science",
        "Aptitude practice and reasoning drills",
        Number(profile.projects) >= 2 ? "Refine a project and document measurable impact" : "Build a focused project and document your contribution",
        "Technical interview simulations and feedback",
        "Company-focused coding practice and revision",
        "Resume refinement and application preparation",
        profile.goal === "Internship" || profile.goal === "Both"
            ? (Number(profile.internships) > 0 ? "Internship applications and project storytelling" : "Internship outreach and project storytelling")
            : "Behavioral rounds and final interview revision"
    ];
    const priorityTopics = weakAreas.map((area) => area.topic);
    const hours = Math.max(1, Number(profile.studyHours) || 3);
    const weekCount = hours >= 5 ? 6 : hours >= 3 ? 8 : 10;

    return Array.from({ length: weekCount }, (_, index) => {
        const focus = foundations[index % foundations.length];
        const secondary = priorityTopics[index % priorityTopics.length];
        const isLastWeek = index === weekCount - 1;

        return {
            title: isLastWeek ? "Review and interview readiness" : focus,
            topics: [...new Set([focus, secondary, `${profile.targetCompany} goal-focused review`])],
            leetcodeCount: Math.max(3, Math.round(hours * (profile.skillLevel === "Beginner" ? 1 : 1.5))),
            smartInterviewsProblems: profile.goal === "Internship" ? 4 : 3,
            practiceTime: `${hours} hrs/day`,
            estimatedCompletion: "1 week",
            priority: index < 2 ? "High" : "Focused",
            difficulty: profile.skillLevel === "Beginner" ? "Beginner-friendly" : profile.skillLevel
        };
    });
}

function getQuestionTopicFilter(topic) {
    return String(topic || "DSA practice");
}

function loadDailyPractice() {
    Promise.all(["../roadmap/coding_questions.json", "../roadmap/additional_questions.json"].map((file) => fetch(file).then((response) => {
        if (!response.ok) throw new Error("Question catalog unavailable");
        return response.json();
    })))
        .then((lists) => {
            const allQuestions = lists.flat();
            const focus = roadmapWeeks[0]?.topics?.[0] || "Arrays, strings, and problem-solving patterns";
            const normalizedFocus = normalizeText(focus);
            const relevantTopics = normalizedFocus.includes("array") || normalizedFocus.includes("string") || normalizedFocus.includes("problem")
                ? ["Arrays", "Strings", "Two Pointers", "Sliding Window"]
                : normalizedFocus.includes("tree")
                    ? ["Trees", "Trie"]
                    : normalizedFocus.includes("graph")
                        ? ["Graphs"]
                        : normalizedFocus.includes("binary search")
                            ? ["Binary Search"]
                            : normalizedFocus.includes("linked list")
                                ? ["Linked List"]
                                : normalizedFocus.includes("stack")
                                    ? ["Stack/Queue"]
                                    : normalizedFocus.includes("dynamic")
                                        ? ["DP"]
                                        : ["Arrays", "Strings", "Two Pointers", "Sliding Window"];
            const matchedQuestions = allQuestions.filter((question) => relevantTopics.includes(question.topic));
            const dayNumber = Math.floor(Date.now() / 86400000);
            const startIndex = (dayNumber * 3) % matchedQuestions.length;
            const dailyQuestions = Array.from({ length: Math.min(3, matchedQuestions.length) }, (_, index) => matchedQuestions[(startIndex + index) % matchedQuestions.length]);
            const container = document.getElementById("dailyQuestionsRoadmap");
            const hint = document.getElementById("dailyPracticeHint");
            if (!container) return;
            if (hint) hint.textContent = `Picked from ${focus}. Open a prompt in your workspace, save your approach, and choose whether to continue on another site.`;
            container.innerHTML = dailyQuestions.map((question, index) => `
                <article class="daily-practice-item">
                    <span class="daily-practice-number">0${index + 1}</span>
                    <div><span class="week-badge">${escapeHtml(question.topic)} · ${escapeHtml(question.difficulty)}</span><h3>${escapeHtml(question.title)}</h3><p>${escapeHtml(question.description)}</p></div>
                    <a href="../dsaTracker/library.html?question=${question.id}&topic=${encodeURIComponent(focus)}">Practice <span aria-hidden="true">→</span></a>
                </article>
            `).join("");
        })
        .catch(() => {
            const hint = document.getElementById("dailyPracticeHint");
            if (hint) hint.textContent = "Today's questions could not load. Open the DSA practice library to browse the full question set.";
        });
}

window.addEventListener("DOMContentLoaded", initializeRoadmapPage);
