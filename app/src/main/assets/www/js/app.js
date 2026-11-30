// ==========================================================================
// Smart Campus Mobile Application - Master Application Controller
// Orchestrates the Smart Campus screens, routing, state, Figma Canvas & Design System
// ==========================================================================

const ScreenCatalog = {
  // Shared & Auth Screens
  0: { title: "Shared Login Screen", category: "Shared / Auth", renderer: () => SharedScreens.renderScreen0() },
  47: { title: "Splash Screen", category: "Shared / Auth", renderer: () => SharedScreens.renderScreen47() },
  48: { title: "Onboarding Tour", category: "Shared / Auth", renderer: () => SharedScreens.renderScreen48() },
  49: { title: "Forgot Password", category: "Shared / Auth", renderer: () => SharedScreens.renderScreen49() },
  50: { title: "Reset Password", category: "Shared / Auth", renderer: () => SharedScreens.renderScreen50() },
  51: { title: "Login Error & Recovery", category: "Shared / Auth", renderer: () => SharedScreens.renderScreen51() },
  52: { title: "Notification Detail", category: "Shared / System", renderer: () => SharedScreens.renderScreen52() },
  53: { title: "Global Search", category: "Shared / System", renderer: () => SharedScreens.renderScreen53() },
  54: { title: "Empty State View", category: "Shared / System", renderer: () => SharedScreens.renderScreen54() },
  55: { title: "Action Confirmation", category: "Shared / System", renderer: () => SharedScreens.renderScreen55() },

  // Student Screens (1 - 18)
  1: { title: "Student Dashboard", category: "Student Flow", renderer: () => StudentScreens.renderScreen1() },
  2: { title: "Student Profile", category: "Student Flow", renderer: () => StudentScreens.renderScreen2() },
  3: { title: "Student Timetable", category: "Student Flow", renderer: () => StudentScreens.renderScreen3() },
  4: { title: "Course List", category: "Student Flow", renderer: () => StudentScreens.renderScreen4() },
  5: { title: "Course Details", category: "Student Flow", renderer: () => StudentScreens.renderScreen5() },
  6: { title: "Learning Resources", category: "Student Flow", renderer: () => StudentScreens.renderScreen6() },
  7: { title: "Resource Details", category: "Student Flow", renderer: () => StudentScreens.renderScreen7() },
  8: { title: "Examination Schedule", category: "Student Flow", renderer: () => StudentScreens.renderScreen8() },
  9: { title: "Examination Details", category: "Student Flow", renderer: () => StudentScreens.renderScreen9() },
  10: { title: "Announcements Feed", category: "Student Flow", renderer: () => StudentScreens.renderScreen10() },
  11: { title: "Announcement Details", category: "Student Flow", renderer: () => StudentScreens.renderScreen11() },
  12: { title: "Campus Services Directory", category: "Student Flow", renderer: () => StudentScreens.renderScreen12() },
  13: { title: "Report a Campus Issue", category: "Student Flow", renderer: () => StudentScreens.renderScreen13() },
  14: { title: "My Issue Reports", category: "Student Flow", renderer: () => StudentScreens.renderScreen14() },
  15: { title: "Notifications Center", category: "Student Flow", renderer: () => StudentScreens.renderScreen15() },
  16: { title: "Messages & Academic Chat", category: "Student Flow", renderer: () => StudentScreens.renderScreen16() },
  17: { title: "Academic Calendar", category: "Student Flow", renderer: () => StudentScreens.renderScreen17() },
  18: { title: "Settings & Help", category: "Student Flow", renderer: () => StudentScreens.renderScreen18() },

  // Lecturer Screens (19 - 32)
  19: { title: "Lecturer Dashboard", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen19() },
  20: { title: "Lecturer Profile", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen20() },
  21: { title: "My Teaching Timetable", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen21() },
  22: { title: "My Courses", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen22() },
  23: { title: "Lecturer Course Details", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen23() },
  24: { title: "Attendance Reports", category: "Lecturer Flow", renderer: () => Phase2.renderAttendance("lecturer") },
  25: { title: "Attendance Reports", category: "Lecturer Flow", renderer: () => Phase2.renderAttendance("lecturer") },
  26: { title: "Upload Learning Materials", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen26() },
  27: { title: "Manage Learning Materials", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen27() },
  28: { title: "Create Course Announcement", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen28() },
  29: { title: "Class & Exam Information", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen29() },
  30: { title: "Student Academic Overview", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen30() },
  31: { title: "Lecturer Messages", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen31() },
  32: { title: "Lecturer Settings", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen32() },

  // Academic Staff Screens (33 - 46)
  33: { title: "Staff Dashboard", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen33() },
  34: { title: "Staff Profile", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen34() },
  35: { title: "Student Directory", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen35() },
  36: { title: "Student Record Details", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen36() },
  37: { title: "Lecturer Directory", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen37() },
  38: { title: "Course & Dept Management", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen38() },
  39: { title: "Timetable Management", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen39() },
  40: { title: "Examination Management", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen40() },
  41: { title: "Announcement Management", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen41() },
  42: { title: "Calendar Milestone Editor", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen42() },
  43: { title: "Campus Issue Dispatch", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen43() },
  44: { title: "Digital Service Queues", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen44() },
  45: { title: "Reports & Analytics", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen45() },
  46: { title: "Admin Control & Security", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen46() },
  56: { title: "Student Registration", category: "Shared / Auth", renderer: () => SharedScreens.renderScreen56() },
  57: { title: "Create Lecturer Account", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen57() },
  58: { title: "Join Lecture Pulse", category: "Student Flow", renderer: () => StudentScreens.renderScreen58() },
  59: { title: "Lecture Pulse Session", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen59() },
  60: { title: "Student Assignments", category: "Student Flow", renderer: () => StudentScreens.renderScreen60() },
  61: { title: "Lecturer Assignments", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen61() },
  62: { title: "Lost and Found", category: "Student Flow", renderer: () => StudentScreens.renderScreen62() },
  63: { title: "Lost and Found Dispatch", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen63() },
  64: { title: "Course Feedback", category: "Student Flow", renderer: () => StudentScreens.renderScreen64() },
  65: { title: "Evaluation Management", category: "Academic Staff Flow", renderer: () => StaffScreens.renderScreen65() },
  66: { title: "Lecturer Feedback Results", category: "Lecturer Flow", renderer: () => LecturerScreens.renderScreen66() },
  67: { title: "AI Academic Assistant", category: "Student Flow", renderer: () => Phase2.renderAssistant() },
  68: { title: "My Study Plan", category: "Student Flow", renderer: () => Phase2.renderStudyPlan() },
  69: { title: "Campus Intelligence", category: "Academic Staff Flow", renderer: () => Phase2.renderIntelligence() },
  70: { title: "Attendance Reports", category: "Academic Staff Flow", renderer: () => Phase2.renderAttendance("staff") }
};

