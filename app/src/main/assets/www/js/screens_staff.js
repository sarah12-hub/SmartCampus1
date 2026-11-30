// ==========================================================================
// Smart Campus - Registrar / Academic Staff Screens (33-46, 57)
// All data comes from the MySQL-backed API (CampusData is filled by App.reload()).
// ==========================================================================

const StaffScreens = {
  ui: { studentSearch: "", studentDept: "", lecturerDept: "", assignFor: null, createDept: "", busy: false, announcementAudience: "campus", announcementTarget: "", scheduleFeedback: null },

  // ----------------------------------------------------------- helpers
  esc: function(v) { return App.escapeHtml(v == null ? "" : v); },

  header: function(title, backTo, right) {
    return `
      <div class="screen-header">
        <div class="flex items-center gap-2">
          <button onclick="App.navigateTo(${backTo})" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <h1 class="text-sm font-bold text-slate-900">${this.esc(title)}</h1>
        </div>
        ${right || ""}
      </div>`;
  },

  empty: function(title, text) {
    return `
      <div class="campus-card p-6 text-center">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-4l-2 3h-4l-2-3H4"/></svg>
        </div>
        <h4 class="text-xs font-bold text-slate-700">${this.esc(title)}</h4>
        <p class="text-[11px] text-slate-500 mt-1">${this.esc(text)}</p>
      </div>`;
  },

  notAvailable: function(title, backTo, what) {
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header(title, backTo)}
        <div class="p-4">${this.empty("Nothing here yet", what)}</div>
      </div>`;
  },

  deptOptions: function(selected, withAll) {
    const opts = CampusData.departments.map(d =>
      `<option value="${d.id}" ${String(selected) === String(d.id) ? "selected" : ""}>${this.esc(d.name)}</option>`).join("");
    return (withAll ? `<option value="">All departments</option>` : "") + opts;
  },

  courseChecks: function(deptId, checkedCodes, name) {
    const list = CampusData.courses.filter(c => String(c.departmentId) === String(deptId));
    if (!list.length) return `<p class="text-[11px] text-slate-400">This department has no courses yet. Add courses in Course & Department Management.</p>`;
    const checked = new Set(checkedCodes || []);
    return list.map(c => `
      <label class="flex items-start gap-2 text-[11px] text-slate-700 py-1">
        <input type="checkbox" name="${name}" value="${c.id}" ${checked.has(c.code) ? "checked" : ""} class="mt-0.5 rounded text-blue-600">
        <span><b>${this.esc(c.code)}</b> — ${this.esc(c.title)}</span>
      </label>`).join("");
  },

  credentialsCard: function(c) {
    if (!c) return "";
    return `
      <div class="campus-card p-4 border-emerald-300 bg-emerald-50 space-y-1.5">
        <h3 class="text-xs font-bold text-emerald-800">Credentials for ${this.esc(c.name || c.id)}</h3>
        <p class="text-[11px] text-emerald-900">Share these once. The user must change the password at first sign-in.</p>
        <div class="text-[11px] font-mono text-slate-800 space-y-0.5">
          <div>ID: <b>${this.esc(c.id)}</b></div>
          <div>Email: <b>${this.esc(c.email)}</b></div>
          <div>Temporary password: <b>${this.esc(c.password)}</b></div>
        </div>
        <button onclick="App.state.lastGeneratedCredentials=null;App.render()" class="text-[11px] font-semibold text-emerald-700">Dismiss</button>
      </div>`;
  },

  // Run an API call with busy-state + error toast; returns result or null.
  run: async function(fn) {
    if (this.ui.busy) return null;
    this.ui.busy = true;
    try { return await fn(); }
    catch (e) { App.showToast((e && e.message) || "Something went wrong."); return null; }
    finally { this.ui.busy = false; }
  },

  val: function(id) { const el = document.getElementById(id); return el ? el.value.trim() : ""; },

  // ----------------------------------------------------------- handlers
  submitLecturer: async function(event) {
    event.preventDefault();
    const courseIds = Array.from(document.querySelectorAll("input[name=lecCourse]:checked")).map(i => parseInt(i.value));
    const body = {
      fullName: this.val("lecturerName"), personalEmail: this.val("lecturerEmail"), phone: this.val("lecturerPhone"),
      title: this.val("lecturerTitle"), departmentId: parseInt(this.val("lecturerDepartment")) || 0, courseIds
    };
    const btn = document.getElementById("lecturerSubmit");
    if (btn) btn.disabled = true;
    const res = await this.run(() => Api.post("/lecturers", body));
    if (btn) btn.disabled = false;
    if (!res) return;
    App.state.lastGeneratedCredentials = res.credentials;
    this.ui.createDept = "";
    App.showToast("Lecturer record created");
    await App.reload();
  },

  onCreateDeptChange: function(value) {
    this.ui.createDept = value;
    const box = document.getElementById("lecturerCourses");
    if (box) box.innerHTML = this.courseChecks(value, [], "lecCourse");
  },

  resetPassword: async function(id) {
    if (!confirm("Issue a new temporary password for " + id + "?")) return;
    const res = await this.run(() => Api.post("/users/" + encodeURIComponent(id) + "/reset-password"));
    if (!res) return;
    App.state.lastGeneratedCredentials = res.credentials;
    App.showToast("New temporary password issued");
    App.render();
  },

  toggleAssign: function(id) { this.ui.assignFor = this.ui.assignFor === id ? null : id; App.render(); },

  saveAssign: async function(id) {
    const courseIds = Array.from(document.querySelectorAll("input[name=assignCourse]:checked")).map(i => parseInt(i.value));
    const res = await this.run(() => Api.put("/lecturers/" + encodeURIComponent(id) + "/courses", { courseIds }));
    if (!res) return;
    this.ui.assignFor = null;
    App.showToast("Courses updated");
    await App.reload();
  },

  addDepartment: async function(event) {
    event.preventDefault();
    const res = await this.run(() => Api.post("/departments", {
      code: this.val("deptCode"), name: this.val("deptName"), faculty: this.val("deptFaculty") }));
    if (!res) return;
    App.showToast("Department added");
    await App.reload();
  },

  addProgram: async function(event) {
    event.preventDefault();
    const res = await this.run(() => Api.post("/programs", {
      departmentId: parseInt(this.val("progDept")) || 0, name: this.val("progName"), durationYears: parseInt(this.val("progYears")) || 0 }));
    if (!res) return;
    App.showToast("Program added");
    await App.reload();
  },

  addCourse: async function(event) {
    event.preventDefault();
    const res = await this.run(() => Api.post("/courses", {
      code: this.val("courseCode"), title: this.val("courseTitle"), departmentId: parseInt(this.val("courseDept")) || 0,
      credits: parseInt(this.val("courseCredits")) || 0, yearLevel: parseInt(this.val("courseYear")) || 0,
      semester: parseInt(this.val("courseSemester")) || 0, description: this.val("courseDesc") }));
    if (!res) return;
    App.showToast("Course added");
    await App.reload();
  },

  publishTimetable: async function(event) {
    event.preventDefault();
    const file = document.getElementById("timetableFile").files[0];
    if (!file) return App.showToast("Choose a timetable file.");
    const form = new FormData();
    form.append("title", this.val("timetableTitle"));
    form.append("departmentId", this.val("timetableDepartment"));
    form.append("academicYear", this.val("timetableYear"));
    form.append("semester", this.val("timetableSemester"));
    form.append("file", file);
    const button = document.getElementById("timetableSubmit");
    App.setBusy(button, true, "Uploading...");
    const res = await this.run(() => Api.upload("/timetables", form));
    App.setBusy(button, false);
    if (!res) return;
    App.showToast("Timetable published");
    await App.reload();
  },

  scheduleLecturerOptions: function(courseId, selectedId) {
    const course = (CampusData.courses || []).find(c => String(c.id) === String(courseId));
    const lecturers = (CampusData.allLecturers || []).filter(l => course && (l.courses || []).includes(course.code));
    const select = document.getElementById("scheduleLecturer");
    if (!select) return;
    select.innerHTML = lecturers.length
      ? lecturers.map(l => `<option value="${this.esc(l.userId || l.id)}" ${String(l.userId || l.id) === String(selectedId || "") ? "selected" : ""}>${this.esc(l.name)} (${this.esc(l.id)})</option>`).join("")
      : `<option value="">No lecturer assigned to this course</option>`;
    const submit = document.getElementById("scheduleSubmit");
    if (submit) submit.disabled = lecturers.length === 0;
  },

  applyScheduleSuggestion: function(weekday, startsAt, endsAt) {
    const day = document.getElementById("scheduleWeekday");
    const start = document.getElementById("scheduleStart");
    const end = document.getElementById("scheduleEnd");
    if (day) day.value = weekday;
    if (start) start.value = startsAt;
    if (end) end.value = endsAt;
    this.ui.scheduleFeedback = null;
    App.render();
  },

  publishSchedule: async function(event) {
    event.preventDefault();
    const button = document.getElementById("scheduleSubmit");
    this.ui.scheduleFeedback = null;
    App.setBusy(button, true, "Checking schedule...");
    try {
      await Api.post("/schedules", {
        courseId: parseInt(this.val("scheduleCourse"), 10),
        lecturerId: parseInt(this.val("scheduleLecturer"), 10),
        weekday: this.val("scheduleWeekday"),
        startsAt: this.val("scheduleStart"),
        endsAt: this.val("scheduleEnd"),
        classroom: this.val("scheduleRoom"),
        academicYear: this.val("scheduleYear"),
        semester: parseInt(this.val("scheduleSemester"), 10)
      });
      this.ui.scheduleFeedback = null;
      App.showToast("Lecture schedule published");
      await App.reload();
    } catch (e) {
      this.ui.scheduleFeedback = e.data && e.data.conflicts
        ? { conflicts: e.data.conflicts, alternatives: e.data.alternatives || [] }
        : { message: e.message };
      App.showToast(e.message);
      App.render();
    } finally {
      App.setBusy(button, false);
    }
  },

  publishAnnouncement: async function(event) {
    event.preventDefault();
    const audienceType = this.ui.announcementAudience;
    const target = this.val("staffAnnouncementTarget");
    const body = {
      audienceType,
      title: this.val("staffAnnouncementTitle"),
      content: this.val("staffAnnouncementContent")
    };
    if (audienceType === "faculty") body.faculty = target;
    if (audienceType === "department") body.departmentId = parseInt(target, 10);
    if (audienceType === "course") body.courseId = parseInt(target, 10);
    const button = document.getElementById("staffAnnouncementSubmit");
    App.setBusy(button, true, "Publishing...");
    const res = await this.run(() => Api.post("/announcements", body));
    App.setBusy(button, false);
    if (!res) return;
    App.showToast("Announcement published");
    this.ui.announcementAudience = "campus";
    this.ui.announcementTarget = "";
    await App.reload();
  },

  setAnnouncementAudience: function(value) {
    this.ui.announcementAudience = value;
    this.ui.announcementTarget = "";
    App.render();
  },

  setAnnouncementTarget: function(value) {
    this.ui.announcementTarget = value;
  },

  announcementTargetOptions: function(audience) {
    if (audience === "faculty") {
      const faculties = [...new Set(CampusData.departments.map(d => d.faculty).filter(Boolean))].sort();
      return faculties.map(f => `<option value="${this.esc(f)}" ${f === this.ui.announcementTarget ? "selected" : ""}>${this.esc(f)}</option>`).join("");
    }
    if (audience === "department") {
      return CampusData.departments.map(d => `<option value="${d.id}" ${String(d.id) === this.ui.announcementTarget ? "selected" : ""}>${this.esc(d.name)}</option>`).join("");
    }
    if (audience === "course") {
      return CampusData.courses.map(c => `<option value="${c.id}" ${String(c.id) === this.ui.announcementTarget ? "selected" : ""}>${this.esc(c.code)}: ${this.esc(c.title)}</option>`).join("");
    }
    return "";
  },

  setStudentSearch: function(v) { this.ui.studentSearch = v; App.render(); },
  setStudentDept: function(v) { this.ui.studentDept = v; App.render(); },
  openStudent: function(id) { App.state.selectedStudentId = id; App.navigateTo(36); },

  // ----------------------------------------------------------- 33 Dashboard
  renderScreen33: function() {
    const staff = CampusData.users.staff || {};
    const a = CampusData.analytics || {};
    const tile = (label, val, cls) => `
      <div class="${cls || ""}">
        <span class="text-[10px] text-blue-200 block uppercase font-medium">${label}</span>
        <span class="text-sm font-extrabold text-white">${this.esc(val == null ? 0 : val)}</span>
      </div>`;
    const btn = (to, label, color) => `
      <button onclick="App.navigateTo(${to})" class="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center">
        <div class="w-10 h-10 rounded-xl bg-${color}-50 text-${color}-600 flex items-center justify-center mb-1 text-sm font-bold">${label[0]}</div>
        <span class="text-[11px] font-semibold text-slate-700">${label}</span>
      </button>`;
    const link = (to, label) => `
      <button onclick="App.navigateTo(${to})" class="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-left hover:border-blue-300">
        <span class="text-xs font-semibold text-slate-800">${label}</span><span class="text-xs text-blue-600">→</span>
      </button>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="bg-gradient-to-r from-[#071120] to-[#1E3A8A] text-white p-5 pt-3 rounded-b-3xl shadow-lg">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-3">
              ${App.avatarHtml(staff, "w-11 h-11 rounded-2xl text-sm")}
              <div>
                <p class="text-[10px] text-blue-200 uppercase font-semibold tracking-wider">Office of the Academic Registrar</p>
                <h1 class="text-base font-bold text-white">${this.esc(staff.name)}</h1>
              </div>
            </div>
            <button onclick="App.navigateTo(46)" class="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white text-xs">⚙</button>
          </div>
          <div class="grid grid-cols-4 gap-2 bg-white/10 rounded-2xl p-3 border border-white/10 text-center">
            ${tile("Students", a.totalStudents)}${tile("Lecturers", a.totalLecturers, "border-l border-white/15")}
            ${tile("Courses", a.activeCourses, "border-l border-white/15")}${tile("Depts", a.totalDepartments, "border-l border-white/15")}
          </div>
        </div>
        <div class="p-4 space-y-4">
          <div class="grid grid-cols-4 gap-2 text-center">
            ${btn(35, "Students", "blue")}${btn(37, "Lecturers", "purple")}${btn(38, "Courses", "emerald")}${btn(45, "Reports", "amber")}
          </div>
          <div class="campus-card p-4 space-y-2.5">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Registrar Tasks</h3>
            ${link(69, "Campus Intelligence dashboard")}
            ${link(70, "Attendance reports by course")}
            ${link(39, "Upload and publish a timetable")}
            ${link(41, "Publish campus announcement")}
            ${link(65, "Create lecturer evaluations and review anonymous results")}
            ${link(44, "Manage digital service queues")}
            ${link(63, "Lost-and-found ownership reviews")}
            ${link(57, "Create a lecturer record")}
            ${link(37, "Lecturer accounts & course assignment")}
            ${link(38, "Departments, programs & courses")}
            ${link(35, "Student directory")}
          </div>
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 34 Profile
  renderScreen34: function() {
    const s = CampusData.users.staff || {};
    const row = (k, v) => `<div class="flex justify-between"><span class="text-slate-500">${k}:</span><span class="font-semibold text-slate-800">${this.esc(v || "—")}</span></div>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="bg-gradient-to-b from-[#071120] to-[#1E293B] text-white p-6 pt-4 rounded-b-3xl shadow-md text-center">
          <div class="flex items-center justify-between mb-4">
            <h1 class="text-sm font-bold tracking-wide uppercase text-slate-300">Registrar Profile</h1>
            <button onclick="App.navigateTo(46)" class="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white text-xs">⚙</button>
          </div>
          <div class="flex justify-center mb-3">${App.avatarHtml(s, "w-20 h-20 rounded-3xl text-xl")}</div>
          <h2 class="text-base font-bold text-white">${this.esc(s.name)}</h2>
          <p class="text-xs text-amber-300 font-medium">${this.esc(s.title || "Academic Registrar")}</p>
        </div>
        <div class="p-4 space-y-3.5">
          <div class="campus-card p-4 space-y-2.5 text-xs">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 pb-1 border-b border-slate-100">Account</h3>
            ${row("Registrar ID", s.id)}${row("Office", s.department)}${row("Work email", s.email)}${row("Phone", s.phone)}
          </div>
          <button onclick="App.navigateTo(46)" class="btn-secondary w-full text-xs">Change password</button>
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 35 Student directory
  renderScreen35: function() {
    const q = this.ui.studentSearch.toLowerCase(), dc = this.ui.studentDept;
    const all = CampusData.allStudents || [];
    const list = all.filter(s => (!q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)) &&
      (!dc || String(s.department) === String(dc)));
    const rows = list.map(st => `
      <div class="campus-card p-3 flex items-center justify-between">
        <div onclick="StaffScreens.openStudent('${this.esc(st.id)}')" class="cursor-pointer flex-1 min-w-0">
          <h4 class="text-xs font-bold text-slate-900">${this.esc(st.name)}</h4>
          <p class="text-[10px] text-slate-400 font-mono truncate">${this.esc(st.id)} • ${this.esc(st.program)}</p>
          <span class="text-[10px] font-bold text-slate-500">${this.esc(st.year)} • ${this.esc(st.departmentName || st.department)}</span>
        </div>
        <button onclick="StaffScreens.resetPassword('${this.esc(st.id)}')" class="text-[10px] font-bold text-amber-700 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200">Reset password</button>
      </div>`).join("");
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Student Directory", 33, `<span class="text-xs font-semibold text-blue-600">${all.length} Records</span>`)}
        <div class="p-4 space-y-3">
          <input type="text" value="${this.esc(this.ui.studentSearch)}" onchange="StaffScreens.setStudentSearch(this.value)" placeholder="Search by Student ID or Name, then press Enter" class="campus-input text-xs">
          <select onchange="StaffScreens.setStudentDept(this.value)" class="campus-input text-xs">
            <option value="">All departments</option>
            ${CampusData.departments.map(d => `<option value="${this.esc(d.code)}" ${dc === d.code ? "selected" : ""}>${this.esc(d.name)}</option>`).join("")}
          </select>
          ${this.credentialsCard(App.state.lastGeneratedCredentials)}
          ${rows || this.empty(all.length ? "No matching students" : "No students have registered yet.", all.length ? "Try a different search or department." : "Students appear here as soon as they register from the sign-in screen.")}
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 36 Student record
  renderScreen36: function() {
    const st = (CampusData.allStudents || []).find(s => s.id === App.state.selectedStudentId);
    if (!st) return this.notAvailable("Student Record", 35, "Select a student from the Student Directory.");
    const row = (k, v) => `<div class="flex justify-between text-xs"><span class="text-slate-500">${k}:</span><span class="font-semibold text-slate-800 text-right">${this.esc(v || "—")}</span></div>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Student Record", 35)}
        <div class="p-4 space-y-3.5">
          <div class="campus-card p-4 flex items-center gap-3">
            ${App.avatarHtml(st, "w-14 h-14 rounded-2xl text-base")}
            <div><h2 class="text-sm font-bold text-slate-900">${this.esc(st.name)}</h2><p class="text-[11px] text-slate-500 font-mono">${this.esc(st.id)}</p></div>
          </div>
          <div class="campus-card p-4 space-y-2.5">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 pb-1 border-b border-slate-100">Academic</h3>
            ${row("Department", st.departmentName || st.department)}${row("Program", st.program)}${row("Year", st.year)}
            ${row("Intake year", st.intakeYear)}${row("Status", st.status)}${row("Enrolled courses", st.courses)}
          </div>
          <div class="campus-card p-4 space-y-2.5">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 pb-1 border-b border-slate-100">Contact</h3>
            ${row("Campus email", st.email)}${row("Personal email", st.contactEmail)}${row("Phone", st.phone)}
          </div>
          <button onclick="StaffScreens.resetPassword('${this.esc(st.id)}')" class="btn-secondary w-full text-xs">Reset password</button>
          ${this.credentialsCard(App.state.lastGeneratedCredentials)}
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 37 Lecturer directory
  renderScreen37: function() {
    const all = CampusData.allLecturers || [];
    const dc = this.ui.lecturerDept;
    const list = all.filter(l => !dc || String(l.departmentId) === String(dc));
    const rows = list.map(l => {
      const open = this.ui.assignFor === l.id;
      return `
        <div class="campus-card p-3 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h4 class="text-xs font-bold text-slate-900">${this.esc(l.name)}</h4>
              <p class="text-[10px] text-slate-500">${this.esc(l.position)} • ${this.esc(l.department)}</p>
              <p class="text-[10px] text-slate-400 font-mono">${this.esc(l.id)} • ${this.esc(l.email)}</p>
            </div>
          </div>
          <div class="flex flex-wrap gap-1">
            ${(l.courses || []).length ? l.courses.map(c => `<span class="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">${this.esc(c)}</span>`).join("") : `<span class="text-[10px] text-slate-400">No courses assigned</span>`}
          </div>
          <div class="flex gap-2">
            <button onclick="StaffScreens.toggleAssign('${this.esc(l.id)}')" class="text-[10px] font-bold text-blue-700 px-2 py-1 rounded-lg bg-blue-50 border border-blue-200">${open ? "Close" : "Assign courses"}</button>
            <button onclick="StaffScreens.resetPassword('${this.esc(l.id)}')" class="text-[10px] font-bold text-amber-700 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200">Reset password</button>
          </div>
          ${open ? `
            <div class="border-t border-slate-100 pt-2">
              <p class="text-[10px] text-slate-500 mb-1">Courses of ${this.esc(l.department)} only:</p>
              ${this.courseChecks(l.departmentId, l.courses, "assignCourse")}
              <button onclick="StaffScreens.saveAssign('${this.esc(l.id)}')" class="btn-primary w-full text-xs mt-2">Save courses</button>
            </div>` : ""}
        </div>`;
    }).join("");
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Lecturer Directory", 33, `<span class="text-xs font-semibold text-blue-600">${all.length} Records</span>`)}
        <div class="p-4 space-y-3">
          <button onclick="App.navigateTo(57)" class="btn-primary w-full text-xs">+ Create lecturer record</button>
          <select onchange="StaffScreens.ui.lecturerDept=this.value;App.render()" class="campus-input text-xs">${this.deptOptions(dc, true)}</select>
          ${this.credentialsCard(App.state.lastGeneratedCredentials)}
          ${rows || this.empty("No lecturer records yet", "Use “Create lecturer record” to add the first lecturer.")}
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 57 Create lecturer
  renderScreen57: function() {
    const depts = CampusData.departments || [];
    const sel = this.ui.createDept || (depts[0] ? String(depts[0].id) : "");
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Create Lecturer Record", 37)}
        <div class="p-4 space-y-3">
          ${this.credentialsCard(App.state.lastGeneratedCredentials)}
          ${!depts.length ? this.empty("Add a department first", "Lecturers belong to a department. Create one in Course & Department Management.") : `
          <form onsubmit="StaffScreens.submitLecturer(event)" class="campus-card p-4 space-y-3">
            <p class="text-[11px] text-slate-500">Only the registrar can create lecturer records. A campus ID, campus email and temporary password are generated.</p>
            <input id="lecturerName" required class="campus-input text-xs" placeholder="Full name">
            <input id="lecturerEmail" type="email" required class="campus-input text-xs" placeholder="Personal email">
            <input id="lecturerPhone" class="campus-input text-xs" placeholder="Phone (optional)">
            <input id="lecturerTitle" required class="campus-input text-xs" placeholder="Position / title (e.g. Senior Lecturer)">
            <select id="lecturerDepartment" onchange="StaffScreens.onCreateDeptChange(this.value)" class="campus-input text-xs">${this.deptOptions(sel)}</select>
            <div>
              <p class="text-[11px] font-bold text-slate-700 mb-1">Courses taught (from the chosen department)</p>
              <div id="lecturerCourses" class="max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-white">${this.courseChecks(sel, [], "lecCourse")}</div>
            </div>
            <button id="lecturerSubmit" type="submit" class="btn-primary w-full text-xs">Create lecturer</button>
          </form>`}
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 38 Courses & departments
  renderScreen38: function() {
    const depts = CampusData.departments || [], courses = CampusData.courses || [], programs = CampusData.programs || [];
    const groups = depts.map(d => {
      const cs = courses.filter(c => c.departmentId === d.id), ps = programs.filter(p => p.departmentId === d.id);
      return `
        <div class="campus-card p-3 space-y-2">
          <div><h4 class="text-xs font-bold text-slate-900">${this.esc(d.name)} <span class="text-slate-400 font-mono">(${this.esc(d.code)})</span></h4>
            <p class="text-[10px] text-slate-500">${this.esc(d.faculty)}</p></div>
          <div class="text-[10px] text-slate-600"><b>Programs:</b> ${ps.length ? ps.map(p => this.esc(p.name) + " (" + p.durationYears + "y)").join("; ") : "none yet"}</div>
          <div class="space-y-1">
            ${cs.length ? cs.map(c => `
              <div class="flex items-center justify-between text-[11px] bg-slate-50 rounded-lg px-2 py-1">
                <span><b>${this.esc(c.code)}</b> ${this.esc(c.title)}</span>
                <span class="text-slate-400">Y${c.yearLevel} S${c.semester} • ${c.credits}cr</span>
              </div>`).join("") : `<p class="text-[11px] text-slate-400">No courses yet.</p>`}
          </div>
        </div>`;
    }).join("");
    const lbl = t => `<p class="text-[11px] font-bold text-slate-700">${t}</p>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Course & Department Management", 33, `<span class="text-[10px] font-semibold text-slate-500">${depts.length} departments</span>`)}
        <div class="p-4 space-y-3">
          ${groups || this.empty("No departments yet", "Add the first department below.")}

          <form onsubmit="StaffScreens.addDepartment(event)" class="campus-card p-4 space-y-2">
            ${lbl("Add department")}
            <input id="deptCode" required maxlength="8" class="campus-input text-xs" placeholder="Code (e.g. BA)">
            <input id="deptName" required class="campus-input text-xs" placeholder="Department name (e.g. Business Administration)">
            <input id="deptFaculty" required class="campus-input text-xs" placeholder="Faculty (e.g. Faculty of Business & Economics)">
            <button class="btn-primary w-full text-xs">Add department</button>
          </form>

          ${depts.length ? `
          <form onsubmit="StaffScreens.addProgram(event)" class="campus-card p-4 space-y-2">
            ${lbl("Add program")}
            <select id="progDept" class="campus-input text-xs">${this.deptOptions("")}</select>
            <input id="progName" required class="campus-input text-xs" placeholder="Program name">
            <input id="progYears" type="number" min="1" max="8" value="4" class="campus-input text-xs" placeholder="Duration (years)">
            <button class="btn-primary w-full text-xs">Add program</button>
          </form>

          <form onsubmit="StaffScreens.addCourse(event)" class="campus-card p-4 space-y-2">
            ${lbl("Add course")}
            <p class="text-[10px] text-slate-500">A course belongs only to the department you choose — a business department gets business courses (code like BA-101).</p>
            <select id="courseDept" class="campus-input text-xs">${this.deptOptions("")}</select>
            <input id="courseCode" required class="campus-input text-xs" placeholder="Course code (e.g. BA-301)">
            <input id="courseTitle" required class="campus-input text-xs" placeholder="Course title">
            <div class="grid grid-cols-3 gap-2">
              <input id="courseCredits" type="number" min="1" max="12" value="3" class="campus-input text-xs" placeholder="Credits">
              <input id="courseYear" type="number" min="1" max="6" value="1" class="campus-input text-xs" placeholder="Year">
              <input id="courseSemester" type="number" min="1" max="2" value="1" class="campus-input text-xs" placeholder="Sem">
            </div>
            <textarea id="courseDesc" rows="2" class="campus-input text-xs" placeholder="Description (optional)"></textarea>
            <button class="btn-primary w-full text-xs">Add course</button>
          </form>` : ""}
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 39 Timetable management
  renderScreen39: function() {
    const year = (CampusData.university.academicYear || "").replace(/\s/g, "");
    const rows = CampusData.publishedTimetables || [];
    const schedules = CampusData.schedules || [];
    const course = CampusData.courses.find(c => (CampusData.allLecturers || []).some(l => (l.courses || []).includes(c.code))) || CampusData.courses[0];
    const lecturers = course ? (CampusData.allLecturers || []).filter(l => (l.courses || []).includes(course.code)) : [];
    const feedback = this.ui.scheduleFeedback;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Timetable Management", 33)}
        <div class="p-4 space-y-3">
          <form onsubmit="StaffScreens.publishSchedule(event)" class="campus-card p-4 space-y-2.5">
            <h2 class="text-xs font-bold text-slate-800">Schedule a weekly lecture</h2>
            <select id="scheduleCourse" onchange="StaffScreens.scheduleLecturerOptions(this.value)" class="campus-input text-xs" required>
              ${CampusData.courses.map(c => `<option value="${c.id}" ${course && course.id === c.id ? "selected" : ""}>${this.esc(c.code)}: ${this.esc(c.title)}</option>`).join("")}
            </select>
            <select id="scheduleLecturer" class="campus-input text-xs" required>
              ${lecturers.map(l => `<option value="${this.esc(l.userId || l.id)}">${this.esc(l.name)} (${this.esc(l.id)})</option>`).join("")}
              ${lecturers.length ? "" : `<option value="">No lecturer assigned to this course</option>`}
            </select>
            <div class="grid grid-cols-2 gap-2">
              <select id="scheduleWeekday" class="campus-input text-xs" required>${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => `<option value="${d}">${d}</option>`).join("")}</select>
              <input id="scheduleRoom" maxlength="80" class="campus-input text-xs" placeholder="Classroom" required>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input id="scheduleStart" type="time" class="campus-input text-xs" value="08:00" required>
              <input id="scheduleEnd" type="time" class="campus-input text-xs" value="10:00" required>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input id="scheduleYear" type="text" maxlength="9" pattern="[0-9]{4}-[0-9]{4}" value="${this.esc(year)}" class="campus-input text-xs" placeholder="YYYY-YYYY" required>
              <select id="scheduleSemester" class="campus-input text-xs"><option value="1" ${CampusData.university.currentSemester === "Semester 1" ? "selected" : ""}>Semester 1</option><option value="2" ${CampusData.university.currentSemester === "Semester 2" ? "selected" : ""}>Semester 2</option></select>
            </div>
            ${feedback ? `<div class="p-3 rounded-xl border ${feedback.conflicts ? "border-amber-300 bg-amber-50" : "border-red-200 bg-red-50"}">
              <p class="text-[11px] font-bold text-red-800">${this.esc(feedback.message || "Schedule conflict detected.")}</p>
              ${(feedback.conflicts || []).map(c => `<p class="text-[10px] text-amber-900 mt-1">${this.esc(c.message)}</p>`).join("")}
              ${(feedback.alternatives || []).length ? `<p class="text-[10px] font-bold text-slate-700 mt-2">Available alternatives</p>
                <div class="flex flex-wrap gap-1 mt-1">${feedback.alternatives.map(a => `<button type="button" onclick="StaffScreens.applyScheduleSuggestion('${this.esc(a.weekday)}','${this.esc(a.startsAt)}','${this.esc(a.endsAt)}')" class="px-2 py-1 bg-white rounded-lg border border-slate-200 text-[10px] font-semibold">${this.esc(a.weekday)} ${this.esc(a.startsAt)}–${this.esc(a.endsAt)}</button>`).join("")}</div>` : ""}
            </div>` : ""}
            <button id="scheduleSubmit" class="btn-primary w-full text-xs" ${!CampusData.courses.length || !lecturers.length ? "disabled" : ""}>Check conflicts and publish</button>
            ${!CampusData.courses.length ? `<p class="text-[10px] text-slate-500">Add courses before scheduling lectures.</p>` : !lecturers.length ? `<p class="text-[10px] text-slate-500">Assign a lecturer to a course before scheduling it.</p>` : ""}
          </form>
          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Structured class schedule</h2>
          ${schedules.length ? schedules.map(s => `<div class="campus-card p-3">
            <div class="flex items-center justify-between"><span class="text-xs font-bold text-blue-700">${this.esc(s.course)}</span><span class="text-[11px] font-bold text-slate-700">${this.esc(s.weekday)} · ${this.esc(s.time)}</span></div>
            <p class="text-[11px] text-slate-800 mt-1">${this.esc(s.title)}</p>
            <p class="text-[10px] text-slate-500">${this.esc(s.lecturer)} · ${this.esc(s.room)} · ${this.esc(s.academicYear)} · Semester ${s.semester}</p>
          </div>`).join("") : this.empty("No class slots yet", "Published lecture slots appear here and on enrolled student and lecturer timetables.")}
          <form onsubmit="StaffScreens.publishTimetable(event)" class="campus-card p-4 space-y-3">
            <h2 class="text-xs font-bold text-slate-800">Publish a timetable file</h2>
            <input id="timetableTitle" type="text" maxlength="160" class="campus-input text-xs" placeholder="Timetable title" required>
            <select id="timetableDepartment" class="campus-input text-xs">
              <option value="">All departments</option>${this.deptOptions("", false)}
            </select>
            <div class="grid grid-cols-2 gap-2">
              <input id="timetableYear" type="text" maxlength="9" pattern="[0-9]{4}-[0-9]{4}" value="${this.esc(year)}" class="campus-input text-xs" placeholder="YYYY-YYYY" required>
              <select id="timetableSemester" class="campus-input text-xs"><option value="1">Semester 1</option><option value="2">Semester 2</option></select>
            </div>
            <input id="timetableFile" type="file" accept=".pdf,.csv" class="campus-input text-xs" required>
            <p class="text-[10px] text-slate-500">PDF or CSV, up to 10 MB. All-department timetables are visible to everyone.</p>
            <button id="timetableSubmit" class="btn-primary w-full text-xs">Upload Timetable</button>
          </form>
          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Published timetables</h2>
          ${rows.length ? rows.map(t => `
            <div class="campus-card p-3 flex items-center justify-between gap-2">
              <div class="min-w-0"><h3 class="text-xs font-bold text-slate-900 truncate">${this.esc(t.title)}</h3>
                <p class="text-[10px] text-slate-500">${this.esc(t.department)} • ${this.esc(t.academicYear)} • Semester ${t.semester}</p></div>
              <button onclick="App.downloadCampusFile('timetables', ${t.id})" class="text-[10px] font-semibold text-blue-700 px-2 py-1 bg-blue-50 rounded-lg flex-shrink-0">Download</button>
            </div>`).join("") : this.empty("No timetables published", "Upload a PDF or CSV timetable to share it with students.")}
        </div>
      </div>`;
  },
  saveExam: async function(event, examId) {
    if (event) event.preventDefault();
    const form = document.getElementById("examForm" + (examId || "New"));
    if (!form) return;
    const fields = form.elements;
    const payload = {
      courseId: Number(fields.courseId.value), title: fields.title.value.trim(),
      startsAt: fields.startsAt.value, endsAt: fields.endsAt.value,
      venue: fields.venue.value.trim(), academicYear: fields.academicYear.value.trim(),
      semester: Number(fields.semester.value)
    };
    try {
      if (examId) await Api.request("PUT", "/exams/" + encodeURIComponent(examId), payload);
      else await Api.post("/exams", payload);
      this.ui.examFeedback = null;
      await App.reload();
      App.showToast(examId ? "Exam schedule updated" : "Exam scheduled");
    } catch (e) {
      this.ui.examFeedback = e.data && e.data.conflicts
        ? e.data.conflicts.map(c => c.message).join(" ")
        : e.message;
      App.showToast(this.ui.examFeedback);
      App.render();
    }
  },
  updateExamStatus: async function(examId, status) {
    const label = status === "cancelled" ? "cancel this examination" : "mark this examination completed";
    if (!window.confirm("Are you sure you want to " + label + "?")) return;
    try {
      await Api.request("PUT", "/exams/" + encodeURIComponent(examId), { status });
      await App.reload();
      App.showToast("Exam status updated and enrolled students notified");
    } catch (e) {
      App.showToast(e.message);
    }
  },
  renderScreen40: function() {
    const courses = CampusData.courses || [];
    const exams = CampusData.examinations || [];
    const academicYear = (CampusData.university.academicYear || "").replace(/\s/g, "");
    const semester = Number((CampusData.university.currentSemester || "").replace(/\D/g, "")) || 1;
    const courseOptions = courses.map(c => `<option value="${c.id}">${this.esc(c.code)} · ${this.esc(c.title)}</option>`).join("");
    const feedback = this.ui.examFeedback;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Examination Management", 33)}
        <div class="p-4 space-y-3">
          <form id="examFormNew" onsubmit="StaffScreens.saveExam(event)" class="campus-card p-4 space-y-2.5">
            <h2 class="text-xs font-bold text-slate-800">Schedule an examination</h2>
            <select name="courseId" class="campus-input text-xs" required>${courseOptions}</select>
            <input name="title" maxlength="160" class="campus-input text-xs" placeholder="Exam name, e.g. Final examination" required>
            <div class="grid grid-cols-2 gap-2">
              <label class="text-[10px] font-semibold text-slate-600">Starts<input name="startsAt" type="datetime-local" class="campus-input text-xs mt-1" required></label>
              <label class="text-[10px] font-semibold text-slate-600">Ends<input name="endsAt" type="datetime-local" class="campus-input text-xs mt-1" required></label>
            </div>
            <input name="venue" maxlength="160" class="campus-input text-xs" placeholder="Examination room" required>
            <div class="grid grid-cols-2 gap-2">
              <input name="academicYear" maxlength="9" pattern="[0-9]{4}-[0-9]{4}" value="${this.esc(academicYear)}" class="campus-input text-xs" placeholder="YYYY-YYYY" required>
              <select name="semester" class="campus-input text-xs"><option value="1" ${semester === 1 ? "selected" : ""}>Semester 1</option><option value="2" ${semester === 2 ? "selected" : ""}>Semester 2</option></select>
            </div>
            ${feedback ? `<p class="rounded-lg bg-red-50 p-2 text-[10px] text-red-700">${this.esc(feedback)}</p>` : ""}
            <p class="text-[10px] text-slate-500">The system blocks room, course, and shared-student exam overlaps and notifies enrolled students.</p>
            <button type="submit" class="btn-primary w-full text-xs">Schedule exam</button>
          </form>
          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Published examination schedule</h2>
          ${exams.length ? exams.map(exam => `
            <div class="campus-card p-3 space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div><p class="text-[10px] font-bold text-blue-700">${this.esc(exam.courseCode)} · ${this.esc(exam.academicYear)} · Semester ${exam.semester}</p>
                  <h3 class="text-xs font-bold text-slate-900">${this.esc(exam.title)}</h3>
                  <p class="text-[10px] text-slate-500">${this.esc(exam.date)} · ${this.esc(exam.time)} · ${this.esc(exam.venue)}</p></div>
                <span class="text-[9px] uppercase font-bold ${exam.status === "scheduled" ? "text-emerald-700" : "text-slate-500"}">${this.esc(exam.status)}</span>
              </div>
              ${exam.status === "scheduled" ? `
                <details><summary class="cursor-pointer text-[10px] font-bold text-blue-700">Reschedule</summary>
                  <form id="examForm${exam.id}" onsubmit="StaffScreens.saveExam(event,${exam.id})" class="mt-2 space-y-2">
                    <select name="courseId" class="campus-input text-xs" required>${courses.map(c => `<option value="${c.id}" ${c.id === exam.courseId ? "selected" : ""}>${this.esc(c.code)} · ${this.esc(c.title)}</option>`).join("")}</select>
                    <input name="title" value="${this.esc(exam.title)}" maxlength="160" class="campus-input text-xs" required>
                    <div class="grid grid-cols-2 gap-2">
                      <input name="startsAt" type="datetime-local" value="${this.esc(exam.startsAt.replace(" ", "T").slice(0,16))}" class="campus-input text-xs" required>
                      <input name="endsAt" type="datetime-local" value="${this.esc(exam.endsAt.replace(" ", "T").slice(0,16))}" class="campus-input text-xs" required>
                    </div>
                    <input name="venue" value="${this.esc(exam.venue)}" maxlength="160" class="campus-input text-xs" required>
                    <div class="grid grid-cols-2 gap-2"><input name="academicYear" value="${this.esc(exam.academicYear)}" pattern="[0-9]{4}-[0-9]{4}" class="campus-input text-xs" required>
                      <select name="semester" class="campus-input text-xs"><option value="1" ${exam.semester === 1 ? "selected" : ""}>Semester 1</option><option value="2" ${exam.semester === 2 ? "selected" : ""}>Semester 2</option></select></div>
                    <button class="btn-secondary w-full text-xs">Save reschedule</button>
                  </form>
                </details>
                <div class="grid grid-cols-2 gap-2">
                  <button onclick="StaffScreens.updateExamStatus(${exam.id},'cancelled')" class="text-[10px] font-bold text-red-700 border border-red-200 rounded-xl py-2">Cancel exam</button>
                  <button onclick="StaffScreens.updateExamStatus(${exam.id},'completed')" class="text-[10px] font-bold text-emerald-700 border border-emerald-200 rounded-xl py-2">Mark completed</button>
                </div>
              ` : ""}
            </div>`).join("") : this.empty("No exams scheduled", "Create an examination above to publish it to enrolled students.")}
        </div>
      </div>`;
  },
  renderScreen41: function() {
    const announcements = CampusData.announcements || [];
    const audience = this.ui.announcementAudience;
    const targetLabel = { faculty: "Faculty", department: "Department", course: "Course" }[audience];
    const audienceDescription = {
      campus: "Every student and lecturer will see this announcement.",
      faculty: "Students and lecturers in the selected faculty will see this announcement.",
      department: "Students and lecturers in the selected department will see this announcement.",
      course: "Students enrolled in the selected course and its lecturer will see this announcement."
    }[audience];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Announcement Management", 33)}
        <div class="p-4 space-y-3">
          <form onsubmit="StaffScreens.publishAnnouncement(event)" class="campus-card p-4 space-y-3">
            <h2 class="text-xs font-bold text-slate-800">Publish an announcement</h2>
            <label class="block text-[11px] font-semibold text-slate-700">Who should see this?</label>
            <select id="staffAnnouncementAudience" onchange="StaffScreens.setAnnouncementAudience(this.value)" class="campus-input text-xs">
              <option value="campus" ${audience === "campus" ? "selected" : ""}>Campus-wide</option>
              <option value="faculty" ${audience === "faculty" ? "selected" : ""}>Faculty</option>
              <option value="department" ${audience === "department" ? "selected" : ""}>Department</option>
              <option value="course" ${audience === "course" ? "selected" : ""}>Course</option>
            </select>
            ${targetLabel ? `
              <label for="staffAnnouncementTarget" class="block text-[11px] font-semibold text-slate-700">${targetLabel}</label>
              <select id="staffAnnouncementTarget" onchange="StaffScreens.setAnnouncementTarget(this.value)" class="campus-input text-xs" required>
                <option value="">Choose ${targetLabel.toLowerCase()}</option>${this.announcementTargetOptions(audience)}
              </select>` : ""}
            <p class="text-[10px] text-slate-500">${this.esc(audienceDescription)}</p>
            <input id="staffAnnouncementTitle" type="text" maxlength="160" class="campus-input text-xs" placeholder="e.g. Registration deadline" required>
            <textarea id="staffAnnouncementContent" maxlength="5000" rows="4" class="campus-input text-xs" placeholder="Write the announcement..." required></textarea>
            <button id="staffAnnouncementSubmit" class="btn-primary w-full text-xs">Publish Announcement</button>
          </form>
          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Published announcements</h2>
          ${announcements.length ? announcements.map(a => `
            <div class="campus-card p-3"><h3 class="text-xs font-bold text-slate-900">${this.esc(a.title)}</h3>
              <p class="text-[10px] text-blue-700">${this.esc(a.category)} • ${this.esc(a.date)}</p>
              <p class="text-[11px] text-slate-600 mt-1">${this.esc(a.summary)}</p></div>`).join("")
            : this.empty("No announcements yet", "Publish a campus-wide or course-specific announcement.")}
        </div>
      </div>`;
  },
  renderScreen42: function() { return this.notAvailable("Calendar Milestones", 33, "No academic calendar milestones have been added."); },
  loadQueueBoard: async function(serviceId) {
    const id = Number(serviceId);
    if (!Number.isInteger(id) || id < 1) return;
    App.state.selectedQueueServiceId = id;
    if (CampusData.queueBoardLoading) return;
    CampusData.queueBoardLoading = true;
    CampusData.queueBoardError = null;
    try {
      CampusData.queueBoard = await Api.get("/queues/services/" + encodeURIComponent(id));
    } catch (e) {
      CampusData.queueBoardError = e.message;
    } finally {
      CampusData.queueBoardLoading = false;
      if (App.state.currentScreen === 44) App.render();
    }
  },
  callNextQueueTicket: async function(serviceId) {
    try {
      const result = await Api.post("/queues/services/" + encodeURIComponent(serviceId) + "/call-next", {});
      App.showToast("Called ticket " + result.ticketCode);
      await this.loadQueueBoard(serviceId);
    } catch (e) {
      App.showToast(e.message);
    }
  },
  closeQueueTicket: async function(ticketId, status, serviceId) {
    const note = status === "skipped" ? (window.prompt("Why is this ticket being skipped?") || "").trim() : "";
    if (status === "skipped" && !note) return;
    try {
      await Api.post("/queues/tickets/" + encodeURIComponent(ticketId) + "/close", { status, note });
      App.showToast(status === "completed" ? "Service completed" : "Ticket skipped");
      await this.loadQueueBoard(serviceId);
    } catch (e) {
      App.showToast(e.message);
    }
  },
  setQueueAvailability: async function(serviceId, active) {
    try {
      await Api.request("PUT", "/queues/services/" + encodeURIComponent(serviceId), { active: active === "1" });
      await App.reload();
      await this.loadQueueBoard(serviceId);
    } catch (e) {
      App.showToast(e.message);
    }
  },
  renderScreen43: function() {
    const issues = CampusData.issues || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Campus Issue Dispatch", 33)}
        <div class="p-4 space-y-3">
          ${issues.length ? issues.map(issue => `
            <div class="campus-card p-4 space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div><p class="text-[10px] font-mono text-slate-500">${this.esc(issue.id)} · ${this.esc(issue.submittedById)}</p><h3 class="text-xs font-bold text-slate-900 mt-1">${this.esc(issue.title)}</h3></div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">${this.esc(issue.status.replace("_", " "))}</span>
              </div>
              <p class="text-[10px] text-slate-500">${this.esc(issue.category)} · ${this.esc(issue.location)} · ${this.esc(issue.date)}</p>
              <p class="text-[11px] text-slate-700">${this.esc(issue.description)}</p>
              <label class="block text-[10px] font-semibold text-slate-600">Status
                <select id="issueStatus${issue.recordId}" class="campus-input text-xs mt-1">${[
                  ["open", "Open"], ["in_progress", "In progress"], ["resolved", "Resolved"], ["rejected", "Rejected"]
                ].map(([value, label]) => `<option value="${value}" ${issue.status === value ? "selected" : ""}>${label}</option>`).join("")}</select>
              </label>
              <textarea id="issueNote${issue.recordId}" maxlength="2000" rows="2" class="campus-input text-xs" placeholder="Resolution or progress note">${this.esc(issue.resolution || "")}</textarea>
              <button onclick="App.updateCampusIssue(${issue.recordId})" class="btn-primary w-full text-xs">Save update and notify user</button>
            </div>
          `).join("") : this.empty("No issue tickets yet", "New tickets submitted by students and lecturers appear here.")}
        </div>
      </div>`;
  },
  renderScreen44: function() {
    const services = CampusData.queueServices || [];
    const selectedId = App.state.selectedQueueServiceId || (services[0] && services[0].id);
    const board = CampusData.queueBoard && String(CampusData.queueBoard.service.id) === String(selectedId)
      ? CampusData.queueBoard : null;
    if (!services.length) return this.notAvailable("Digital Service Queues", 33, "No queue services are configured. Add services in the database, then refresh.");
    if (!board && selectedId && !CampusData.queueBoardLoading) {
      setTimeout(() => {
        const currentBoard = CampusData.queueBoard;
        if (App.state.currentScreen === 44
            && (!currentBoard || String(currentBoard.service.id) !== String(selectedId))
            && !CampusData.queueBoardLoading) {
          this.loadQueueBoard(selectedId);
        }
      }, 0);
    }
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Digital Service Queues", 33)}
        <div class="p-4 space-y-3">
          <div class="campus-card p-3 text-[11px] text-slate-600">
            <b class="text-slate-800">Manage service lines:</b> choose a counter, call the next waiting ticket, then mark it complete or skip it with a reason. Students see their queue position and are notified when called.
          </div>
          <label class="block text-xs font-semibold text-slate-700">Service
            <select onchange="StaffScreens.loadQueueBoard(this.value)" class="campus-input text-xs mt-1">
              ${services.map(s => `<option value="${s.id}" ${String(s.id) === String(selectedId) ? "selected" : ""}>${this.esc(s.name)}${s.active ? "" : " (closed)"}</option>`).join("")}
            </select>
          </label>
          ${board ? `
            <div class="campus-card p-3 space-y-2">
              <div class="flex items-center justify-between"><h2 class="text-xs font-bold">${this.esc(board.service.name)} status</h2>
                <select onchange="StaffScreens.setQueueAvailability(${board.service.id},this.value)" class="campus-input w-auto text-[10px]">
                  <option value="1" ${board.service.active ? "selected" : ""}>Accepting tickets</option>
                  <option value="0" ${board.service.active ? "" : "selected"}>Not accepting</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-2 text-center">
                <div class="rounded-xl bg-slate-50 p-2"><b>${board.stats.waiting}</b><p class="text-[9px] uppercase text-slate-500">Waiting</p></div>
                <div class="rounded-xl bg-slate-50 p-2"><b>${board.stats.called}</b><p class="text-[9px] uppercase text-slate-500">Being served</p></div>
                <div class="rounded-xl bg-slate-50 p-2"><b>${board.stats.completedToday}</b><p class="text-[9px] uppercase text-slate-500">Completed today</p></div>
                <div class="rounded-xl bg-slate-50 p-2"><b>${board.stats.averageWaitMinutes == null ? "—" : board.stats.averageWaitMinutes + " min"}</b><p class="text-[9px] uppercase text-slate-500">Average wait</p></div>
              </div>
              <button onclick="StaffScreens.callNextQueueTicket(${board.service.id})" ${board.stats.called ? "disabled" : ""} class="btn-primary w-full text-xs ${board.stats.called ? "opacity-50" : ""}">${board.stats.called ? "Complete the current ticket first" : "Call next student"}</button>
            </div>
            ${board.tickets.length ? board.tickets.map(ticket => `
              <div class="campus-card p-3 space-y-2">
                <div class="flex items-start justify-between gap-2"><div>
                  <p class="font-mono text-xs font-bold">${this.esc(ticket.ticketCode)} ${ticket.status === "waiting" ? "· #" + ticket.position : ""}</p>
                  <p class="text-xs text-slate-700">${this.esc(ticket.studentName)} · ${this.esc(ticket.studentId)}</p>
                  <p class="text-[10px] text-slate-500">${this.esc(ticket.createdAt)}${ticket.estimatedWaitMinutes == null ? "" : " · ~" + ticket.estimatedWaitMinutes + " min wait"}</p>
                </div><span class="text-[9px] font-bold uppercase text-blue-700">${this.esc(ticket.status)}</span></div>
                ${ticket.status === "called" ? `<div class="grid grid-cols-2 gap-2">
                  <button onclick="StaffScreens.closeQueueTicket(${ticket.id},'completed',${board.service.id})" class="btn-primary text-[10px]">Complete</button>
                  <button onclick="StaffScreens.closeQueueTicket(${ticket.id},'skipped',${board.service.id})" class="text-[10px] font-bold text-red-700 border border-red-200 rounded-xl">Skip with reason</button>
                </div>` : ""}
              </div>`).join("") : this.empty("Queue is clear", "New tickets will appear here.")}
          ` : CampusData.queueBoardError
            ? `<div class="campus-card p-4 space-y-2 text-xs text-red-700"><p>${this.esc(CampusData.queueBoardError)}</p><button onclick="StaffScreens.loadQueueBoard(${Number(selectedId)})" class="font-bold underline">Retry</button></div>`
            : this.empty("Loading queue", "Retrieving current tickets and service statistics.")}
        </div>
      </div>`;
  },
  renderScreen63: function() {
    const data = CampusData.lostFound || { reports: [], matches: [] };
    const reports = data.reports || [];
    const matches = data.matches || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Lost-and-Found Review", 33)}
        <div class="p-4 space-y-4">
          <section class="space-y-2">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Ownership verification</h2>
            ${matches.length ? matches.map(match => `
              <div class="campus-card p-3 space-y-2.5">
                <div class="flex items-center justify-between"><span class="font-mono text-[10px] text-slate-500">Match #${match.id} · ${match.score}%</span>
                  <span class="text-[9px] uppercase font-bold text-amber-700">${this.esc(match.status)}</span></div>
                <p class="text-[11px] text-slate-700">Lost ${this.esc(match.lost.reportCode)}: <b>${this.esc(match.lost.itemName)}</b>, ${this.esc(match.lost.location)}, ${this.esc(match.lost.eventDate)}</p>
                <p class="text-[11px] text-slate-700">Found ${this.esc(match.found.reportCode)}: <b>${this.esc(match.found.itemName)}</b>, ${this.esc(match.found.location)}, ${this.esc(match.found.eventDate)}</p>
                ${match.claimNote ? `<div class="rounded-lg bg-amber-50 p-2"><p class="text-[9px] font-bold text-amber-800">Private claimant evidence</p><p class="text-[11px] text-slate-700">${this.esc(match.claimNote)}</p></div>` : ""}
                ${match.reviewNote ? `<p class="text-[10px] text-slate-600">Previous review: ${this.esc(match.reviewNote)}</p>` : ""}
                ${match.status === "claimed" || match.status === "verified" ? `
                  <div class="grid grid-cols-3 gap-2">
                    <select id="lostFoundReviewStatus${match.id}" class="campus-input col-span-1 text-[10px]">
                      ${match.status === "claimed" ? `<option value="verified">Verify owner</option><option value="rejected">Reject claim</option>` : `<option value="returned">Mark returned</option>`}
                    </select>
                    <input id="lostFoundReviewNote${match.id}" maxlength="2000" class="campus-input col-span-2 text-[10px]" placeholder="Verification or handover record" required>
                  </div>
                  <button onclick="App.reviewLostFoundMatch(${match.id})" class="btn-primary w-full text-xs">Record review</button>
                ` : ""}
              </div>`).join("") : this.empty("No ownership claims", "Potential matches appear here after a claimant submits private ownership details.")}
          </section>
          <section class="space-y-2">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Report register</h2>
            <p class="text-[10px] text-slate-500">Students and lecturers submit items from Campus Services → Lost and Found. This screen is for reviewing reports and verifying ownership claims.</p>
            ${reports.length ? reports.map(report => `
              <div class="campus-card p-3 space-y-1">
                <div class="flex justify-between gap-2"><p class="font-mono text-[10px] text-slate-500">${this.esc(report.reportCode)} · ${this.esc(report.reportedBy)}</p>
                  <span class="text-[9px] uppercase font-bold text-slate-500">${this.esc(report.status)}</span></div>
                <p class="text-xs font-bold text-slate-800">${this.esc(report.type)}: ${this.esc(report.itemName)}</p>
                <p class="text-[10px] text-slate-600">${this.esc(report.category)} · ${this.esc(report.location)} · ${this.esc(report.eventDate)}</p>
                <p class="text-[10px] text-slate-600">${this.esc(report.description)}</p>
                ${report.hasPhoto ? `<button onclick="App.downloadCampusFile('lost-found',${report.id})" class="text-[10px] font-bold text-blue-700">Download item photo</button>` : ""}
              </div>`).join("") : this.empty("No reports", "New lost and found reports will appear here.")}
          </section>
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 45 Reports
  renderScreen65: function() {
    const courses = CampusData.courses || [];
    const evaluations = CampusData.lecturerEvaluations || [];
    const results = CampusData.evaluationResults || {};
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Lecturer Evaluations", 33)}
        <div class="p-4 space-y-3">
          <form id="evaluationCreateForm" onsubmit="App.createLecturerEvaluation(event)" class="campus-card p-4 space-y-2.5">
            <h2 class="text-xs font-bold text-slate-800">Publish an anonymous course evaluation</h2>
            <select name="courseId" class="campus-input text-xs" required>${courses.map(c => `<option value="${c.id}">${this.esc(c.code)} · ${this.esc(c.title)}</option>`).join("")}</select>
            <input name="title" maxlength="160" class="campus-input text-xs" placeholder="Evaluation title" required>
            <div class="grid grid-cols-2 gap-2">
              <label class="text-[10px] font-semibold text-slate-600">Opens<input name="opensAt" type="datetime-local" class="campus-input text-xs mt-1" required></label>
              <label class="text-[10px] font-semibold text-slate-600">Closes<input name="closesAt" type="datetime-local" class="campus-input text-xs mt-1" required></label>
            </div>
            <p class="text-[10px] text-slate-500">Responses are stored without student IDs. Results and comments stay hidden until five submissions.</p>
            <button type="submit" class="btn-primary w-full text-xs" ${courses.length ? "" : "disabled"}>Publish evaluation</button>
          </form>
          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Published evaluations</h2>
          ${evaluations.length ? evaluations.map(e => {
            const r = results[e.id];
            return `<section class="campus-card p-4 space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div><p class="text-[10px] font-bold text-blue-700">${this.esc(e.courseCode)} · ${this.esc(e.courseTitle)}</p><h3 class="text-xs font-bold text-slate-900">${this.esc(e.title)}</h3>
                  <p class="text-[10px] text-slate-500">${this.esc(e.opensAt)} — ${this.esc(e.closesAt)}</p></div>
                <span class="text-[9px] uppercase font-bold ${e.status === "open" ? "text-emerald-700" : "text-slate-500"}">${this.esc(e.status)}</span>
              </div>
              <p class="text-[10px] text-slate-600">${e.responseCount} responses${e.resultsSuppressed ? " · results suppressed" : ""}</p>
              <div class="grid grid-cols-2 gap-2">
                <button onclick="App.setLecturerEvaluationStatus(${e.id},'${e.status === "open" ? "closed" : "open"}')" class="btn-secondary text-[10px]">${e.status === "open" ? "Close evaluation" : "Reopen evaluation"}</button>
                <button onclick="App.loadLecturerEvaluationResults(${e.id})" class="btn-secondary text-[10px]">Load aggregate results</button>
              </div>
              ${r ? r.suppressed ? `<p class="text-[10px] text-amber-700">Results and comments are suppressed until five responses are received.</p>` : `
                <div class="grid grid-cols-2 gap-2 text-[10px]">
                  ${Object.entries({ "Lesson clarity": r.averages.lessonClarity, "Communication": r.averages.communication, "Learning materials": r.averages.learningMaterials, "Engagement": r.averages.engagement }).map(([label, value]) => `<div class="rounded-lg bg-slate-50 p-2 text-slate-600">${label}<b class="float-right text-slate-900">${this.esc(value)} / 5</b></div>`).join("")}
                </div>
                ${r.comments.length ? `<div class="space-y-1"><h4 class="text-[10px] font-bold text-slate-700">Anonymous comments</h4>${r.comments.map(comment => `<p class="rounded-lg bg-slate-50 p-2 text-[10px] text-slate-700 whitespace-pre-line">${this.esc(comment)}</p>`).join("")}</div>` : `<p class="text-[10px] text-slate-500">No comments were provided.</p>`}` : ""}
            </section>`;
          }).join("") : this.empty("No lecturer evaluations", "Create an evaluation to collect anonymous feedback for a course.")}
        </div>
      </div>`;
  },

  renderScreen45: function() {
    const a = CampusData.analytics || {};
    const dist = a.departmentDistribution || [];
    const warnings = CampusData.academicWarnings || [];
    const criteria = CampusData.academicWarningSettings || { maxAbsences: 3, maxMissingAssignments: 2, minAverageGrade: 50 };
    const tile = (l, v) => `<div class="campus-card p-3 text-center"><div class="text-lg font-extrabold text-slate-900">${this.esc(v || 0)}</div><div class="text-[10px] uppercase text-slate-500 font-semibold">${l}</div></div>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Reports & Analytics", 33)}
        <div class="p-4 space-y-3">
          <div class="grid grid-cols-2 gap-2">
            ${tile("Students", a.totalStudents)}${tile("Lecturers", a.totalLecturers)}${tile("Courses", a.activeCourses)}${tile("Departments", a.totalDepartments)}
          </div>
          <div class="campus-card p-4 space-y-2.5">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Students by department</h3>
            ${dist.length ? dist.map(d => `
              <div>
                <div class="flex justify-between text-[11px]"><span class="font-semibold text-slate-700">${this.esc(d.name)}</span><span class="text-slate-500">${d.count} (${d.pct}%)</span></div>
                <div class="h-2 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-blue-600" style="width:${Math.max(0, Math.min(100, d.pct || 0))}%"></div></div>
              </div>`).join("") : `<p class="text-[11px] text-slate-400">No departments yet.</p>`}
          </div>
          <div class="campus-card p-4 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div><h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Early academic warnings</h3>
                  <p class="text-[10px] text-slate-500 mt-1">Flags are prompts for human review, not academic decisions.</p></div>
                <button onclick="App.runAcademicWarningScan()" class="text-[10px] font-bold text-blue-700">Run scan</button>
              </div>
              <form onsubmit="App.saveAcademicWarningSettings(event)" class="grid grid-cols-3 gap-2 items-end">
                <label class="text-[9px] font-semibold text-slate-600">Missed classes
                  <input id="warningMaxAbsences" type="number" min="1" max="50" value="${criteria.maxAbsences}" class="campus-input text-xs mt-1" required></label>
                <label class="text-[9px] font-semibold text-slate-600">Missing work
                  <input id="warningMaxMissing" type="number" min="1" max="50" value="${criteria.maxMissingAssignments}" class="campus-input text-xs mt-1" required></label>
                <label class="text-[9px] font-semibold text-slate-600">Low average (%)
                  <input id="warningMinGrade" type="number" min="0" max="100" step="0.5" value="${criteria.minAverageGrade}" class="campus-input text-xs mt-1" required></label>
                <button class="btn-secondary col-span-3 w-full text-xs">Save warning criteria</button>
              </form>
              ${warnings.length ? warnings.map(w => `
                <div class="border-t border-slate-100 pt-3 space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <div><p class="text-xs font-bold text-slate-800">${this.esc(w.studentName)} · ${this.esc(w.studentId)}</p>
                      <p class="text-[10px] text-slate-500">${this.esc(w.courseCode)} · ${this.esc(w.category.replace(/_/g, " "))}</p></div>
                    <span class="text-[9px] uppercase font-bold text-amber-700">${this.esc(w.status)}</span>
                  </div>
                  <p class="text-[11px] text-slate-700">${this.esc(w.message)} ${this.esc(w.evidence)}</p>
                  ${w.followUpNote ? `<p class="text-[10px] text-blue-700">Last follow-up: ${this.esc(w.followUpStatus)} · ${this.esc(w.followUpNote)}</p>` : ""}
                  <div class="grid grid-cols-[1fr_2fr] gap-2">
                    <select id="warningStatus${w.id}" class="campus-input text-[10px]"><option value="reviewed">Reviewed</option><option value="resolved">Resolved</option></select>
                    <input id="warningNote${w.id}" maxlength="2000" class="campus-input text-[10px]" placeholder="Record follow-up action" required>
                  </div>
                  <button onclick="App.updateAcademicWarning(${w.id})" class="btn-secondary w-full text-[10px]">Save follow-up</button>
                </div>`).join("") : this.empty("No warnings to review", "Run a scan to assess current attendance and assignment data.")}
          </div>
        </div>
      </div>`;
  },

  // ----------------------------------------------------------- 46 Security
  renderScreen46: function() {
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.header("Admin Control & Security", 33)}
        <div class="p-4 space-y-3">
          <form onsubmit="App.changePassword(event)" class="campus-card p-4 space-y-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Change my password</h3>
            <input id="currentLecturerPassword" type="password" required autocomplete="current-password" class="campus-input text-xs" placeholder="Current password">
            <input id="newLecturerPassword" type="password" required autocomplete="new-password" class="campus-input text-xs" placeholder="New password">
            <input id="confirmLecturerPassword" type="password" required autocomplete="new-password" class="campus-input text-xs" placeholder="Confirm new password">
            <p class="text-[10px] text-slate-500">Use 8+ characters with uppercase, lowercase, a number and a symbol.</p>
            <button class="btn-primary w-full text-xs">Update password</button>
          </form>
          <button onclick="App.handleLogout()" class="btn-secondary w-full text-xs">Sign out</button>
        </div>
      </div>`;
  }
};
