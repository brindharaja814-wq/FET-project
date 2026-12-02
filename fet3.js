
// ==========================================
// SKILLBRIDGE - MAIN JAVASCRIPT
// ==========================================

// Storage
const USERS_KEY = "skillbridge_users_v2";
const SKILLS_KEY = "skillbridge_skills_v2";
const REQUESTS_KEY = "skillbridge_requests_v2";
const SESSIONS_KEY = "skillbridge_sessions_v2";
const CURRENT_USER_KEY = "skillbridge_current_user_v2";

function loadData(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
        return [];
    }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

let users = loadData(USERS_KEY);
let skills = loadData(SKILLS_KEY);
let requests = loadData(REQUESTS_KEY);
let sessions = loadData(SESSIONS_KEY);
let currentUserId = localStorage.getItem(CURRENT_USER_KEY);
let activeExchangeId = null;


// Popular skills displayed even before students upload them
const popularSkills = [
    { name: "C++", category: "Programming" },
    { name: "Python", category: "Programming" },
    { name: "Java", category: "Programming" },
    { name: "HTML", category: "Programming" },
    { name: "CSS", category: "Programming" },
    { name: "JavaScript", category: "Programming" },
    { name: "Web Development", category: "Programming" },
    { name: "Graphic Design", category: "Design" },
    { name: "UI/UX Design", category: "Design" },
    { name: "Video Editing", category: "Design" },
    { name: "Photography", category: "Creative Arts" },
    { name: "Drawing", category: "Creative Arts" },
    { name: "Painting", category: "Creative Arts" },
    { name: "Guitar", category: "Creative Arts" },
    { name: "Singing", category: "Creative Arts" },
    { name: "German", category: "Languages" },
    { name: "French", category: "Languages" },
    { name: "English", category: "Languages" },
    { name: "Mathematics", category: "Academic" },
    { name: "Physics", category: "Academic" },
    { name: "Chemistry", category: "Academic" },
    { name: "Public Speaking", category: "Other" },
    { name: "Communication Skills", category: "Other" },
    { name: "Excel", category: "Other" }
];


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function saveAll() {
    saveData(USERS_KEY, users);
    saveData(SKILLS_KEY, skills);
    saveData(REQUESTS_KEY, requests);
    saveData(SESSIONS_KEY, sessions);
}

function getCurrentUser() {
    return users.find(user => user.id === currentUserId) || null;
}

function getProfile(userId) {
    return skills.find(skill => skill.userId === userId);
}

function getUser(userId) {
    return users.find(user => user.id === userId);
}

function makeId() {
    return "id_" + Date.now().toString(36) +
        "_" + Math.random().toString(36).slice(2, 9);
}

// Prevent HTML entered by users from being treated as markup
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
        toast.style.display = "none";
    }, 2800);
}

function setEmpty(elementId, shouldShow) {
    document.getElementById(elementId).classList.toggle("hidden", !shouldShow);
}

function requestForPair(userA, userB) {
    return requests.find(request =>
        (request.fromId === userA && request.toId === userB) ||
        (request.fromId === userB && request.toId === userA)
    );
}

function categoryForSkill(skillName, fallback = "Other") {
    const match = popularSkills.find(skill =>
        skill.name.toLowerCase() === skillName.toLowerCase()
    );
    return match ? match.category : fallback;
}


// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(pageId) {
    if (["upload", "connections", "exchange"].includes(pageId) &&
        !getCurrentUser()) {
        openAuth("login");
        showToast("Please login first.");
        return;
    }

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");

    if (pageId === "skills") renderSkillDirectory();
    if (pageId === "students") renderStudents();
    if (pageId === "connections") renderConnections();
    if (pageId === "exchange") renderExchange();
}


// ==========================================
// LOGIN AND SIGNUP
// ==========================================