const App = {
  state: {
    currentScreen: 0,
    currentRole: "student",
    viewMode: "device", // 'device', 'canvas', 'tokens', 'flows'
    activeTimetableDay: "Mon",
    searchFilter: "",
    selectedCourseCode: null,
    me: null,
    allCourses: [],
    busy: false,
    serverError: null,
    loginError: null,
    forcePasswordChange: false,
    selectedStudentId: null,
    signedInUserId: null,
    lastGeneratedCredentials: null
  },

  init: function() {
    this.populateScreenSelect();
    this.render();
    this.loadPublicMeta();
  },

  // ------------------------------------------------------------ data loading
  roleKey: function(role) { return role === "registrar" ? "staff" : role; },

  initials: function(name) {
    return String(name || "?").trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
  },

  // Round initials badge used instead of photos. `cls` sets size/shape/text size.
  avatarHtml: function(user, cls) {
    const text = this.escapeHtml((user && (user.avatarInitials || this.initials(user.name))) || "?");
    return `<div class="${cls || "w-11 h-11 rounded-2xl text-sm"} bg-blue-600 text-white font-bold flex items-center justify-center border-2 border-white/20 shadow-md flex-shrink-0">${text}</div>`;
  },

  courseColors: [
    ["#2563EB", "#EFF6FF"], ["#0D9488", "#F0FDFA"], ["#7C3AED", "#F5F3FF"],
    ["#D97706", "#FFFBEB"], ["#DB2777", "#FDF2F8"], ["#059669", "#ECFDF5"]
  ],

  mapCourse: function(c) {
    const dept = CampusData.departments.find(d => d.id === c.departmentId) || {};
    const pair = this.courseColors[(c.departmentId || 0) % this.courseColors.length];
    const lecturers = c.lecturers || [];
    return {
      ...c,
      departmentCode: dept.code || "",
      department: dept.name || "",
      semesterText: `Year ${c.yearLevel}, Sem ${c.semester}`,
      lecturers,
      lecturer: lecturers.length ? lecturers.join(", ") : "Not assigned yet",
      color: pair[0],
      bgColor: pair[1]
    };
  },

  applyMeta: function(meta) {
    CampusData.departments = meta.departments || [];
    CampusData.programs = meta.programs || [];
    CampusData.university.academicYear = (meta.academicYear || "").replace("/", " - ");
    CampusData.university.currentSemester = meta.semester ? "Semester " + meta.semester : "";
    this.state.allCourses = (meta.courses || []).map(c => this.mapCourse(c));
  },

  // Departments/programs for the registration form (no sign-in needed).
  loadPublicMeta: async function() {
    try {
      this.applyMeta(await Api.get("/meta"));
      this.state.serverError = null;
    } catch (e) {
      this.state.serverError = e.message;
    }
    if ([0, 56].includes(this.state.currentScreen)) this.render();
  },

  loadBootstrap: async function() {
    const data = await Api.get("/bootstrap");
    this.applyMeta(data.meta);
    const me = data.me;
    CampusData.announcements = data.announcements || [];
    CampusData.resources = data.resources || [];
    CampusData.assignments = data.assignments || [];
    CampusData.examinations = data.examinations || [];
    CampusData.lecturerEvaluations = data.lecturerEvaluations || [];
    CampusData.issues = data.issues || [];
    CampusData.notifications = data.notifications || [];
    CampusData.queueServices = data.queueServices || [];
    CampusData.myQueueTicket = data.myQueueTicket || null;
    CampusData.academicWarnings = data.academicWarnings || [];
    CampusData.academicWarningSettings = data.academicWarningSettings || null;
    CampusData.lostFound = data.lostFound || { reports: [], matches: [] };
    CampusData.publishedTimetables = data.timetables || [];
    CampusData.schedules = data.schedules || [];
    CampusData.timetables = { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [] };
    CampusData.lecturerTimetable = [];
    CampusData.schedules.forEach(schedule => {
      const item = {
        course: schedule.course, title: schedule.title, lecturer: schedule.lecturer,
        time: schedule.time, room: schedule.room, status: "Scheduled", color: "blue",
        weekday: schedule.weekday, scheduleId: schedule.id
      };
      if (CampusData.timetables[schedule.weekday]) CampusData.timetables[schedule.weekday].push(item);
      if (me.role === "lecturer") CampusData.lecturerTimetable.push({ ...item, courseId: schedule.courseId });
    });
    const role = this.roleKey(me.role);
    const user = { ...me, role, avatarInitials: this.initials(me.name) };
    this.state.me = user;
    this.state.currentRole = role;
    this.state.signedInUserId = me.id;
    CampusData.users = { student: {}, lecturer: {}, staff: {} };
    CampusData.roster = {};
    CampusData.attendanceStudents = [];
    CampusData.lecturePulse = { studentSession: null, lecturerSession: null, responseSubmitted: false };
    CampusData.lecturePulseHistory = data.lecturePulseHistory || [];

    if (role === "student") {
      user.academicYear = `Year ${me.yearLevel} - Semester ${data.meta.semester}`;
      CampusData.courses = (data.myCourses || []).map(c => this.mapCourse(c));
    } else if (role === "lecturer") {
      CampusData.courses = (data.teaching || []).map(c => ({ ...this.mapCourse(c), students: c.students }));
      CampusData.totalStudents = data.totalStudents || 0;
    } else {
      CampusData.courses = this.state.allCourses;
      CampusData.allStudents = (data.students || []).map(s => ({
        ...s,
        department: s.departmentCode,
        departmentName: s.department,
        year: "Year " + s.yearLevel,
        status: s.status ? s.status.charAt(0).toUpperCase() + s.status.slice(1) : "Active"
      }));
      CampusData.allLecturers = (data.lecturers || []).map(l => ({ ...l, position: l.title }));
      const st = data.stats || {};
      const total = st.students || 0;
      CampusData.analytics = {
        totalStudents: st.students || 0,
        totalLecturers: st.lecturers || 0,
        activeCourses: st.courses || 0,
        totalDepartments: st.departments || 0,
        departmentDistribution: (st.byDepartment || []).map(d => ({
          name: d.name, count: d.count, pct: total ? Math.round((d.count / total) * 100) : 0
        }))
      };
    }
    CampusData.users[role] = user;
  },

  // Re-fetch everything for the signed-in user and redraw (after the registrar changes data).
  reload: async function() {
    try {
      await this.loadBootstrap();
    } catch (e) {
      this.showToast(e.message);
    }
    this.render();
  },

  loadRoster: async function(courseId) {
    this._rosterLoading = this._rosterLoading || {};
    if (this._rosterLoading[courseId] || Array.isArray(CampusData.roster[courseId])) return;
    this._rosterLoading[courseId] = true;
    try {
      const r = await Api.get("/courses/" + encodeURIComponent(courseId) + "/roster");
      CampusData.roster[courseId] = r.students || [];
    } catch (e) {
      CampusData.roster[courseId] = [];
      this.showToast(e.message);
    } finally {
      this._rosterLoading[courseId] = false;
    }
    this.render();
  },

  downloadCampusFile: async function(type, id, filename) {
    try {
      await Api.downloadFile("/files/" + encodeURIComponent(type) + "/" + encodeURIComponent(id), filename);
    } catch (e) {
      this.showToast(e.message || "Download failed.");
    }
  },

  openAnnouncement: function(id) {
    this.state.selectedAnnouncementId = id;
    this.navigateTo(11);
  },

  openResource: function(id) {
    this.state.selectedResourceId = id;
    this.navigateTo(7);
  },

  // Forget everything that belongs to the signed-in person.
  resetData: function() {
    Api.token = null;
    if (this.resetPhase2) this.resetPhase2();
    this.state.me = null;
    this.state.signedInUserId = null;
    this.state.forcePasswordChange = false;
    this.state.lastGeneratedCredentials = null;
    this.state.selectedCourseCode = null;
    CampusData.users = { student: {}, lecturer: {}, staff: {} };
    CampusData.courses = [];
    CampusData.allStudents = [];
    CampusData.allLecturers = [];
    CampusData.roster = {};
    CampusData.announcements = [];
    CampusData.resources = [];
    CampusData.assignments = [];
    CampusData.examinations = [];
    CampusData.lecturerEvaluations = [];
    CampusData.evaluationResults = {};
    CampusData.publishedTimetables = [];
    CampusData.attendanceStudents = [];
    CampusData.lecturePulse = { studentSession: null, lecturerSession: null, responseSubmitted: false };
    CampusData.totalStudents = 0;
    CampusData.analytics = { totalStudents: 0, totalLecturers: 0, activeCourses: 0, totalDepartments: 0, departmentDistribution: [] };
    ["issues", "notifications", "messages", "academicRequests", "queueServices", "academicWarnings"].forEach(k => { CampusData[k] = []; });
    CampusData.myQueueTicket = null;
    CampusData.queueBoard = null;
    CampusData.queueBoardLoading = false;
    CampusData.queueBoardError = null;
    CampusData.academicWarningSettings = null;
    CampusData.lostFound = { reports: [], matches: [] };
  },

  populateScreenSelect: function() {
    const select = document.getElementById("screenPickerSelect");
    if (!select) return;

    let html = "";
    const categories = {
      "Shared & Auth Screens": [0, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56],
      "Student Screens (1 - 18, 58, 60, 62, 64)": [...Array.from({length: 18}, (_, i) => i + 1), 58, 60, 62, 64],
      "Lecturer Screens (19 - 32, 59, 61, 66)": [...Array.from({length: 14}, (_, i) => i + 19), 59, 61, 66],
      "Academic Staff Screens (33 - 46, 63, 65)": [...Array.from({length: 14}, (_, i) => i + 33), 57, 63, 65]
    };

    for (const [catName, screenIds] of Object.entries(categories)) {
      html += `<optgroup label="${catName}">`;
      for (const id of screenIds) {
        if (ScreenCatalog[id]) {
          html += `<option value="${id}">${id}. ${ScreenCatalog[id].title}</option>`;
        }
      }
      html += `</optgroup>`;
    }

    select.innerHTML = html;
    select.value = this.state.currentScreen;
  },

  navigateTo: function(screenId) {
    this.state.currentScreen = parseInt(screenId);
    
    // Auto sync current role based on screen partition
    if (this.state.currentScreen >= 1 && this.state.currentScreen <= 18) {
      this.state.currentRole = "student";
    } else if (this.state.currentScreen >= 19 && this.state.currentScreen <= 32) {
      this.state.currentRole = "lecturer";
    } else if (this.state.currentScreen >= 33 && this.state.currentScreen <= 46) {
      this.state.currentRole = "staff";
    } else if (this.state.currentScreen === 58) {
      this.state.currentRole = "student";
    } else if (this.state.currentScreen === 59) {
      this.state.currentRole = "lecturer";
    } else if (this.state.currentScreen === 60) {
      this.state.currentRole = "student";
    } else if (this.state.currentScreen === 61) {
      this.state.currentRole = "lecturer";
    } else if (this.state.currentScreen === 62) {
      this.state.currentRole = "student";
    } else if (this.state.currentScreen === 63) {
      this.state.currentRole = "staff";
    } else if (this.state.currentScreen === 64) {
      this.state.currentRole = "student";
    } else if (this.state.currentScreen === 65) {
      this.state.currentRole = "staff";
    } else if (this.state.currentScreen === 66) {
      this.state.currentRole = "lecturer";
    } else if (this.state.currentScreen === 67 || this.state.currentScreen === 68) {
      this.state.currentRole = "student";
    } else if (this.state.currentScreen === 69 || this.state.currentScreen === 70) {
      this.state.currentRole = "staff";
    }
    if (this.state.currentScreen !== 58 && this.p2 && this.p2.scan && this.p2.scan.active) this.stopQrScan(false);

    const select = document.getElementById("screenPickerSelect");
    if (select) select.value = this.state.currentScreen;

    this.render();
  },

  navigateToRoleDashboard: function() {
    if (this.state.currentRole === "student") {
      this.navigateTo(1);
    } else if (this.state.currentRole === "lecturer") {
      this.navigateTo(19);
    } else {
      this.navigateTo(33);
    }
  },

  navigateToCourse: function(courseCode) {
    this.state.selectedCourseCode = courseCode;
    this.navigateTo(5);
  },

  setTimetableDay: function(day) {
    this.state.activeTimetableDay = day;
    this.render();
  },

  setRole: function(role) {
    this.state.currentRole = role;
    this.navigateToRoleDashboard();
  },

  escapeHtml: function(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[character]);
  },

  setBusy: function(button, busy, label) {
    this.state.busy = busy;
    if (!button) return;
    button.disabled = busy;
    if (label !== undefined) button.dataset.label = button.dataset.label || button.textContent;
    button.textContent = busy ? (label || "Please wait...") : (button.dataset.label || button.textContent);
  },

  strongPasswordProblem: function(p) {
    if (p.length < 8 || !/[A-Z]/.test(p) || !/[a-z]/.test(p) || !/[0-9]/.test(p) || !/[^A-Za-z0-9]/.test(p)) {
      return "Use 8+ characters with uppercase, lowercase, a number, and a symbol";
    }
    return null;
  },

  saveServerAddress: function() {
    const input = document.getElementById("serverAddress");
    if (!input) return;
    Api.setBase(input.value);
    this.showToast("Server address saved");
    this.state.serverError = null;
    this.loadPublicMeta();
  },

  // ----------------------------------------------------------- registration
  onRegistrationDepartmentChange: function() {
    const dept = document.getElementById("registrationDepartment");
    const prog = document.getElementById("registrationProgram");
    if (!dept || !prog) return;
    const options = CampusData.programs.filter(p => String(p.departmentId) === dept.value);
    prog.innerHTML = options.length
      ? options.map(p => `<option value="${p.id}">${this.escapeHtml(p.name)}</option>`).join("")
      : `<option value="">No programs in this department yet</option>`;
  },

  submitStudentRegistration: async function(event) {
    event.preventDefault();
    if (this.state.busy) return;
    const val = id => (document.getElementById(id)?.value || "").trim();
    const password = document.getElementById("registrationPassword").value;
    const confirm = document.getElementById("registrationConfirm").value;
    const problem = this.strongPasswordProblem(password);
    if (problem) return this.showToast(problem);
    if (password !== confirm) return this.showToast("The two passwords do not match");
    if (!val("registrationProgram")) return this.showToast("Choose a department that has a program");

    const button = event.target.querySelector("button[type=submit]");
    this.setBusy(button, true, "Creating account...");
    try {
      const res = await Api.post("/auth/register", {
        fullName: val("registrationName"),
        personalEmail: val("registrationEmail").toLowerCase(),
        phone: val("registrationPhone"),
        departmentId: parseInt(val("registrationDepartment")),
        programId: parseInt(val("registrationProgram")),
        password
      });
      Api.token = res.token;
      this.state.pendingUser = res.user;
      this.state.lastGeneratedCredentials = { role: "student", id: res.user.id, email: res.user.email, name: res.user.name };
      this.render();
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  // Called from the "registration complete" card.
  continueAfterRegistration: async function() {
    try {
      await this.loadBootstrap();
      this.state.lastGeneratedCredentials = null;
      this.state.pendingUser = null;
      this.showToast(`Welcome ${this.state.me.name}`);
      this.navigateToRoleDashboard();
    } catch (e) {
      this.showToast(e.message);
    }
  },

  // ------------------------------------------------------------------ login
  handleLogin: async function(event) {
    if (event) event.preventDefault();
    if (this.state.busy) return;
    const identifier = (document.getElementById("loginUsername")?.value || "").trim();
    const password = document.getElementById("loginPassword")?.value || "";
    const button = event && event.target.querySelector("button[type=submit]");
    this.setBusy(button, true, "Signing in...");
    try {
      const res = await Api.post("/auth/login", { identifier, password });
      Api.token = res.token;
      await this.loadBootstrap();
      this.state.loginError = null;
      this.showToast(`Welcome ${this.state.me.name}`);
      if (res.user.mustChangePassword) {
        this.state.forcePasswordChange = true;
        this.navigateTo(50);
      } else {
        this.navigateToRoleDashboard();
      }
    } catch (e) {
      Api.token = null;
      if (e.status === 0 || e.status >= 500) {
        this.showToast(e.message);
      } else {
        this.state.loginError = e.message;
        this.navigateTo(51);
      }
    } finally {
      this.setBusy(button, false);
    }
  },

  // Used by the forced "set a new password" screen and the Settings screens.
  changePassword: async function(event) {
    if (event) event.preventDefault();
    if (this.state.busy) return;
    if (!Api.token) return this.showToast("Sign in first");
    const current = document.getElementById("currentLecturerPassword").value;
    const next = document.getElementById("newLecturerPassword").value;
    const confirm = document.getElementById("confirmLecturerPassword").value;
    const problem = this.strongPasswordProblem(next);
    if (problem) return this.showToast(problem);
    if (next !== confirm) return this.showToast("New passwords do not match");
    if (next === current) return this.showToast("Choose a password different from your current one");
    const button = event && event.target.querySelector("button[type=submit]");
    this.setBusy(button, true, "Saving...");
    try {
      await Api.post("/me/password", { currentPassword: current, newPassword: next });
      this.showToast("Password changed successfully");
      const forced = this.state.forcePasswordChange;
      this.state.forcePasswordChange = false;
      if (this.state.me) this.state.me.mustChangePassword = false;
      if (forced) this.navigateToRoleDashboard();
      else this.navigateTo({ student: 18, lecturer: 32, staff: 46 }[this.state.currentRole] || 0);
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  handleLogout: function() {
    this.resetData();
    this.showToast("Signed out securely");
    this.navigateTo(0);
  },

  togglePasswordVisibility: function(inputId, iconId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
  },

  showToast: function(message) {
    const toast = document.createElement("div");
    toast.className = "toast-notice";
    toast.innerHTML = `
      <div class="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
      </div>
      <span class="text-xs font-semibold">${this.escapeHtml(message)}</span>
    `;

    const container = document.getElementById("phoneFrameContainer") || document.body;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },

  startLecturePulse: async function() {
    const courseId = parseInt(document.getElementById("pulseCourseId")?.value || "", 10);
    if (!courseId) return this.showToast("Choose a course first.");
    const button = document.getElementById("pulseStartButton");
    this.setBusy(button, true, "Starting session...");
    try {
      const session = await Api.post("/lecture-pulse/sessions", { courseId });
      CampusData.lecturePulse.lecturerSessionId = session.sessionId;
      CampusData.lecturePulse.lecturerSession = null;
      if (!await this.loadLecturePulseSession(session.sessionId, false)) return;
      this.navigateTo(59);
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  loadLecturePulseSession: async function(sessionId, redraw) {
    if (this._lecturePulseLoading) return false;
    this._lecturePulseLoading = true;
    try {
      const result = await Api.get("/lecture-pulse/sessions/" + encodeURIComponent(sessionId));
      CampusData.lecturePulse.lecturerSessionId = result.sessionId;
      CampusData.lecturePulse.lecturerSession = result;
      if (redraw) this.render();
      return true;
    } catch (e) {
      this.showToast(e.message);
      return false;
    } finally {
      this._lecturePulseLoading = false;
    }
  },

  refreshLecturePulse: function() {
    const id = CampusData.lecturePulse.lecturerSessionId;
    if (id) this.loadLecturePulseSession(id, true);
  },

  syncLecturePulsePolling: function() {
    const session = CampusData.lecturePulse && CampusData.lecturePulse.lecturerSession;
    const shouldPoll = this.state.currentScreen === 59 && session && session.status === "active";
    if (shouldPoll && !this._lecturePulseTimer) {
      this._lecturePulseTimer = setInterval(() => {
        const current = CampusData.lecturePulse && CampusData.lecturePulse.lecturerSession;
        if (this.state.currentScreen === 59 && current && current.status === "active") {
          this.refreshLecturePulse();
        }
      }, 5000);
    } else if (!shouldPoll && this._lecturePulseTimer) {
      clearInterval(this._lecturePulseTimer);
      this._lecturePulseTimer = null;
    }
  },

  closeLecturePulse: async function() {
    const pulse = CampusData.lecturePulse;
    const session = pulse.lecturerSession;
    if (!session) return;
    const button = document.getElementById("pulseCloseButton");
    this.setBusy(button, true, "Ending...");
    try {
      await Api.post("/lecture-pulse/sessions/" + encodeURIComponent(session.sessionId) + "/close", {});
      if (!await this.loadLecturePulseSession(session.sessionId, false)) return;
      this.render();
      this.showToast("Lecture Pulse session closed");
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  startAnotherLecturePulse: async function() {
    try {
      const result = await Api.get("/lecture-pulse/history");
      CampusData.lecturePulseHistory = result.sessions || [];
      CampusData.lecturePulse.lecturerSession = null;
      CampusData.lecturePulse.lecturerSessionId = null;
      this.render();
    } catch (e) {
      this.showToast(e.message);
    }
  },

  joinLecturePulse: async function(event) {
    if (event) event.preventDefault();
    const code = (document.getElementById("pulseJoinCode")?.value || "").trim().toUpperCase();
    const button = document.getElementById("pulseJoinButton");
    this.setBusy(button, true, "Checking code...");
    try {
      const session = await Api.post("/lecture-pulse/join", { code });
      CampusData.lecturePulse.studentSession = session;
      CampusData.lecturePulse.responseSubmitted = session.alreadyResponded;
      this.render();
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  submitLecturePulseResponse: async function(confidence) {
    const session = CampusData.lecturePulse.studentSession;
    if (!session) return;
    try {
      await Api.post("/lecture-pulse/sessions/" + encodeURIComponent(session.sessionId) + "/response", { confidence });
      CampusData.lecturePulse.responseSubmitted = true;
      this.render();
      this.showToast("Your response was recorded");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  submitLecturerEvaluation: async function(event, evaluationId) {
    if (event) event.preventDefault();
    const form = document.getElementById("evaluationForm" + evaluationId);
    if (!form) return;
    const ratings = {};
    ["lessonClarity", "communication", "learningMaterials", "engagement"].forEach(key => {
      ratings[key] = Number(form.elements[key].value);
    });
    const button = form.querySelector("button[type=submit]");
    this.setBusy(button, true, "Submitting anonymously...");
    try {
      await Api.post("/evaluations/" + encodeURIComponent(evaluationId) + "/responses", {
        ...ratings, comment: form.elements.comment.value.trim()
      });
      await this.reload();
      this.render();
      this.showToast("Anonymous feedback submitted");
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  createLecturerEvaluation: async function(event) {
    if (event) event.preventDefault();
    const form = document.getElementById("evaluationCreateForm");
    if (!form) return;
    const fields = form.elements;
    const button = form.querySelector("button[type=submit]");
    this.setBusy(button, true, "Publishing...");
    try {
      await Api.post("/evaluations", {
        courseId: Number(fields.courseId.value), title: fields.title.value.trim(),
        opensAt: fields.opensAt.value, closesAt: fields.closesAt.value
      });
      await this.reload();
      this.render();
      this.showToast("Course evaluation published and enrolled students notified");
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  setLecturerEvaluationStatus: async function(evaluationId, status) {
    try {
      await Api.request("PUT", "/evaluations/" + encodeURIComponent(evaluationId), { status });
      await this.reload();
      this.showToast("Evaluation status updated");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  loadLecturerEvaluationResults: async function(evaluationId) {
    try {
      const response = await Api.get("/evaluations/" + encodeURIComponent(evaluationId) + "/results");
      CampusData.evaluationResults = CampusData.evaluationResults || {};
      CampusData.evaluationResults[evaluationId] = response.results;
      this.render();
    } catch (e) {
      this.showToast(e.message);
    }
  },

  // Interactive Issue Submission
  submitCampusIssue: async function(event) {
    if (event) event.preventDefault();
    const form = document.getElementById("issueReportForm");
    const button = form && form.querySelector("button[type=submit]");
    this.setBusy(button, true, "Submitting...");
    try {
      const result = await Api.post("/issues", {
        category: document.getElementById("issueCategory").value,
        title: document.getElementById("issueTitle").value.trim(),
        location: document.getElementById("issueLocation").value.trim(),
        description: document.getElementById("issueDesc").value.trim()
      });
      this.showToast("Issue ticket " + result.ticketCode + " submitted");
      this.navigateTo(14);
      await this.reload();
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  updateCampusIssue: async function(issueId) {
    const status = document.getElementById("issueStatus" + issueId)?.value || "";
    const note = document.getElementById("issueNote" + issueId)?.value.trim() || "";
    try {
      await Api.request("PUT", "/issues/" + encodeURIComponent(issueId), { status, note });
      this.showToast("Issue ticket updated");
      await this.reload();
    } catch (e) {
      this.showToast(e.message);
    }
  },

  markNotificationRead: async function(notificationId) {
    try {
      await Api.post("/notifications/" + encodeURIComponent(notificationId) + "/read", {});
      const notification = (CampusData.notifications || []).find(n => String(n.id) === String(notificationId));
      if (notification) notification.read = true;
      this.render();
    } catch (e) {
      this.showToast(e.message);
    }
  },

  joinServiceQueue: async function(serviceId) {
    try {
      const result = await Api.post("/queues/tickets", { serviceId });
      await this.reload();
      this.showToast("Queue ticket " + result.ticketCode + " created");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  cancelQueueTicket: async function(ticketId) {
    try {
      await Api.post("/queues/tickets/" + encodeURIComponent(ticketId) + "/cancel", {});
      await this.reload();
      this.showToast("Queue ticket cancelled");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  runAcademicWarningScan: async function() {
    try {
      const result = await Api.post("/academic-warnings/scan", {});
      await this.reload();
      this.showToast("Scan complete · " + result.created + " new warnings, " + result.refreshed + " updated");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  saveAcademicWarningSettings: async function(event) {
    if (event) event.preventDefault();
    try {
      const settings = await Api.request("PUT", "/academic-warnings/settings", {
        maxAbsences: Number(document.getElementById("warningMaxAbsences").value),
        maxMissingAssignments: Number(document.getElementById("warningMaxMissing").value),
        minAverageGrade: Number(document.getElementById("warningMinGrade").value)
      });
      CampusData.academicWarningSettings = settings.settings;
      this.showToast("Academic warning criteria saved");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  updateAcademicWarning: async function(warningId) {
    const status = document.getElementById("warningStatus" + warningId)?.value || "";
    const note = document.getElementById("warningNote" + warningId)?.value.trim() || "";
    try {
      await Api.post("/academic-warnings/" + encodeURIComponent(warningId) + "/follow-up", { status, note });
      await this.reload();
      this.showToast("Academic follow-up recorded");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  submitLostFoundReport: async function(event) {
    if (event) event.preventDefault();
    const form = document.getElementById("lostFoundForm");
    const button = form && form.querySelector("button[type=submit]");
    this.setBusy(button, true, "Submitting...");
    try {
      const data = new FormData(form);
      const result = await Api.upload("/lost-found/reports", data);
      await this.reload();
      this.showToast("Report " + result.reportCode + " saved");
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  claimLostFoundMatch: async function(matchId) {
    const note = document.getElementById("lostFoundClaim" + matchId)?.value.trim() || "";
    if (note.length < 10) return this.showToast("Add identifying details known only to the owner.");
    try {
      await Api.post("/lost-found/matches/" + encodeURIComponent(matchId) + "/claim", { ownershipDetails: note });
      await this.reload();
      this.showToast("Claim sent privately to staff for ownership review");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  reviewLostFoundMatch: async function(matchId) {
    const status = document.getElementById("lostFoundReviewStatus" + matchId)?.value || "";
    const note = document.getElementById("lostFoundReviewNote" + matchId)?.value.trim() || "";
    if (note.length < 2) return this.showToast("Add a short verification or handover note.");
    try {
      await Api.request("PUT", "/lost-found/matches/" + encodeURIComponent(matchId) + "/review", { status, note });
      await this.reload();
      this.showToast("Lost-and-found review recorded");
    } catch (e) {
      this.showToast(e.message);
    }
  },

  handlePostAnnouncement: function(event) {
    if (event) event.preventDefault();
    this.showToast("Course Announcement broadcasted to students!");
    this.navigateTo(55);
  },

  handleUploadMaterial: function(event) {
    if (event) event.preventDefault();
    this.showToast("Learning Material published successfully!");
    this.navigateTo(55);
  },

  approveRequest: function(index) {
    if (CampusData.academicRequests[index]) {
      CampusData.academicRequests[index].status = "Approved";
      this.showToast("Request #" + CampusData.academicRequests[index].id + " Approved!");
      this.render();
    }
  },

  rejectRequest: function(index) {
    if (CampusData.academicRequests[index]) {
      CampusData.academicRequests[index].status = "Rejected";
      this.showToast("Request #" + CampusData.academicRequests[index].id + " Rejected");
      this.render();
    }
  },

  sendMessage: function() {
    this.showToast("Messaging is not available yet.");
  },

  filterGlobalSearch: function(keyword) {
    this.state.searchFilter = keyword.toLowerCase();
    const box = document.getElementById("searchResults");
    if (box) box.innerHTML = SharedScreens.searchResultsHtml(this.state.searchFilter);
  },

  // Bottom Navigation Generator
  renderBottomNav: function() {
    // Hide bottom nav on splash, onboarding, login, error, reset, and confirmation states
    const noNavScreens = [0, 47, 48, 49, 50, 51, 54, 55, 56, 57];
    if (noNavScreens.includes(this.state.currentScreen)) {
      return "";
    }

    const cur = this.state.currentScreen;
    const role = this.state.currentRole;

    if (role === "student") {
      return `
        <div class="bottom-nav">
          <button onclick="App.navigateTo(1)" class="nav-item ${cur === 1 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            </div>
            <span>Home</span>
          </button>

          <button onclick="App.navigateTo(3)" class="nav-item ${cur === 3 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <span>Timetable</span>
          </button>

          <button onclick="App.navigateTo(4)" class="nav-item ${[4, 5, 6, 7].includes(cur) ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
            </div>
            <span>Courses</span>
          </button>

          <button onclick="App.navigateTo(15)" class="nav-item ${cur === 15 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
            </div>
            <span>Alerts</span>
          </button>

          <button onclick="App.navigateTo(2)" class="nav-item ${cur === 2 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            </div>
            <span>Profile</span>
          </button>
        </div>
      `;
    } else if (role === "lecturer") {
      return `
        <div class="bottom-nav">
          <button onclick="App.navigateTo(19)" class="nav-item ${cur === 19 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            </div>
            <span>Dashboard</span>
          </button>

          <button onclick="App.navigateTo(22)" class="nav-item ${[22, 23, 26, 27].includes(cur) ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
            </div>
            <span>Courses</span>
          </button>

          <button onclick="App.navigateTo(24)" class="nav-item ${[24, 25].includes(cur) ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
            </div>
            <span>Attendance</span>
          </button>

          <button onclick="App.navigateTo(31)" class="nav-item ${cur === 31 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
            </div>
            <span>Messages</span>
          </button>

          <button onclick="App.navigateTo(20)" class="nav-item ${cur === 20 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            </div>
            <span>Profile</span>
          </button>
        </div>
      `;
    } else {
      // Academic Staff
      return `
        <div class="bottom-nav">
          <button onclick="App.navigateTo(33)" class="nav-item ${cur === 33 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            </div>
            <span>Executive</span>
          </button>

          <button onclick="App.navigateTo(35)" class="nav-item ${[35, 36, 37].includes(cur) ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            </div>
            <span>Directory</span>
          </button>

          <button onclick="App.navigateTo(39)" class="nav-item ${[38, 39, 40, 41, 42, 43, 44].includes(cur) ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            </div>
            <span>Operations</span>
          </button>

          <button onclick="App.navigateTo(45)" class="nav-item ${[45, 69, 70].includes(cur) ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"/></svg>
            </div>
            <span>Reports</span>
          </button>

          <button onclick="App.navigateTo(34)" class="nav-item ${cur === 34 ? 'active' : ''}">
            <div class="nav-icon-wrapper">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            </div>
            <span>Profile</span>
          </button>
        </div>
      `;
    }
  },

  // Master Render Engine
  render: function() {
    const mainContainer = document.getElementById("mainAppContainer");
    if (!mainContainer) return;

    this.renderDeviceView(mainContainer);
    this.syncLecturePulsePolling();
  },

  renderDeviceView: function(container) {
    const curId = this.state.currentScreen;
    const screenMeta = ScreenCatalog[curId] || ScreenCatalog[0];
    const isDarkHeader = [0, 1, 2, 19, 20, 23, 33, 34, 47].includes(curId);

    const appMode = document.body.classList.contains("app-mode");

    container.innerHTML = `
      <div class="${appMode ? 'app-root' : 'flex flex-col items-center justify-center p-4 min-h-[calc(100vh-80px)]'}">
        ${appMode ? '' : `<div class="mb-3 flex items-center gap-3 bg-slate-800/90 px-4 py-2 rounded-2xl border border-slate-700 shadow-md">
          <span class="text-xs font-mono font-bold text-blue-400 bg-blue-900/50 px-2 py-0.5 rounded">Screen #${curId}</span>
          <span class="text-xs font-bold text-white">${screenMeta.title}</span>
          <span class="text-[11px] text-slate-400 bg-slate-700 px-2 py-0.5 rounded-full">${screenMeta.category}</span>
        </div>`}

        <div id="phoneFrameContainer" class="iphone-frame">
          ${appMode ? '' : `<div class="dynamic-island"><span class="island-camera"></span><span class="island-sensor"></span></div>
          <div class="ios-status-bar ${isDarkHeader ? 'light-text' : 'dark-text'}"><span>9:41</span></div>`}

          <div class="screen-viewport">
            ${screenMeta.renderer()}
          </div>

          ${this.renderBottomNav()}

          ${appMode ? '' : `<div class="home-indicator-bar"><div class="home-indicator-pill"></div></div>`}
        </div>
      </div>
    `;
  }
};

window.App = App;
document.addEventListener("DOMContentLoaded", () => App.init());
