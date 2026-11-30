// ==========================================================================
// Smart Campus Mobile Application - Lecturer Screens (Screens 19 to 32)
// All content comes from the signed-in lecturer's account and the courses the
// registrar assigned to them (CampusData.users.lecturer / CampusData.courses).
// ==========================================================================

const LecturerScreens = {
  _esc: function(v) { return App.escapeHtml(v === undefined || v === null ? "" : v); },

  _back: function(title, to, right) {
    return `
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(${to || 19})" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-sm font-bold text-slate-900">${title}</h1>
          </div>
          ${right || ""}
        </div>`;
  },

  _empty: function(title, text) {
    return `<div class="campus-card p-6 text-center">
        <h4 class="text-xs font-bold text-slate-700">${title}</h4>
        <p class="text-[11px] text-slate-500 mt-1">${text}</p>
      </div>`;
  },

  _noCourses: function() {
    return this._empty("No courses assigned yet", "The registrar assigns the courses you teach. They will appear here once assigned.");
  },

  _courses: function() { return CampusData.courses || []; },

  _selectedCourse: function() {
    const list = this._courses();
    return list.find(c => c.code === App.state.selectedCourseCode) || list[0] || null;
  },

  _courseOptions: function(selectedCode) {
    return this._courses().map(c =>
      `<option value="${this._esc(c.code)}" ${c.code === selectedCode ? "selected" : ""}>${this._esc(c.code)}: ${this._esc(c.title)}</option>`
    ).join("");
  },

  _ensureRoster: function(course) {
    if (course && CampusData.roster && CampusData.roster[course.id] === undefined) {
      CampusData.roster[course.id] = null; // mark as loading so we only ask once
      App.loadRoster(course.id);
    }
  },

  _courseCard: function(c) {
    const color = c.color || "#2563EB";
    return `
      <div onclick="App.state.selectedCourseCode='${this._esc(c.code)}'; App.navigateTo(23)" class="campus-card p-3.5 cursor-pointer border-l-4" style="border-left-color:${this._esc(color)}">
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold px-2.5 py-1 rounded-lg text-white" style="background:${this._esc(color)}">${this._esc(c.code)}</span>
          <span class="text-[11px] text-slate-500 font-semibold">${c.students || 0} students</span>
        </div>
        <h4 class="text-xs font-bold text-slate-900 mt-2">${this._esc(c.title)}</h4>
        <p class="text-[11px] text-slate-500">${this._esc(c.department)} • ${c.credits} credits • ${this._esc(c.semesterText || "")}</p>
      </div>`;
  },

  // Screen 19: Lecturer Dashboard
  renderScreen19: function() {
    const lecturer = CampusData.users.lecturer;
    const courses = this._courses();
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="bg-gradient-to-r from-[#0F1E36] to-[#1E3A8A] text-white p-5 pt-3 rounded-b-3xl shadow-lg">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-3">
              ${App.avatarHtml(lecturer, "w-11 h-11 rounded-2xl text-sm")}
              <div>
                <p class="text-[11px] text-blue-200 uppercase font-semibold tracking-wider">Faculty Portal</p>
                <h1 class="text-base font-bold text-white">${this._esc(lecturer.name)}</h1>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="App.navigateTo(31)" class="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
              </button>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 text-center">
            <div>
              <span class="text-[10px] text-blue-200 block uppercase font-medium">Active Courses</span>
              <span class="text-sm font-extrabold text-white">${courses.length}</span>
            </div>
            <div class="border-l border-white/15">
              <span class="text-[10px] text-blue-200 block uppercase font-medium">Total Students</span>
              <span class="text-sm font-extrabold text-teal-300">${CampusData.totalStudents || 0}</span>
            </div>
          </div>
        </div>

        <div class="p-4 space-y-4">
          <div class="campus-card p-4">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">My Courses</h3>
              <button onclick="App.navigateTo(22)" class="text-xs text-blue-600 font-semibold">View All →</button>
            </div>
            <div class="space-y-2">
              ${courses.length ? courses.slice(0, 3).map(c => this._courseCard(c)).join("") : this._noCourses()}
            </div>
          </div>

          ${courses.length ? `
          <button onclick="App.navigateTo(24)" class="btn-primary w-full text-xs">Attendance Reports</button>` : ""}
          ${courses.length ? `
          <button onclick="App.navigateTo(59)" class="w-full p-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm">Start Lecture Pulse · Live check-in</button>` : ""}
          ${courses.length ? `
          <button onclick="App.navigateTo(61)" class="w-full p-3 rounded-xl bg-white border border-slate-200 text-left text-xs font-semibold text-slate-800">Assignments · Create and grade</button>` : ""}
          ${courses.length ? `
          <button onclick="App.navigateTo(66)" class="w-full p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-left text-xs font-semibold text-indigo-800">Anonymous course feedback results</button>` : ""}
          <button onclick="App.navigateTo(62)" class="w-full p-3 rounded-xl bg-amber-50 border border-amber-200 text-left text-xs font-semibold text-amber-800">Lost and Found · Report a lost or found item</button>
          <div class="campus-card p-4 space-y-2.5">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Teaching Resources</h3>
            <button onclick="App.navigateTo(26)" class="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs font-semibold text-slate-800">Upload learning material</button>
            <button onclick="App.navigateTo(27)" class="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs font-semibold text-slate-800">Manage my materials</button>
            <button onclick="App.navigateTo(28)" class="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs font-semibold text-slate-800">Publish course announcement</button>
          </div>
        </div>
      </div>
    `;
  },

  // Screen 20: Lecturer Profile
  renderScreen20: function() {
    const lecturer = CampusData.users.lecturer;
    const row = (k, v) => `<div class="flex justify-between"><span class="text-slate-500">${k}:</span><span class="font-medium text-slate-800 text-right">${this._esc(v || "—")}</span></div>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="bg-gradient-to-b from-[#0F1E36] to-[#1E293B] text-white p-6 pt-4 rounded-b-3xl shadow-md text-center">
          <div class="flex items-center justify-between mb-4">
            <h1 class="text-sm font-bold tracking-wide uppercase text-slate-300">Faculty Profile</h1>
            <button onclick="App.navigateTo(32)" class="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white text-xs">⚙</button>
          </div>
          <div class="flex justify-center mb-3">${App.avatarHtml(lecturer, "w-20 h-20 rounded-3xl text-2xl")}</div>
          <h2 class="text-base font-bold text-white">${this._esc(lecturer.name)}</h2>
          <p class="text-xs text-teal-300 font-medium">${this._esc(lecturer.title)}</p>
          <span class="inline-block mt-2 px-3 py-0.5 rounded-full bg-teal-500/20 text-teal-200 text-[11px] font-semibold border border-teal-400/30">
            ${this._esc(lecturer.id)} • ${this._esc(lecturer.department)}
          </span>
        </div>
        <div class="p-4 space-y-3.5">
          <div class="campus-card p-4 space-y-2.5 text-xs">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 pb-1 border-b border-slate-100">Details</h3>
            ${row("Faculty", lecturer.faculty)}
            ${row("Department", lecturer.department)}
            ${row("Office", lecturer.office)}
            ${row("Institutional Email", lecturer.email)}
            ${row("Contact Email", lecturer.contactEmail)}
            ${row("Phone", lecturer.phone)}
            ${row("Courses Assigned", String(this._courses().length))}
          </div>
          <button onclick="App.navigateTo(32)" class="btn-secondary w-full text-xs">Account Security</button>
        </div>
      </div>
    `;
  },

  // Screen 21: Teaching Timetable
  renderScreen21: function() {
    const rows = CampusData.lecturerTimetable || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("My Teaching Timetable")}
        <div class="p-4 space-y-3">
          ${rows.length ? rows.map(t => `
            <div class="campus-card p-3.5">
              <h4 class="text-xs font-bold text-slate-900">${this._esc(t.course)} ${this._esc(t.title)}</h4>
              <p class="text-[11px] text-slate-500">${this._esc(t.time)} • ${this._esc(t.room)}</p>
            </div>`).join("") : this._empty("No timetable published", "Class times have not been scheduled for your courses yet.")}
        </div>
      </div>
    `;
  },

  // Screen 22: My Courses
  renderScreen22: function() {
    const courses = this._courses();
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("My Courses")}
        <div class="p-4 space-y-3">
          ${courses.length ? courses.map(c => this._courseCard(c)).join("") : this._noCourses()}
        </div>
      </div>
    `;
  },

  // Screen 23: Lecturer Course Details
  renderScreen23: function() {
    const c = this._selectedCourse();
    if (!c) {
      return `<div class="min-h-full flex flex-col bg-slate-50 pb-16">${this._back("Course Details", 22)}<div class="p-4">${this._noCourses()}</div></div>`;
    }
    this._ensureRoster(c);
    const roster = (CampusData.roster || {})[c.id];
    const color = c.color || "#2563EB";
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="p-5 pt-3 text-white rounded-b-3xl shadow-md" style="background:${this._esc(color)}">
          <button onclick="App.navigateTo(22)" class="text-xs font-semibold text-white/80 mb-2">← My Courses</button>
          <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold">${this._esc(c.code)}</span>
          <h1 class="text-base font-bold mt-1">${this._esc(c.title)}</h1>
          <p class="text-[11px] text-white/80">${this._esc(c.department)} • ${c.credits} credits • ${this._esc(c.semesterText || "")}</p>
        </div>
        <div class="p-4 space-y-3">
          ${c.description ? `<div class="campus-card p-4"><h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">About</h3><p class="text-xs text-slate-600">${this._esc(c.description)}</p></div>` : ""}
          <div class="campus-card p-4">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Enrolled Students</h3>
              <span class="text-[11px] text-slate-500">${c.students || 0}</span>
            </div>
            ${roster === undefined || roster === null ? `<p class="text-[11px] text-slate-500">Loading students…</p>`
              : roster.length ? `<div class="space-y-2">${roster.map(s => `
                <div class="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <h4 class="text-xs font-bold text-slate-900">${this._esc(s.name)}</h4>
                  <p class="text-[10px] text-slate-500 font-mono">${this._esc(s.id)} • Year ${this._esc(s.yearLevel)}</p>
                  <p class="text-[10px] text-slate-400">${this._esc(s.program)}</p>
                </div>`).join("")}</div>`
              : `<p class="text-[11px] text-slate-500">No students are enrolled in this course yet.</p>`}
          </div>
          <button onclick="App.navigateTo(24)" class="btn-primary w-full text-xs">Attendance Reports</button>
        </div>
      </div>
    `;
  },

  // Screen 24: Class Attendance
  renderScreen24: function() {
    const c = this._selectedCourse();
    if (!c) {
      return `<div class="min-h-full flex flex-col bg-slate-50 pb-16">${this._back("Class Attendance", 19)}<div class="p-4">${this._noCourses()}</div></div>`;
    }
    this._ensureRoster(c);
    const roster = (CampusData.roster || {})[c.id];
    if (Array.isArray(roster) && CampusData.attendanceCourseId !== c.id) {
      CampusData.attendanceCourseId = c.id;
      CampusData.attendanceStudents = roster.map(s => ({ id: s.id, name: s.name, status: "present" }));
    }
    const students = CampusData.attendanceCourseId === c.id ? (CampusData.attendanceStudents || []) : [];
    const stBtn = (idx, key, label, active, cls) =>
      `<button type="button" onclick="App.setAttendanceStatus(${idx}, '${key}')" id="att-${key}-${idx}" class="px-2 py-0.5 rounded-lg text-[10px] font-bold ${active ? cls : "bg-slate-100 text-slate-500"}">${label}</button>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Class Attendance", 19)}
        <div class="p-4 space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Course</label>
            <select class="campus-input text-xs" onchange="App.state.selectedCourseCode=this.value; App.render()">${this._courseOptions(c.code)}</select>
          </div>
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">${students.length} Students</h3>
            ${students.length ? `<button onclick="App.markAllPresent()" class="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-[11px] rounded-lg border border-emerald-200">Mark All Present</button>` : ""}
          </div>
          ${!Array.isArray(roster) ? `<p class="text-[11px] text-slate-500">Loading students…</p>`
            : students.length ? students.map((st, idx) => `
            <div class="campus-card p-3 flex items-center justify-between">
              <div class="min-w-0">
                <h4 class="text-xs font-bold text-slate-900">${this._esc(st.name)}</h4>
                <p class="text-[10px] text-slate-400 font-mono">${this._esc(st.id)}</p>
              </div>
              <div class="flex gap-1">
                ${stBtn(idx, "present", "P", st.status === "present", "bg-emerald-500 text-white")}
                ${stBtn(idx, "late", "L", st.status === "late", "bg-amber-500 text-white")}
                ${stBtn(idx, "absent", "A", st.status === "absent", "bg-red-500 text-white")}
              </div>
            </div>`).join("") : this._empty("No students enrolled", "There is nobody to mark for this course yet.")}
          <p class="text-[10px] text-slate-400 text-center">Attendance marks are not saved yet.</p>
        </div>
      </div>
    `;
  },

  // Screen 25: Attendance Summary
  renderScreen25: function() {
    const s = CampusData.attendanceStudents || [];
    const count = k => s.filter(x => x.status === k).length;
    const stat = (label, n, cls) => `<div class="campus-card p-3 text-center"><span class="text-[10px] text-slate-500 block uppercase">${label}</span><span class="text-lg font-extrabold ${cls}">${n}</span></div>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Attendance Summary", 19)}
        <div class="p-4 space-y-3">
          ${s.length ? `<div class="grid grid-cols-3 gap-2">
            ${stat("Present", count("present"), "text-emerald-600")}
            ${stat("Late", count("late"), "text-amber-600")}
            ${stat("Absent", count("absent"), "text-red-600")}
          </div><p class="text-[10px] text-slate-400 text-center">Current session only — not saved yet.</p>`
          : this._empty("No attendance taken", "Open Class Attendance and mark a course to see a summary here.")}
          <button onclick="App.navigateTo(24)" class="btn-secondary w-full text-xs">Go to Class Attendance</button>
        </div>
      </div>
    `;
  },

  // Screen 26: Upload Learning Materials
  renderScreen26: function() {
    const c = this._selectedCourse();
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Upload Learning Materials", 19)}
        <div class="p-4">
          ${c ? `
          <form onsubmit="LecturerScreens.uploadMaterial(event)" class="campus-card p-4 space-y-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Course</label>
              <select id="materialCourseId" class="campus-input text-xs">${this._courses().map(course =>
                `<option value="${course.id}" ${course.id === c.id ? "selected" : ""}>${this._esc(course.code)}: ${this._esc(course.title)}</option>`).join("")}</select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Title</label>
              <input id="materialTitle" type="text" maxlength="160" class="campus-input text-xs" placeholder="e.g. Week 1 notes" required>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">File (up to 10 MB)</label>
              <input id="materialFile" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt" class="campus-input text-xs" required>
            </div>
            <p class="text-[10px] text-slate-400">PDF, PowerPoint, Word, Excel, or text files.</p>
            <button id="materialSubmit" type="submit" class="btn-primary w-full text-xs">Upload Material</button>
          </form>` : this._noCourses()}
        </div>
      </div>
    `;
  },

  uploadMaterial: async function(event) {
    event.preventDefault();
    const file = document.getElementById("materialFile").files[0];
    if (!file) return App.showToast("Choose a file to upload.");
    const form = new FormData();
    form.append("courseId", document.getElementById("materialCourseId").value);
    form.append("title", document.getElementById("materialTitle").value.trim());
    form.append("file", file);
    const button = document.getElementById("materialSubmit");
    App.setBusy(button, true, "Uploading...");
    try {
      await Api.upload("/materials", form);
      App.showToast("Learning material uploaded");
      App.navigateTo(27);
      await App.reload();
    } catch (e) {
      App.showToast(e.message || "Upload failed.");
    } finally {
      App.setBusy(button, false);
    }
  },

  // Screen 27: Manage Learning Materials
  renderScreen27: function() {
    const res = CampusData.resources || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Manage Learning Materials", 19, `<button onclick="App.navigateTo(26)" class="text-xs text-blue-600 font-semibold">+ Upload</button>`)}
        <div class="p-4 space-y-3">
          ${res.length ? res.map(r => `
            <div class="campus-card p-3.5 flex items-center justify-between gap-2"><div class="min-w-0"><h4 class="text-xs font-bold text-slate-900">${this._esc(r.title)}</h4>
            <p class="text-[11px] text-slate-500">${this._esc(r.course || "")} • ${this._esc(r.filename || "")}</p></div>
            <button onclick="App.downloadCampusFile('materials', ${r.id})" class="text-[10px] font-semibold text-blue-700 px-2 py-1 bg-blue-50 rounded-lg flex-shrink-0">Download</button></div>`).join("")
            : this._empty("No materials yet", "Learning materials you upload will be listed here.")}
        </div>
      </div>
    `;
  },

  // Screen 28: Create Course Announcement
  renderScreen28: function() {
    const c = this._selectedCourse();
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Course Announcement", 19)}
        <div class="p-4">
          ${c ? `
          <form onsubmit="LecturerScreens.postAnnouncement(event)" class="campus-card p-4 space-y-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Course</label>
              <select id="announcementCourseId" class="campus-input text-xs">${this._courses().map(course =>
                `<option value="${course.id}" ${course.id === c.id ? "selected" : ""}>${this._esc(course.code)}: ${this._esc(course.title)}</option>`).join("")}</select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Title</label>
              <input id="announcementTitle" type="text" maxlength="160" class="campus-input text-xs" required>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Message</label>
              <textarea id="announcementContent" maxlength="5000" rows="4" class="campus-input text-xs" required></textarea>
            </div>
            <button id="announcementSubmit" type="submit" class="btn-primary w-full text-xs">Post Announcement</button>
          </form>` : this._noCourses()}
        </div>
      </div>
    `;
  },

  postAnnouncement: async function(event) {
    event.preventDefault();
    const button = document.getElementById("announcementSubmit");
    App.setBusy(button, true, "Publishing...");
    try {
      await Api.post("/announcements", {
        courseId: parseInt(document.getElementById("announcementCourseId").value, 10),
        title: document.getElementById("announcementTitle").value.trim(),
        content: document.getElementById("announcementContent").value.trim()
      });
      App.showToast("Announcement published");
      App.navigateTo(19);
      await App.reload();
    } catch (e) {
      App.showToast(e.message || "Could not publish announcement.");
    } finally {
      App.setBusy(button, false);
    }
  },

  // Screen 29: Class & Exam Information
  renderScreen29: function() {
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Exam Duties & Invigilation", 19)}
        <div class="p-4">${this._empty("No exam duties", "Examinations and invigilation duties will appear here once scheduled.")}</div>
      </div>
    `;
  },

  // Screen 30: Student Academic Overview
  renderScreen30: function() {
    const courses = this._courses();
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Student Overview", 19)}
        <div class="p-4 space-y-3">
          ${courses.length ? `<p class="text-[11px] text-slate-500">Choose a course to see its enrolled students.</p>` + courses.map(c => this._courseCard(c)).join("") : this._noCourses()}
        </div>
      </div>
    `;
  },

  // Screen 31: Lecturer Messages
  renderScreen31: function() {
    const msgs = CampusData.messages || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Messages", 19)}
        <div class="p-4 space-y-3">
          ${msgs.length ? msgs.map(m => `
            <div class="campus-card p-3.5"><h4 class="text-xs font-bold text-slate-900">${this._esc(m.name || m.from || "")}</h4>
            <p class="text-[11px] text-slate-500">${this._esc(m.text || m.preview || "")}</p></div>`).join("")
            : this._empty("No messages", "Messages from your students will appear here.")}
        </div>
      </div>
    `;
  },

  // Screen 32: Lecturer Settings (change password)
  renderScreen32: function() {
    const u = CampusData.users.lecturer;
    return `
      <div class="min-h-full flex flex-col justify-between p-5 bg-slate-50 text-slate-900 pb-16">
        <div>
          <div class="flex items-center gap-2 pt-2 mb-4">
            <button onclick="App.navigateTo(19)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-base font-bold text-slate-900">Lecturer Account Security</h1>
          </div>

          <form onsubmit="App.changePassword(event)" class="campus-card p-4 space-y-3">
            <div>
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Change password</h3>
              <p class="text-[10px] text-slate-500 mt-1">Signed in as ${this._esc(u.name)} (${this._esc(u.id)}). You can change only this account's password.</p>
            </div>
            <div>
              <label for="currentLecturerPassword" class="block text-xs font-semibold text-slate-700 mb-1">Current password</label>
              <input id="currentLecturerPassword" type="password" class="campus-input text-xs" autocomplete="current-password" required>
            </div>
            <div>
              <label for="newLecturerPassword" class="block text-xs font-semibold text-slate-700 mb-1">New password</label>
              <input id="newLecturerPassword" type="password" class="campus-input text-xs" autocomplete="new-password" minlength="8" required>
            </div>
            <div>
              <label for="confirmLecturerPassword" class="block text-xs font-semibold text-slate-700 mb-1">Confirm new password</label>
              <input id="confirmLecturerPassword" type="password" class="campus-input text-xs" autocomplete="new-password" minlength="8" required>
            </div>
            <p class="text-[10px] text-slate-500">Use at least 8 characters, including uppercase and lowercase letters, a number, and a symbol.</p>
            <button type="submit" class="btn-primary w-full text-xs">Update password</button>
          </form>
        </div>

        <div class="pt-4">
          <button onclick="App.handleLogout()" class="btn-navy w-full text-xs">
            Sign Out of Lecturer Account
          </button>
        </div>
      </div>
    `;
  },

  // Screen 59: Create a live session or monitor the current class.
  renderScreen59: function() {
    const pulse = CampusData.lecturePulse || {};
    const session = pulse.lecturerSession;
    const history = CampusData.lecturePulseHistory || [];
    if (!session) {
      const courses = this._courses();
      const selected = this._selectedCourse();
      return `
        <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
          ${this._back("Lecture Pulse", 19)}
          <div class="p-4 space-y-3">
            ${courses.length ? `
              <div class="campus-card p-4 space-y-3">
                <div>
                  <h2 class="text-sm font-bold text-slate-900">Start a live class check-in</h2>
                  <p class="text-[11px] text-slate-500 mt-1">Students in the course can check in and respond to a quick confidence poll.</p>
                </div>
                <div>
                  <label for="pulseCourseId" class="block text-xs font-semibold text-slate-700 mb-1">Course</label>
                  <select id="pulseCourseId" class="campus-input text-xs">${courses.map(c =>
                    `<option value="${c.id}" ${selected && c.id === selected.id ? "selected" : ""}>${this._esc(c.code)}: ${this._esc(c.title)}</option>`).join("")}</select>
                </div>
                <button id="pulseStartButton" onclick="App.startLecturePulse()" class="btn-primary w-full text-xs">Start session</button>
              </div>
            ` : this._noCourses()}
            <div class="campus-card p-4 space-y-3">
              <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Recent sessions</h2>
              ${history.length ? history.map(item => `
                <div class="border-t border-slate-100 pt-3 first:border-0 first:pt-0">
                  <div class="flex items-start justify-between gap-2">
                    <div><p class="text-xs font-bold text-slate-800">${this._esc(item.courseCode)} · ${this._esc(item.courseTitle)}</p>
                      <p class="text-[10px] text-slate-500">${this._esc(item.startedAt)} · ${item.attendanceCount} checked in · ${item.responseCount} responses</p></div>
                    <span class="text-[9px] uppercase font-bold ${item.status === "active" ? "text-emerald-700" : "text-slate-400"}">${this._esc(item.status)}</span>
                  </div>
                  <p class="text-[10px] text-slate-500 mt-1">Understanding: ${item.confidence.unsure} need help · ${item.confidence.getting_it} getting it · ${item.confidence.confident} confident</p>
                </div>`).join("") : `<p class="text-[11px] text-slate-500">Completed sessions and anonymous response totals will appear here.</p>`}
            </div>
          </div>
        </div>
      `;
    }

    const attendees = session.attendance || [];
    const confidence = session.confidence || {};
    const totalVotes = (confidence.unsure || 0) + (confidence.getting_it || 0) + (confidence.confident || 0);
    const answer = (label, key, color) => {
      const count = confidence[key] || 0;
      const percent = totalVotes ? Math.round(count * 100 / totalVotes) : 0;
      return `
        <div class="space-y-1">
          <div class="flex justify-between text-[11px]"><span class="font-semibold text-slate-700">${label}</span><span class="text-slate-500">${count} · ${percent}%</span></div>
          <div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full ${color}" style="width:${percent}%"></div></div>
        </div>`;
    };
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Lecture Pulse", 19)}
        <div class="p-4 space-y-3">
          <div class="campus-card p-4 text-center text-white" style="background:linear-gradient(135deg,#0F1E36,#0F766E)">
            <p class="text-[10px] uppercase tracking-wider text-teal-100 font-bold">${this._esc(session.courseCode)} · ${this._esc(session.courseTitle)}</p>
            <p class="text-[10px] uppercase tracking-widest text-white/70 mt-4">Share this class code</p>
            <p class="text-4xl font-extrabold tracking-widest my-2">${this._esc(session.code)}</p>
            <p class="text-[10px] text-white/70">Students enter it from their dashboard to check in.</p>
            ${Phase2.qrBlock(session)}
            <span class="inline-flex mt-3 px-2.5 py-1 rounded-full text-[10px] font-bold ${session.status === "active" ? "bg-emerald-300/20 text-emerald-100" : "bg-white/15 text-white/80"}">${session.status === "active" ? "SESSION LIVE" : "SESSION CLOSED"}</span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div class="campus-card p-3 text-center"><span class="block text-[10px] uppercase text-slate-500">Checked in</span><strong class="text-xl text-teal-700">${attendees.length}</strong><span class="text-[10px] text-slate-400"> / ${session.expectedStudents}</span></div>
            <div class="campus-card p-3 text-center"><span class="block text-[10px] uppercase text-slate-500">Poll responses</span><strong class="text-xl text-blue-700">${totalVotes}</strong></div>
          </div>

          <div class="campus-card p-4 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Class confidence</h3>
              <button onclick="App.refreshLecturePulse()" class="text-[10px] font-bold text-blue-700">Refresh</button>
            </div>
            ${answer("Need more explanation", "unsure", "bg-amber-400")}
            ${answer("Getting it", "getting_it", "bg-blue-500")}
            ${answer("Confident", "confident", "bg-emerald-500")}
            <p class="text-[10px] text-slate-400">Responses are shown as group totals, without student names.</p>
          </div>

          <div class="campus-card p-4 space-y-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Checked-in students</h3>
            ${attendees.length ? attendees.map(st => `
              <div class="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                <div><p class="text-xs font-semibold text-slate-800">${this._esc(st.name)}</p><p class="text-[10px] font-mono text-slate-400">${this._esc(st.id)}</p></div>
                <span class="text-[10px] text-slate-400">${this._esc(st.checkedInAt)}</span>
              </div>`).join("") : `<p class="text-[11px] text-slate-500">Waiting for students to check in.</p>`}
          </div>

          ${session.status === "active" ? `<button id="pulseCloseButton" onclick="App.closeLecturePulse()" class="w-full py-3 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700">End class session</button>` : `<button onclick="App.startAnotherLecturePulse()" class="btn-secondary w-full text-xs">View session history / start another</button>`}
        </div>
      </div>
    `;
  },

  renderScreen61: function() {
    const courses = this._courses();
    const assignments = CampusData.assignments || [];
    const selected = this._selectedCourse();
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Assignments", 19)}
        <div class="p-4 space-y-3">
          ${courses.length ? `
            <form onsubmit="LecturerScreens.createAssignment(event)" class="campus-card p-4 space-y-2.5">
              <h2 class="text-xs font-bold text-slate-800">Publish an assignment</h2>
              <select id="assignmentCourse" class="campus-input text-xs" required>${courses.map(c =>
                `<option value="${c.id}" ${selected && selected.id === c.id ? "selected" : ""}>${this._esc(c.code)}: ${this._esc(c.title)}</option>`).join("")}</select>
              <input id="assignmentTitle" maxlength="160" class="campus-input text-xs" placeholder="Assignment title" required>
              <textarea id="assignmentInstructions" maxlength="5000" rows="3" class="campus-input text-xs" placeholder="Instructions and submission requirements" required></textarea>
              <div class="grid grid-cols-2 gap-2">
                <input id="assignmentDueAt" type="datetime-local" class="campus-input text-xs" required>
                <input id="assignmentMaxScore" type="number" min="0.01" max="10000" step="0.01" value="100" class="campus-input text-xs" aria-label="Maximum score" required>
              </div>
              <button id="assignmentCreateButton" type="submit" class="btn-primary w-full text-xs">Publish assignment</button>
            </form>
          ` : this._noCourses()}

          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Published assignments and submissions</h2>
          ${assignments.length ? assignments.map(a => `
            <div class="campus-card p-4 space-y-2.5">
              <div><p class="text-[10px] font-bold text-blue-700">${this._esc(a.courseCode)} · ${this._esc(a.courseTitle)}</p><h3 class="text-sm font-bold text-slate-900">${this._esc(a.title)}</h3></div>
              <p class="text-[10px] text-slate-500">Due ${this._esc(a.dueAt)} · Maximum ${this._esc(a.maxScore)} points</p>
              <p class="text-[11px] text-slate-600 whitespace-pre-line">${this._esc(a.instructions)}</p>
              ${a.submissions.length ? a.submissions.map(sub => `
                <div class="border-t border-slate-100 pt-2.5 space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <div><p class="text-xs font-semibold text-slate-800">${this._esc(sub.studentName)}</p><p class="text-[10px] text-slate-500 font-mono">${this._esc(sub.studentId)} · Revision ${sub.revision} · ${this._esc(sub.submittedAt)}</p></div>
                    <button onclick="App.downloadCampusFile('assignment-submissions', ${sub.id})" class="text-[10px] font-bold text-blue-700">Download</button>
                  </div>
                  <form onsubmit="LecturerScreens.gradeAssignment(event, ${sub.id})" class="grid grid-cols-[90px_1fr_auto] gap-1.5 items-end">
                    <label class="text-[10px] text-slate-500">Grade / ${this._esc(a.maxScore)}
                      <input name="grade" type="number" min="0" max="${this._esc(a.maxScore)}" step="0.01" value="${sub.grade === null ? "" : this._esc(sub.grade)}" class="campus-input text-xs" required>
                    </label>
                    <label class="text-[10px] text-slate-500">Feedback
                      <input name="feedback" maxlength="5000" value="${this._esc(sub.feedback || "")}" class="campus-input text-xs" placeholder="Optional feedback">
                    </label>
                    <button type="submit" class="px-2.5 py-2 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">Save</button>
                  </form>
                </div>
              `).join("") : `<p class="text-[11px] text-slate-500">No submissions yet.</p>`}
            </div>
          `).join("") : this._empty("No assignments published", "Create an assignment above for one of your courses.")}
        </div>
      </div>
    `;
  },

  renderScreen66: function() {
    const evaluations = CampusData.lecturerEvaluations || [];
    const results = CampusData.evaluationResults || {};
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this._back("Course Feedback Results", 19)}
        <div class="p-4 space-y-3">
          <p class="text-[11px] text-slate-600">Only aggregate results for your assigned courses are available. Results and comments remain hidden until five responses are received.</p>
          ${evaluations.length ? evaluations.map(e => {
            const r = results[e.id];
            return `<section class="campus-card p-4 space-y-2.5">
              <div><p class="text-[10px] font-bold text-blue-700">${this._esc(e.courseCode)} · ${this._esc(e.courseTitle)}</p>
                <h2 class="text-xs font-bold text-slate-900">${this._esc(e.title)}</h2>
                <p class="text-[10px] text-slate-500">${e.responseCount} responses${e.resultsSuppressed ? " · results suppressed" : ""}</p></div>
              <button onclick="App.loadLecturerEvaluationResults(${e.id})" class="btn-secondary w-full text-xs">Load anonymous aggregate results</button>
              ${r ? r.suppressed ? `<p class="text-[10px] text-amber-700">Results are suppressed until five responses are received.</p>` : `
                <div class="grid grid-cols-2 gap-2 text-[10px]">
                  ${Object.entries({ "Lesson clarity": r.averages.lessonClarity, "Communication": r.averages.communication, "Learning materials": r.averages.learningMaterials, "Engagement": r.averages.engagement }).map(([label, value]) => `<div class="rounded-lg bg-slate-50 p-2 text-slate-600">${label}<b class="float-right text-slate-900">${this._esc(value)} / 5</b></div>`).join("")}
                </div>
                ${r.comments.length ? `<div class="space-y-1"><h3 class="text-[10px] font-bold text-slate-700">Anonymous comments</h3>${r.comments.map(comment => `<p class="rounded-lg bg-slate-50 p-2 text-[10px] text-slate-700 whitespace-pre-line">${this._esc(comment)}</p>`).join("")}</div>` : `<p class="text-[10px] text-slate-500">No comments were provided.</p>`}` : ""}
            </section>`;
          }).join("") : this._empty("No course evaluations", "Evaluation results for your assigned courses will appear here.")}
        </div>
      </div>`;
  },

  createAssignment: async function(event) {
    event.preventDefault();
    const form = event.target;
    const button = document.getElementById("assignmentCreateButton");
    App.setBusy(button, true, "Publishing...");
    try {
      await Api.post("/assignments", {
        courseId: parseInt(document.getElementById("assignmentCourse").value, 10),
        title: document.getElementById("assignmentTitle").value.trim(),
        instructions: document.getElementById("assignmentInstructions").value.trim(),
        dueAt: document.getElementById("assignmentDueAt").value,
        maxScore: parseFloat(document.getElementById("assignmentMaxScore").value)
      });
      form.reset();
      App.showToast("Assignment published");
      await App.reload();
    } catch (e) {
      App.showToast(e.message);
    } finally {
      App.setBusy(button, false);
    }
  },

  gradeAssignment: async function(event, submissionId) {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const button = form.querySelector("button[type=submit]");
    App.setBusy(button, true, "Saving...");
    try {
      await Api.request("PUT", "/assignment-submissions/" + encodeURIComponent(submissionId) + "/grade", {
        grade: parseFloat(data.get("grade")),
        feedback: String(data.get("feedback") || "").trim()
      });
      App.showToast("Grade and feedback saved");
      await App.reload();
    } catch (e) {
      App.showToast(e.message);
    } finally {
      App.setBusy(button, false);
    }
  }
};