function openAuth(mode) {
    const modal = document.getElementById("authModal");
    modal.classList.remove("hidden");

    document.getElementById("authMessage").textContent = "";
    document.getElementById("authForm").reset();

    const isSignup = mode === "signup";

    document.getElementById("authTitle").textContent =
        isSignup ? "Create Student Account" : "Student Login";

    document.getElementById("authDescription").textContent =
        isSignup
            ? "Join SkillBridge and start exchanging skills."
            : "Login using your Student ID.";

    document.getElementById("nameField").classList.toggle("hidden", !isSignup);

    document.getElementById("accountNameInput").required = isSignup;

    document.getElementById("authSubmit").textContent =
        isSignup ? "Create Account" : "Login";

    document.getElementById("authSwitch").innerHTML = isSignup
        ? 'Already registered? <a href="#" onclick="openAuth(\'login\'); return false;">Login</a>'
        : 'New student? <a href="#" onclick="openAuth(\'signup\'); return false;">Create an account</a>';

    document.getElementById("authForm").dataset.mode = mode;
}

function closeAuth() {
    document.getElementById("authModal").classList.add("hidden");
}

document.getElementById("authForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const mode = this.dataset.mode;
    const studentId = document.getElementById("studentIdInput").value.trim();
    const name = document.getElementById("accountNameInput").value.trim();

    if (!studentId) return;

    if (mode === "signup") {
        if (!name) {
            document.getElementById("authMessage").textContent =
                "Please enter your name.";
            return;
        }

        const existingUser = users.find(user =>
            user.studentId.toLowerCase() === studentId.toLowerCase()
        );

        if (existingUser) {
            document.getElementById("authMessage").textContent =
                "This Student ID is already registered. Please login.";
            return;
        }

        const newUser = {
            id: makeId(),
            name: name,
            studentId: studentId
        };

        users.push(newUser);
        currentUserId = newUser.id;

    } else {
        const existingUser = users.find(user =>
            user.studentId.toLowerCase() === studentId.toLowerCase()
        );

        if (!existingUser) {
            document.getElementById("authMessage").textContent =
                "Student ID not found. Please create an account first.";
            return;
        }

        currentUserId = existingUser.id;
    }

    localStorage.setItem(CURRENT_USER_KEY, currentUserId);

    saveAll();
    updateAccountDisplay();
    closeAuth();

    renderStudents();
    renderConnections();

    showToast("Welcome to SkillBridge!");
});

function logout() {
    currentUserId = null;
    localStorage.removeItem(CURRENT_USER_KEY);

    updateAccountDisplay();

    showPage("home");
    showToast("You have logged out.");
}

function updateAccountDisplay() {
    const user = getCurrentUser();

    document.getElementById("accountName").textContent =
        user ? user.name : "Guest";

    document.getElementById("loginButton").classList.toggle("hidden", !!user);
    document.getElementById("logoutButton").classList.toggle("hidden", !user);
}


// ==========================================
// UPLOAD AND UPDATE SKILLS
// ==========================================

document.getElementById("skillForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const user = getCurrentUser();

    if (!user) {
        openAuth("login");
        return;
    }

    const teachSkill = document.getElementById("teachSkill").value.trim();
    const learnSkill = document.getElementById("learnSkill").value.trim();
    const category = document.getElementById("skillCategory").value;
    const description = document.getElementById("skillDescription").value.trim();
    const availability = document.getElementById("availability").value;

    if (!teachSkill || !learnSkill || !category ||
        !description || !availability) {
        showToast("Please fill in all the fields.");
        return;
    }

    const existingProfile = getProfile(user.id);

    const profile = {
        userId: user.id,
        teachSkill,
        learnSkill,
        category,
        description,
        availability
    };

    if (existingProfile) {
        Object.assign(existingProfile, profile);
    } else {
        skills.push(profile);
    }

    saveAll();

    document.getElementById("formMessage").textContent =
        "Your skills have been published successfully!";

    this.reset();

    renderSkillDirectory();
    renderStudents();
    renderConnections();

    showToast("Your skill profile has been saved!");
});


// ==========================================
// EXPLORE ALL SKILLS
// ==========================================

function renderSkillDirectory() {
    const container = document.getElementById("skillDirectory");
    const search = document.getElementById("skillSearch").value
        .trim().toLowerCase();

    const category = document.getElementById("skillCategoryFilter").value;

    // Start with the popular skills list
    const allSkills = popularSkills.map(skill => ({
        name: skill.name,
        category: skill.category,
        students: []
    }));

    // Add skills that students have actually uploaded
    skills.forEach(profile => {
        const existing = allSkills.find(skill =>
            skill.name.toLowerCase() === profile.teachSkill.toLowerCase()
        );

        if (existing) {
            existing.students.push(profile);
        } else {
            allSkills.push({
                name: profile.teachSkill,
                category: profile.category,
                students: [profile]
            });
        }
    });

    const filtered = allSkills.filter(skill => {
        const matchesSearch =
            skill.name.toLowerCase().includes(search);

        const matchesCategory =
            category === "all" || skill.category === category;

        return matchesSearch && matchesCategory;
    });

    container.innerHTML = "";

    filtered.forEach(skill => {
        const card = document.createElement("div");
        card.className = "skill-card";

        const studentNames = skill.students.map(profile => {
            const user = getUser(profile.userId);
            return user ? user.name : "";
        }).filter(Boolean);

        card.innerHTML = `
            <span class="category-tag">${escapeHTML(skill.category)}</span>
            <h3>${escapeHTML(skill.name)}</h3>
            <p><strong>${skill.students.length}</strong> student(s) currently offering this skill.</p>
            <p>${studentNames.length
                ? "Available from: " + studentNames.map(escapeHTML).join(", ")
                : "Be the first student to offer this skill!"}
            </p>
            <button class="secondary-btn"
                onclick="searchStudentsBySkill('${encodeURIComponent(skill.name)}')">
                Find Students
            </button>
        `;

        container.appendChild(card);
    });

    setEmpty("skillEmpty", filtered.length === 0);
}

function searchStudentsBySkill(skillName) {
    const name = decodeURIComponent(skillName);

    showPage("students");

    document.getElementById("studentSearch").value = name;
    renderStudents();
}


// ==========================================
// EXPLORE STUDENTS AND MATCHING
// ==========================================

function renderStudents() {
    const container = document.getElementById("studentCards");
    const search = document.getElementById("studentSearch").value
        .trim().toLowerCase();

    const category = document.getElementById("studentCategoryFilter").value;
    const user = getCurrentUser();

    container.innerHTML = "";

    const otherProfiles = skills.filter(profile =>
        !user || profile.userId !== user.id
    );

    const filtered = otherProfiles.filter(profile => {
        const student = getUser(profile.userId);

        if (!student) return false;

        const matchesSearch =
            student.name.toLowerCase().includes(search) ||
            profile.teachSkill.toLowerCase().includes(search) ||
            profile.learnSkill.toLowerCase().includes(search) ||
            profile.description.toLowerCase().includes(search);

        const matchesCategory =
            category === "all" || profile.category === category;

        return matchesSearch && matchesCategory;
    });

    filtered.forEach(profile => {
        const student = getUser(profile.userId);

        const match = user &&
            profile.teachSkill.toLowerCase() ===
            (getProfile(user.id)?.learnSkill || "").toLowerCase() &&
            profile.learnSkill.toLowerCase() ===
            (getProfile(user.id)?.teachSkill || "").toLowerCase();

        const existingRequest = user
            ? requestForPair(user.id, student.id)
            : null;

        let buttonHTML = "";

        if (!user) {
            buttonHTML = `
                <button class="primary-btn"
                    onclick="openAuth('login')">
                    Login to Connect
                </button>`;
        } else if (existingRequest?.status === "accepted") {
            buttonHTML = `
                <button class="exchange-btn"
                    onclick="openExchange('${existingRequest.id}')">
                    View Skill Exchange
                </button>`;
        } else if (existingRequest?.status === "pending") {
            buttonHTML = existingRequest.fromId === user.id
                ? "<p>Connection request sent</p>"
                : "<p>This student has already sent you a request. Check Connections.</p>";
        } else if (existingRequest?.status === "declined") {
            buttonHTML = `
                <button class="secondary-btn"
                    onclick="sendRequest('${student.id}')">
                    Send New Request
                </button>`;
        } else {
            buttonHTML = `
                <button class="primary-btn"
                    onclick="sendRequest('${student.id}')">
                    Connect
                </button>`;
        }

        const card = document.createElement("div");
        card.className = "student-card";

        card.innerHTML = `
            ${match ? '<span class="category-tag">Skill Exchange Match!</span>' : ""}
            <h3>${escapeHTML(student.name)}</h3>
            <span class="category-tag">${escapeHTML(profile.category)}</span>
            <p><strong>Can Teach:</strong> ${escapeHTML(profile.teachSkill)}</p>
            <p><strong>Wants to Learn:</strong> ${escapeHTML(profile.learnSkill)}</p>
            <p><strong>About:</strong> ${escapeHTML(profile.description)}</p>
            <p><strong>Availability:</strong> ${escapeHTML(profile.availability)}</p>
            ${buttonHTML}
        `;

        container.appendChild(card);
    });

    setEmpty("studentEmpty", filtered.length === 0);
}


// ==========================================
// CONNECTION REQUESTS
// ==========================================

function sendRequest(studentId) {
    const user = getCurrentUser();

    if (!user) {
        openAuth("login");
        return;
    }

    if (studentId === user.id) {
        showToast("You cannot connect with yourself.");
        return;
    }

    const existing = requestForPair(user.id, studentId);

    if (existing && existing.status !== "declined") {
        showToast("A request already exists.");
        return;
    }

    const request = {
        id: makeId(),
        fromId: user.id,
        toId: studentId,
        status: "pending"
    };

    requests.push(request);
    saveAll();

    renderStudents();
    renderConnections();

    showToast("Connection request sent!");
}

function acceptRequest(requestId) {
    const request = requests.find(item => item.id === requestId);
    const user = getCurrentUser();

    if (!request || !user || request.toId !== user.id) return;

    request.status = "accepted";

    saveAll();
    renderConnections();
    renderStudents();

    showToast("Connection accepted! You can now exchange skills.");
}

function declineRequest(requestId) {
    const request = requests.find(item => item.id === requestId);
    const user = getCurrentUser();

    if (!request || !user || request.toId !== user.id) return;

    request.status = "declined";

    saveAll();
    renderConnections();
    renderStudents();

    showToast("Request declined.");
}


// ==========================================
// DISPLAY CONNECTIONS
// ==========================================

function renderConnections() {
    const user = getCurrentUser();

    const incoming = document.getElementById("incomingRequests");
    const sent = document.getElementById("sentRequests");
    const accepted = document.getElementById("acceptedConnections");

    incoming.innerHTML = "";
    sent.innerHTML = "";
    accepted.innerHTML = "";

    if (!user) {
        incoming.innerHTML = "<p>Please login to view your connections.</p>";
        sent.innerHTML = "";
        accepted.innerHTML = "";
        return;
    }

    const incomingRequests = requests.filter(request =>
        request.toId === user.id && request.status === "pending"
    );

    const sentRequests = requests.filter(request =>
        request.fromId === user.id && request.status === "pending"
    );

    const acceptedRequests = requests.filter(request =>
        request.status === "accepted" &&
        (request.fromId === user.id || request.toId === user.id)
    );

    incomingRequests.forEach(request => {
        const sender = getUser(request.fromId);
        const profile = getProfile(request.fromId);

        if (!sender || !profile) return;

        const card = document.createElement("div");
        card.className = "request-card";

        card.innerHTML = `
            <h3>${escapeHTML(sender.name)}</h3>
            <p>Can teach: ${escapeHTML(profile.teachSkill)}</p>
            <p>Wants to learn: ${escapeHTML(profile.learnSkill)}</p>
            <div class="request-actions">
                <button class="accept-btn"
                    onclick="acceptRequest('${request.id}')">
                    Accept
                </button>
                <button class="decline-btn"
                    onclick="declineRequest('${request.id}')">
                    Decline
                </button>
            </div>
        `;

        incoming.appendChild(card);
    });

    sentRequests.forEach(request => {
        const receiver = getUser(request.toId);
        const profile = getProfile(request.toId);

        if (!receiver || !profile) return;

        const card = document.createElement("div");
        card.className = "request-card";

        card.innerHTML = `
            <h3>${escapeHTML(receiver.name)}</h3>
            <p>Can teach: ${escapeHTML(profile.teachSkill)}</p>
            <p>Wants to learn: ${escapeHTML(profile.learnSkill)}</p>
            <p><strong>Status:</strong> Waiting for acceptance</p>
        `;

        sent.appendChild(card);
    });

    acceptedRequests.forEach(request => {
        const otherId = request.fromId === user.id
            ? request.toId : request.fromId;

        const other = getUser(otherId);
        const profile = getProfile(otherId);

        if (!other || !profile) return;

        const card = document.createElement("div");
        card.className = "request-card";

        card.innerHTML = `
            <h3>${escapeHTML(other.name)}</h3>
            <p>Ready to exchange skills!</p>
            <p>You learn: ${escapeHTML(profile.teachSkill)}</p>
            <p>You teach: ${escapeHTML(profile.learnSkill)}</p>
            <button class="exchange-btn"
                onclick="openExchange('${request.id}')">
                Open Skill Exchange
            </button>
        `;

        accepted.appendChild(card);
    });

    if (!incomingRequests.length) {
        incoming.innerHTML = "<p>No incoming requests yet.</p>";
    }

    if (!sentRequests.length) {
        sent.innerHTML = "<p>You have not sent any requests.</p>";
    }

    if (!acceptedRequests.length) {
        accepted.innerHTML = "<p>No accepted connections yet.</p>";
    }
}


// ==========================================
// SKILL EXCHANGE DETAILS
// ==========================================

function openExchange(requestId) {
    const user = getCurrentUser();
    const request = requests.find(item => item.id === requestId);

    if (!user || !request || request.status !== "accepted" ||
        (request.fromId !== user.id && request.toId !== user.id)) {
        showToast("This accepted connection could not be found.");
        return;
    }

    activeExchangeId = requestId;
    showPage("exchange");
}

function renderExchange() {
    const user = getCurrentUser();
    const container = document.getElementById("exchangeDetails");

    if (!user || !activeExchangeId) {
        container.innerHTML = "<p>Select an accepted connection first.</p>";
        document.getElementById("sessionList").innerHTML = "";
        return;
    }

    const request = requests.find(item =>
        item.id === activeExchangeId && item.status === "accepted"
    );

    if (!request) {
        container.innerHTML = "<p>This connection is no longer available.</p>";
        return;
    }

    const otherId = request.fromId === user.id
        ? request.toId : request.fromId;

    const other = getUser(otherId);
    const myProfile = getProfile(user.id);
    const otherProfile = getProfile(otherId);

    if (!other || !myProfile || !otherProfile) {
        container.innerHTML =
            "<p>Both students need to publish their skill profiles.</p>";
        return;
    }

    container.innerHTML = `
        <div class="exchange-card">
            <h2>Your Learning Partner: ${escapeHTML(other.name)}</h2>

            <h3>What your partner will teach you</h3>
            <p><strong>${escapeHTML(other.name)}</strong> will teach you:</p>
            <p>${escapeHTML(otherProfile.teachSkill)}</p>

            <div class="exchange-arrow">↓</div>

            <h3>What you will teach your partner</h3>
            <p>You will teach <strong>${escapeHTML(other.name)}</strong>:</p>
            <p>${escapeHTML(myProfile.teachSkill)}</p>

            <div class="exchange-arrow">↔</div>

            <h3>Suggested Learning Plan</h3>
            <p><strong>Session 1:</strong> Introduce the skill and explain the basics.</p>
            <p><strong>Session 2:</strong> Practise with simple examples.</p>
            <p><strong>Session 3:</strong> Complete a small activity or project together.</p>

            <p><strong>Your availability:</strong> ${escapeHTML(myProfile.availability)}</p>
            <p><strong>Partner's availability:</strong> ${escapeHTML(otherProfile.availability)}</p>

            <p class="subtitle">
                You and your partner can agree on the actual schedule
                and learning activities together.
            </p>
        </div>
    `;

    renderSessions();
}


// ==========================================
// LEARNING SESSION PLANNER
// ==========================================

document.getElementById("sessionForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const user = getCurrentUser();

    if (!user || !activeExchangeId) {
        showToast("Open an accepted connection first.");
        return;
    }

    const request = requests.find(item =>
        item.id === activeExchangeId &&
        item.status === "accepted" &&
        (item.fromId === user.id || item.toId === user.id)
    );

    if (!request) {
        showToast("Accepted connection not found.");
        return;
    }

    const skill = document.getElementById("sessionSkill").value.trim();
    const date = document.getElementById("sessionDate").value;
    const time = document.getElementById("sessionTime").value;
    const notes = document.getElementById("sessionNotes").value.trim();

    if (!skill || !date || !time || !notes) {
        showToast("Please fill in all session details.");
        return;
    }

    sessions.push({
        id: makeId(),
        requestId: activeExchangeId,
        createdBy: user.id,
        skill,
        date,
        time,
        notes
    });

    saveAll();

    this.reset();
    renderSessions();

    showToast("Learning session saved!");
});

function renderSessions() {
    const container = document.getElementById("sessionList");
    const user = getCurrentUser();

    if (!user || !activeExchangeId) {
        container.innerHTML = "<p>No sessions to display.</p>";
        return;
    }

    const exchangeSessions = sessions
        .filter(session => session.requestId === activeExchangeId)
        .sort((a, b) =>
            (a.date + a.time).localeCompare(b.date + b.time)
        );

    container.innerHTML = "";

    if (!exchangeSessions.length) {
        container.innerHTML =
            "<p>No sessions planned yet. Add your first session above.</p>";
        return;
    }

    exchangeSessions.forEach(session => {
        const creator = getUser(session.createdBy);

        const card = document.createElement("div");
        card.className = "session-item";

        card.innerHTML = `
            <h3>${escapeHTML(session.skill)}</h3>
            <p><strong>Date:</strong> ${escapeHTML(session.date)}</p>
            <p><strong>Time:</strong> ${escapeHTML(session.time)}</p>
            <p><strong>Plan:</strong> ${escapeHTML(session.notes)}</p>
            <p><strong>Added by:</strong> ${escapeHTML(creator?.name || "Student")}</p>
        `;

        container.appendChild(card);
    });
}


// ==========================================
// SEARCH AND FILTER EVENTS
// ==========================================

document.getElementById("skillSearch").addEventListener("input", renderSkillDirectory);
document.getElementById("skillCategoryFilter").addEventListener("change", renderSkillDirectory);

document.getElementById("studentSearch").addEventListener("input", renderStudents);
document.getElementById("studentCategoryFilter").addEventListener("change", renderStudents);


// ==========================================
// INITIALIZE WEBSITE
// ==========================================

function initializeWebsite() {
    // Check whether the saved account still exists
    if (!getCurrentUser()) {
        currentUserId = null;
        localStorage.removeItem(CURRENT_USER_KEY);
    }

    updateAccountDisplay();
    renderSkillDirectory();
    renderStudents();
    renderConnections();

    // Set the minimum session date to today
    const today = new Date();
    const localDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    document.getElementById("sessionDate").min = localDate;
}

initializeWebsite();
