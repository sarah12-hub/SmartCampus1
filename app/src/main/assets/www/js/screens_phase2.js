// ==========================================================================
// Smart Campus - phase 2 modules
//   * QR attendance for Lecture Pulse (display for lecturers, scan for students)
//   * Attendance reports (lecturer + registrar) built from real check-ins
//   * AI Academic Assistant, study plan / recommendations (students)
//   * Campus Intelligence dashboard (registrar)
// Everything here reads from the API; nothing is hard-coded sample data.
// ==========================================================================

const Phase2 = {
  esc: function(v) { return App.escapeHtml(v === undefined || v === null ? "" : v); },

  back: function(title, to, right) {
    return `
      <div class="screen-header">
        <div class="flex items-center gap-2">
          <button onclick="App.navigateTo(${to})" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600" aria-label="Back">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <h1 class="text-sm font-bold text-slate-900">${title}</h1>
        </div>
        ${right || ""}
      </div>`;
  },

  empty: function(title, text) {
    return `<div class="campus-card p-6 text-center"><h4 class="text-xs font-bold text-slate-700">${title}</h4><p class="text-[11px] text-slate-500 mt-1">${text}</p></div>`;
  },

  loading: function(text) {
    return `<div class="campus-card p-6 text-center"><p class="text-[11px] text-slate-500">${text || "Loading…"}</p></div>`;
  },

  pct: function(v) { return v === null || v === undefined ? "–" : v + "%"; },

  bar: function(percent, color) {
    const w = Math.max(0, Math.min(100, percent || 0));
    return `<div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full ${color || "bg-blue-500"}" style="width:${w}%"></div></div>`;
  },

  stat: function(label, value, cls) {
    return `<div class="campus-card p-3 text-center"><span class="block text-[10px] uppercase text-slate-500">${label}</span><strong class="text-lg ${cls || "text-slate-900"}">${this.esc(value)}</strong></div>`;
  },

  // Light formatting for assistant answers: escape first, then **bold** and line breaks.
  formatAnswer: function(text) {
    return this.esc(text).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
  },

  // ------------------------------------------------------------------ QR (lecturer)
  qrBlock: function(session) {
    if (session.status !== "active") return "";
    if (!session.qrPayload || session.qrExpired) {
      return `
        <div class="mt-4 bg-white/10 rounded-xl p-3">
          <p class="text-[11px] text-white/80">The QR code has expired.</p>
          <button id="qrRefreshButton" onclick="App.refreshQr()" class="mt-2 px-3 py-1.5 rounded-lg bg-white text-teal-800 text-[11px] font-bold">Show a new QR code</button>
        </div>`;
    }
    let svg = "";
    try { svg = QRGen.svg(session.qrPayload, 190); } catch (e) { svg = ""; }
    return `
      <div class="mt-4 flex flex-col items-center">
        <div class="bg-white p-2 rounded-xl shadow">${svg || "<p class='text-xs text-slate-700 p-6'>QR could not be drawn.</p>"}</div>
        <p class="text-[10px] text-white/80 mt-2">Students scan this in Smart Campus → Lecture Pulse.</p>
        <p class="text-[10px] text-white/80">Expires in <span id="qrCountdown" data-expires="${this.esc(session.qrExpiresAt)}">…</span></p>
        <button id="qrRefreshButton" onclick="App.refreshQr()" class="mt-2 px-3 py-1.5 rounded-lg bg-white/15 border border-white/25 text-white text-[11px] font-bold">Refresh QR code</button>
      </div>`;
  },

  // ------------------------------------------------------------------ attendance report
  attendanceBody: function(courses, selected, backTo) {
    const st = App.p2.attendance;
    const report = st.byCourse[selected.id];
    const select = `
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Course</label>
        <select class="campus-input text-xs" onchange="App.selectAttendanceCourse(this.value)">
          ${courses.map(c => `<option value="${c.id}" ${c.id === selected.id ? "selected" : ""}>${this.esc(c.code)}: ${this.esc(c.title)}</option>`).join("")}
        </select>
      </div>`;
    if (st.error && !report) {
      return `${select}<div class="campus-card p-4 text-xs text-red-700 bg-red-50 border-red-200">${this.esc(st.error)}</div>`;
    }
    if (!report) return `${select}${this.loading("Loading attendance…")}`;
    const atRisk = report.students.filter(s => s.atRisk).length;
    return `
      ${select}
      <div class="grid grid-cols-3 gap-2">
        ${this.stat("Classes held", report.sessionCount)}
        ${this.stat("Average", this.pct(report.averagePercent), "text-teal-700")}
        ${this.stat("Need follow-up", atRisk, atRisk ? "text-red-600" : "text-slate-900")}
      </div>
      <p class="text-[10px] text-slate-400">Counted from completed Lecture Pulse sessions. Check-ins are recorded by QR code or class code. "Needs follow-up" means ${report.absenceThreshold} or more missed classes (set in the early-warning settings). It is a prompt for a conversation, not a decision.</p>
      <div class="campus-card p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">${report.students.length} Students</h3>
          <button onclick="App.selectAttendanceCourse(${selected.id}, true)" class="text-[10px] font-bold text-blue-700">Refresh</button>
        </div>
        ${report.students.length ? report.students.map(s => `
          <div class="border-t border-slate-100 pt-2 first:border-0 first:pt-0">
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0"><p class="text-xs font-semibold text-slate-800 truncate">${this.esc(s.name)}</p><p class="text-[10px] font-mono text-slate-400">${this.esc(s.id)}</p></div>
              <div class="text-right"><p class="text-xs font-bold ${s.atRisk ? "text-red-600" : "text-slate-800"}">${this.pct(s.percent)}</p><p class="text-[10px] text-slate-400">${s.attended}/${s.sessions} attended</p></div>
            </div>
            <div class="mt-1">${this.bar(s.percent, s.atRisk ? "bg-red-500" : "bg-teal-500")}</div>
          </div>`).join("") : `<p class="text-[11px] text-slate-500">No students are enrolled in this course yet.</p>`}
      </div>
      <div class="campus-card p-4 space-y-2">
        <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Completed sessions</h3>
        ${report.sessions.length ? report.sessions.map(s => `
          <div class="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
            <span class="text-[11px] text-slate-700">${this.esc(s.date)}</span>
            <span class="text-[11px] font-semibold text-slate-800">${s.present} / ${s.expected} present</span>
          </div>`).join("") : `<p class="text-[11px] text-slate-500">No class has been completed yet. Start a Lecture Pulse session, then end it to record attendance.</p>`}
      </div>`;
  },

  renderAttendance: function(role) {
    const courses = CampusData.courses || [];
    const backTo = role === "staff" ? 33 : 19;
    if (!courses.length) {
      return `<div class="min-h-full flex flex-col bg-slate-50 pb-16">${this.back("Attendance Reports", backTo)}<div class="p-4">${this.empty("No courses", "There are no courses to report on yet.")}</div></div>`;
    }
    let selected = courses.find(c => c.code === App.state.selectedCourseCode) || courses[0];
    App.ensureAttendance(selected.id);
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.back("Attendance Reports", backTo)}
        <div class="p-4 space-y-3">
          ${this.attendanceBody(courses, selected, backTo)}
          ${role === "lecturer" ? `<button onclick="App.navigateTo(59)" class="w-full p-3 rounded-xl bg-teal-600 text-white text-xs font-bold">Start Lecture Pulse · take attendance</button>` : ""}
        </div>
      </div>`;
  },

  // ------------------------------------------------------------------ student: AI assistant
  renderAssistant: function() {
    const a = App.p2.assistant;
    const courses = CampusData.courses || [];
    App.ensureAssistant();
    const unavailable = a.status && !a.status.available;
    const bubble = m => m.role === "user"
      ? `<div class="flex justify-end"><div class="max-w-[85%] bg-blue-600 text-white rounded-2xl rounded-br-md px-3 py-2 text-xs">${this.formatAnswer(m.content)}</div></div>`
      : `<div class="flex justify-start"><div class="max-w-[90%] ${m.error ? "bg-red-50 border border-red-200 text-red-800" : "bg-white border border-slate-200 text-slate-800"} rounded-2xl rounded-bl-md px-3 py-2 text-xs">${this.formatAnswer(m.content)}</div></div>`;
    const starters = a.courseId
      ? ["Summarise the key ideas of this course", "Give me 5 practice questions", "Explain the hardest topic simply"]
      : ["Explain database normalization with an example", "Help me make a revision plan for this week"];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.back("AI Academic Assistant", 1)}
        <div class="p-4 space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Ask about</label>
            <select class="campus-input text-xs" onchange="App.setAssistantCourse(this.value)">
              <option value="" ${!a.courseId ? "selected" : ""}>General study help</option>
              ${courses.map(c => `<option value="${c.id}" ${String(c.id) === String(a.courseId) ? "selected" : ""}>${this.esc(c.code)}: ${this.esc(c.title)}</option>`).join("")}
            </select>
            <p class="text-[10px] text-slate-400 mt-1">For a course, the assistant uses its description and text notes your lecturer uploaded. It cannot see other students' data, marks of others, or exam answers.</p>
          </div>
          <div id="assistantChat" class="space-y-2 min-h-[160px]">
            ${a.loading ? this.loading("Loading conversation…") : ""}
            ${!a.loading && !a.messages.length ? `
              <div class="campus-card p-4"><p class="text-xs font-semibold text-slate-700">Try asking:</p>
                <div class="mt-2 space-y-1.5">${starters.map(s => `<button onclick="App.useAssistantPrompt(this.dataset.p)" data-p="${this.esc(s)}" class="w-full text-left text-[11px] p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">${this.esc(s)}</button>`).join("")}</div>
              </div>` : ""}
            ${a.messages.map(bubble).join("")}
            ${a.sending ? `<div class="flex justify-start"><div class="bg-white border border-slate-200 rounded-2xl px-3 py-2 text-xs text-slate-500">Thinking…</div></div>` : ""}
          </div>
          <form onsubmit="App.sendAssistant(event)" class="space-y-2">
            <textarea id="assistantInput" rows="3" maxlength="2000" class="campus-input text-xs" placeholder="Ask a question about your studies…" ${a.sending ? "disabled" : ""}>${this.esc(a.draft)}</textarea>
            <div class="flex gap-2">
              <button id="assistantSend" type="submit" class="btn-primary flex-1 text-xs" ${a.sending || unavailable ? "disabled" : ""}>Send</button>
              ${a.messages.length ? `<button type="button" onclick="App.clearAssistant()" class="btn-secondary text-xs px-3">Clear chat</button>` : ""}
            </div>
          </form>
          <p class="text-[10px] text-slate-400 text-center">AI answers can be wrong. Check important facts with your lecturer. Only you can see this conversation; clearing it deletes it.</p>
        </div>
      </div>`;
  },

  // ------------------------------------------------------------------ student: study plan
  renderStudyPlan: function() {
    const st = App.p2.plan;
    App.ensureStudyPlan();
    const levelStyle = { high: ["bg-red-100 text-red-700", "Needs attention"], medium: ["bg-amber-100 text-amber-800", "Worth a look"], low: ["bg-emerald-100 text-emerald-700", "On track"] };
    let body;
    if (st.error && !st.data) body = `<div class="campus-card p-4 text-xs text-red-700 bg-red-50">${this.esc(st.error)}</div>`;
    else if (!st.data) body = this.loading("Building your study plan…");
    else if (!st.data.courses.length) body = this.empty("No courses yet", "Your recommendations appear once you are registered for courses.");
    else body = st.data.courses.map(c => {
      const [cls, label] = levelStyle[c.level] || levelStyle.low;
      return `
        <div class="campus-card p-4 space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div><p class="text-xs font-bold text-slate-900">${this.esc(c.code)} · ${this.esc(c.title)}</p>
              <p class="text-[10px] text-slate-500">Attendance: ${this.pct(c.attendancePercent)}</p></div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${cls}">${label}</span>
          </div>
          ${c.reasons.length ? `<ul class="text-[11px] text-slate-600 list-disc pl-4 space-y-0.5">${c.reasons.map(r => `<li>${this.esc(r)}</li>`).join("")}</ul>` : `<p class="text-[11px] text-slate-500">Nothing in your records suggests extra support here. Keep going.</p>`}
          ${c.weakTopics.length ? `<div><p class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Topics to revisit</p>${c.weakTopics.map(t => `<p class="text-[11px] text-slate-700">• ${this.esc(t)}</p>`).join("")}</div>` : ""}
          <div>
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Learning materials</p>
            ${c.materials.length ? c.materials.map(m => `
              <button onclick="App.openPlanMaterial(${m.id}, ${JSON.stringify(m.filename).replace(/"/g, "&quot;")})" class="w-full flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 mb-1 text-left">
                <span class="text-[11px] font-semibold text-slate-800 truncate">${this.esc(m.title)}</span>
                <span class="text-[10px] ${m.viewed ? "text-slate-400" : "text-blue-700 font-bold"}">${m.viewed ? "Opened" : "New to you"}</span>
              </button>`).join("") : `<p class="text-[11px] text-slate-500">Your lecturer has not uploaded materials for this course yet.</p>`}
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${c.suggestedPrompts.map(p => `<button onclick="App.askAssistantAbout(${c.courseId}, this.dataset.p)" data-p="${this.esc(p)}" class="px-2 py-1 rounded-lg bg-blue-50 border border-blue-200 text-[10px] font-semibold text-blue-800">Ask AI: ${this.esc(p.length > 38 ? p.slice(0, 36) + "…" : p)}</button>`).join("")}
          </div>
        </div>`;
    }).join("");
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.back("My Study Plan", 1, `<button onclick="App.reloadStudyPlan()" class="text-[10px] font-bold text-blue-700">Refresh</button>`)}
        <div class="p-4 space-y-3">
          <p class="text-[11px] text-slate-500">Suggestions come from your own attendance, assignment marks and Lecture Pulse answers. They are study prompts, not judgements about you.</p>
          ${body}
        </div>
      </div>`;
  },

  // ------------------------------------------------------------------ registrar: campus intelligence
  renderIntelligence: function() {
    const st = App.p2.analytics;
    App.ensureAnalytics();
    const d = st.data;
    const f = st.filters;
    const filters = `
      <div class="campus-card p-3 grid grid-cols-2 gap-2">
        <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Department</label>
          <select class="campus-input text-xs" onchange="App.setAnalyticsFilter('departmentId', this.value)">
            <option value="">All</option>
            ${(CampusData.departments || []).map(x => `<option value="${x.id}" ${String(x.id) === String(f.departmentId) ? "selected" : ""}>${this.esc(x.code)}</option>`).join("")}
          </select></div>
        <div><label class="block text-[10px] font-semibold text-slate-600 mb-1">Semester</label>
          <select class="campus-input text-xs" onchange="App.setAnalyticsFilter('semester', this.value)">
            <option value="">All</option>
            <option value="1" ${f.semester === "1" ? "selected" : ""}>Semester 1</option>
            <option value="2" ${f.semester === "2" ? "selected" : ""}>Semester 2</option>
          </select></div>
      </div>`;
    let body;
    if (st.error && !d) body = `<div class="campus-card p-4 text-xs text-red-700 bg-red-50">${this.esc(st.error)}</div>`;
    else if (!d) body = this.loading("Gathering campus data…");
    else {
      const maxTrend = Math.max(1, ...d.attendance.trend.map(t => t.checkIns));
      const conf = d.pulse.confidence;
      const confTotal = Math.max(1, d.pulse.responses);
      body = `
        <div class="grid grid-cols-4 gap-2">
          ${this.stat("Students", d.totals.students)}${this.stat("Lecturers", d.totals.lecturers)}${this.stat("Depts", d.totals.departments)}${this.stat("Courses", d.totals.courses)}
        </div>
        <div class="grid grid-cols-3 gap-2">
          ${this.stat("Attendance", this.pct(d.attendance.percent), "text-teal-700")}
          ${this.stat("Open warnings", d.warnings.counts.open + d.warnings.counts.reviewed, "text-amber-600")}
          ${this.stat("Material views", d.resources.views, "text-blue-700")}
        </div>

        <div class="campus-card p-4 space-y-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Attendance trend (check-ins per month)</h3>
          ${d.attendance.trend.length ? d.attendance.trend.map(t => `
            <div><div class="flex justify-between text-[10px] text-slate-600"><span>${this.esc(t.month)}</span><span>${t.checkIns} check-ins · ${t.sessions} classes</span></div>
              ${this.bar(Math.round(t.checkIns * 100 / maxTrend), "bg-teal-500")}</div>`).join("") : `<p class="text-[11px] text-slate-500">No completed Lecture Pulse sessions yet.</p>`}
        </div>

        <div class="campus-card p-4 space-y-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Department performance</h3>
          ${d.departments.length ? d.departments.map(x => `
            <div><div class="flex justify-between text-[11px]"><span class="font-semibold text-slate-700">${this.esc(x.name)}</span><span class="text-slate-500">Avg grade ${this.pct(x.averageGradePercent)} · Attendance ${this.pct(x.attendancePercent)}</span></div>
              ${this.bar(x.averageGradePercent, "bg-blue-500")}</div>`).join("") : `<p class="text-[11px] text-slate-500">No courses match these filters.</p>`}
        </div>

        <div class="campus-card p-4 space-y-2">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Courses</h3>
            <button onclick="App.exportAnalyticsCsv()" class="text-[10px] font-bold text-blue-700">Export CSV</button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-[10px] text-left">
              <thead><tr class="text-slate-500 uppercase"><th class="py-1 pr-2">Course</th><th class="pr-2">Enr.</th><th class="pr-2">Att.</th><th class="pr-2">Grade</th><th class="pr-2">Warn.</th></tr></thead>
              <tbody>${d.courses.map(c => `<tr class="border-t border-slate-100"><td class="py-1 pr-2 font-semibold text-slate-800">${this.esc(c.code)}</td><td class="pr-2">${c.enrolled}</td><td class="pr-2">${this.pct(c.attendancePercent)}</td><td class="pr-2">${this.pct(c.averageGradePercent)}</td><td class="pr-2">${c.openWarnings}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        </div>

        <div class="campus-card p-4 space-y-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Lecture Pulse understanding (group totals)</h3>
          ${[["Need explanation", "unsure", "bg-amber-400"], ["Getting it", "getting_it", "bg-blue-500"], ["Confident", "confident", "bg-emerald-500"]].map(([l, k, c]) => `
            <div><div class="flex justify-between text-[11px]"><span>${l}</span><span class="text-slate-500">${conf[k]}</span></div>${this.bar(Math.round(conf[k] * 100 / confTotal), c)}</div>`).join("")}
          <p class="text-[10px] text-slate-400">${d.pulse.sessions} completed sessions · ${d.pulse.responses} responses. No student names are shown.</p>
        </div>

        <div class="campus-card p-4 space-y-1">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Academic warnings</h3>
          <p class="text-[11px] text-slate-600">Open ${d.warnings.counts.open} · Reviewed ${d.warnings.counts.reviewed} · Resolved ${d.warnings.counts.resolved}</p>
          ${Object.keys(d.warnings.byCategory).map(k => `<p class="text-[11px] text-slate-500">• ${this.esc(k.replace(/_/g, " "))}: ${d.warnings.byCategory[k]}</p>`).join("")}
        </div>

        <div class="campus-card p-4 space-y-1">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Student feedback</h3>
          ${d.feedback.length ? d.feedback.map(x => `<p class="text-[11px] text-slate-600">${this.esc(x.code)}: ${x.forms} form(s), ${x.responses} responses · ${x.averageRating === null ? "ratings hidden until 5 responses" : "average " + x.averageRating + " / 5"}</p>`).join("") : `<p class="text-[11px] text-slate-500">No evaluations published yet.</p>`}
        </div>

        <div class="campus-card p-4 space-y-1">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Service queues</h3>
          ${d.queue.length ? d.queue.map(x => `<p class="text-[11px] text-slate-600"><strong>${this.esc(x.service)}</strong>: ${x.waiting} waiting · ${x.completed} served · avg wait ${x.averageWaitMinutes === null ? "–" : x.averageWaitMinutes + " min"}</p>`).join("") : `<p class="text-[11px] text-slate-500">No queue services yet.</p>`}
        </div>

        <div class="campus-card p-4 space-y-1">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Learning resources &amp; assessment</h3>
          <p class="text-[11px] text-slate-600">${d.resources.materials} materials · ${d.resources.views} opens · ${d.assessment.assignments} assignments · ${d.assessment.submissions} submissions · ${d.assessment.graded} graded</p>
          ${d.resources.top.map(x => `<p class="text-[11px] text-slate-500">• ${this.esc(x.course)} · ${this.esc(x.title)} (${x.views})</p>`).join("")}
        </div>

        <div class="campus-card p-4 space-y-1">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Lecturer teaching activity</h3>
          ${d.lecturerActivity.length ? d.lecturerActivity.map(x => `<p class="text-[11px] text-slate-600"><strong>${this.esc(x.name)}</strong>: ${x.sessions} Pulse sessions · ${x.materials} materials · ${x.assignments} assignments</p>`).join("") : `<p class="text-[11px] text-slate-500">No lecturers yet.</p>`}
        </div>`;
    }
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        ${this.back("Campus Intelligence", 33, `<button onclick="App.reloadAnalytics()" class="text-[10px] font-bold text-blue-700">Refresh</button>`)}
        <div class="p-4 space-y-3">
          ${filters}
          ${body}
          ${d ? `<p class="text-[10px] text-slate-400 text-center">All figures are calculated from live database records · ${this.esc(new Date(d.generatedAt).toLocaleString())}</p>` : ""}
        </div>
      </div>`;
  }
};

// ----------------------------------------------------------------------------
// App behaviour for the modules above
// ----------------------------------------------------------------------------
App.p2 = {
  attendance: { byCourse: {}, loading: {}, error: null },
  plan: { data: null, loading: false, error: null, requested: false },
  assistant: { courseId: "", messages: [], loaded: null, loading: false, sending: false, draft: "", status: null, statusRequested: false },
  analytics: { data: null, loading: false, error: null, requested: false, filters: { departmentId: "", semester: "" } },
  scan: { active: false, stream: null, timer: null }
};

Object.assign(App, {
  // ---- attendance reports
  ensureAttendance: function(courseId) {
    const st = this.p2.attendance;
    if (st.byCourse[courseId] || st.loading[courseId]) return;
    st.loading[courseId] = true;
    Api.get("/attendance/report?courseId=" + encodeURIComponent(courseId)).then(r => {
      st.byCourse[courseId] = r; st.error = null;
    }).catch(e => { st.error = e.message; }).finally(() => {
      st.loading[courseId] = false;
      if ([24, 25, 70].includes(this.state.currentScreen)) this.render();
    });
  },

  selectAttendanceCourse: function(courseId, force) {
    const id = parseInt(courseId, 10);
    const course = (CampusData.courses || []).find(c => c.id === id);
    if (course) this.state.selectedCourseCode = course.code;
    if (force) delete this.p2.attendance.byCourse[id];
    this.p2.attendance.error = null;
    this.render();
  },

  // ---- QR (lecturer)
  refreshQr: async function() {
    const session = CampusData.lecturePulse && CampusData.lecturePulse.lecturerSession;
    if (!session) return;
    const button = document.getElementById("qrRefreshButton");
    this.setBusy(button, true, "Refreshing…");
    try {
      await Api.post("/lecture-pulse/sessions/" + encodeURIComponent(session.sessionId) + "/qr", {});
      await this.loadLecturePulseSession(session.sessionId, true);
    } catch (e) {
      this.showToast(e.message);
    } finally {
      this.setBusy(button, false);
    }
  },

  // ---- QR (student)
  joinLecturePulseWith: async function(payload) {
    const button = document.getElementById("pulseJoinButton");
    this.setBusy(button, true, "Checking in…");
    try {
      const session = await Api.post("/lecture-pulse/join", payload);
      CampusData.lecturePulse.studentSession = session;
      CampusData.lecturePulse.responseSubmitted = session.alreadyResponded;
      this.stopQrScan(false);
      this.render();
      this.showToast(session.alreadyCheckedIn ? "You were already checked in." : "Attendance recorded.");
    } catch (e) {
      this.showToast(e.message);
      this.setBusy(button, false);
      return false;
    }
    return true;
  },

  startQrScan: async function() {
    if (this.p2.scan.active) return;
    if (!("BarcodeDetector" in window) || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.showToast("QR scanning is not supported on this device. Enter the class code instead.");
      return;
    }
    let detector;
    try { detector = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) {
      this.showToast("QR scanning is not supported on this device. Enter the class code instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      this.p2.scan = { active: true, stream, timer: null };
      this.render();
      const video = document.getElementById("qrVideo");
      if (!video) { this.stopQrScan(true); return; }
      video.srcObject = stream;
      await video.play();
      let busy = false;
      this.p2.scan.timer = setInterval(async () => {
        if (busy || !this.p2.scan.active) return;
        busy = true;
        try {
          const codes = await detector.detect(video);
          const hit = codes.find(c => /^SC1:[a-f0-9]{32}$/i.test(c.rawValue || ""));
          if (hit) {
            clearInterval(this.p2.scan.timer);
            this.p2.scan.timer = null;
            const ok = await this.joinLecturePulseWith({ token: hit.rawValue });
            if (!ok) this.stopQrScan(true); // show the form again; the student can scan again or type the code
          }
        } catch (e) { /* ignore a failed frame */ }
        busy = false;
      }, 400);
    } catch (e) {
      this.p2.scan = { active: false, stream: null, timer: null };
      this.showToast(e && e.name === "NotAllowedError" ? "Camera permission was denied. Enter the class code instead." : "The camera could not be opened. Enter the class code instead.");
      this.render();
    }
  },

  stopQrScan: function(redraw) {
    const s = this.p2.scan;
    if (s.timer) clearInterval(s.timer);
    if (s.stream) s.stream.getTracks().forEach(t => t.stop());
    this.p2.scan = { active: false, stream: null, timer: null };
    if (redraw) this.render();
  },

  // ---- study plan
  ensureStudyPlan: function() {
    const st = this.p2.plan;
    if (st.data || st.loading || st.requested) return;
    st.loading = true; st.requested = true;
    Api.get("/recommendations").then(r => { st.data = r; st.error = null; })
      .catch(e => { st.error = e.message; })
      .finally(() => { st.loading = false; if (this.state.currentScreen === 68) this.render(); });
  },

  reloadStudyPlan: function() {
    this.p2.plan = { data: null, loading: false, error: null, requested: false };
    this.render();
  },

  openPlanMaterial: async function(id, filename) {
    await this.downloadCampusFile("materials", id, filename);
    this.reloadStudyPlan(); // the "new to you" marker updates once the file was opened
  },

  askAssistantAbout: function(courseId, prompt) {
    const a = this.p2.assistant;
    a.courseId = String(courseId); a.messages = []; a.loaded = null; a.draft = prompt;
    this.navigateTo(67);
  },

  // ---- AI assistant
  ensureAssistant: function() {
    const a = this.p2.assistant;
    if (!a.statusRequested) {
      a.statusRequested = true;
      Api.get("/assistant/status").then(s => { a.status = s; }).catch(e => { a.status = { available: false, reason: e.message }; })
        .finally(() => { if (this.state.currentScreen === 67) this.render(); });
    }
    const key = a.courseId || "general";
    if (a.loaded === key || a.loading) return;
    a.loading = true;
    Api.get("/assistant/history" + (a.courseId ? "?courseId=" + encodeURIComponent(a.courseId) : "")).then(r => {
      a.messages = r.messages || []; a.loaded = key;
    }).catch(e => { a.messages = []; a.loaded = key; this.showToast(e.message); })
      .finally(() => { a.loading = false; if (this.state.currentScreen === 67) { this.render(); this.scrollAssistant(); } });
  },

  retryAssistantStatus: function() {
    const a = this.p2.assistant;
    a.status = null;
    a.statusRequested = false;
    this.ensureAssistant();
    this.render();
  },

  scrollAssistant: function() {
    setTimeout(() => {
      const input = document.getElementById("assistantInput");
      if (input) input.scrollIntoView({ block: "end" });
    }, 50);
  },

  setAssistantCourse: function(value) {
    const a = this.p2.assistant;
    a.courseId = value; a.messages = []; a.loaded = null; a.draft = "";
    this.render();
  },

  useAssistantPrompt: function(text) {
    this.p2.assistant.draft = text;
    this.render();
    const input = document.getElementById("assistantInput");
    if (input) input.focus();
  },

  sendAssistant: async function(event) {
    if (event) event.preventDefault();
    const a = this.p2.assistant;
    if (a.sending) return;
    const input = document.getElementById("assistantInput");
    const text = (input ? input.value : a.draft).trim();
    if (!text) return this.showToast("Type a question first.");
    a.draft = "";
    a.messages = a.messages.filter(m => !m.error);
    a.messages.push({ role: "user", content: text });
    a.sending = true;
    this.render(); this.scrollAssistant();
    try {
      const r = await Api.request("POST", "/assistant/chat", { message: text, courseId: a.courseId ? parseInt(a.courseId, 10) : null });
      a.messages.push({ role: "assistant", content: r.reply });
    } catch (e) {
      a.messages.pop(); // the question was not saved by the server
      a.draft = text;
      a.messages.push({ role: "assistant", content: e.message, error: true });
    } finally {
      a.sending = false;
      this.render(); this.scrollAssistant();
    }
  },

  clearAssistant: async function() {
    if (!confirm("Delete this conversation? This cannot be undone.")) return;
    const a = this.p2.assistant;
    try {
      await Api.post("/assistant/clear", { courseId: a.courseId ? parseInt(a.courseId, 10) : null });
      a.messages = [];
      this.render();
    } catch (e) { this.showToast(e.message); }
  },

  // Forget everything cached for the signed-in person (called on sign-out).
  resetPhase2: function() {
    this.stopQrScan(false);
    this.p2 = {
      attendance: { byCourse: {}, loading: {}, error: null },
      plan: { data: null, loading: false, error: null, requested: false },
      assistant: { courseId: "", messages: [], loaded: null, loading: false, sending: false, draft: "", status: null, statusRequested: false },
      analytics: { data: null, loading: false, error: null, requested: false, filters: { departmentId: "", semester: "" } },
      scan: { active: false, stream: null, timer: null }
    };
  },

  // ---- campus intelligence
  analyticsQuery: function() {
    const f = this.p2.analytics.filters;
    const parts = [];
    if (f.departmentId) parts.push("departmentId=" + encodeURIComponent(f.departmentId));
    if (f.semester) parts.push("semester=" + encodeURIComponent(f.semester));
    return parts.length ? "?" + parts.join("&") : "";
  },

  ensureAnalytics: function() {
    const st = this.p2.analytics;
    if (st.data || st.loading || st.requested) return;
    st.loading = true; st.requested = true;
    Api.get("/analytics/campus" + this.analyticsQuery()).then(r => { st.data = r; st.error = null; })
      .catch(e => { st.error = e.message; })
      .finally(() => { st.loading = false; if (this.state.currentScreen === 69) this.render(); });
  },

  reloadAnalytics: function() {
    const st = this.p2.analytics;
    st.data = null; st.error = null; st.requested = false;
    this.render();
  },

  setAnalyticsFilter: function(key, value) {
    this.p2.analytics.filters[key] = value;
    this.reloadAnalytics();
  },

  exportAnalyticsCsv: async function() {
    try {
      await Api.downloadFile("/files/reports/campus-courses" + this.analyticsQuery(), "campus-course-report.csv");
    } catch (e) { this.showToast(e.message || "Export failed."); }
  }
});

// Tick the QR countdown without redrawing the whole screen.
setInterval(() => {
  const el = document.getElementById("qrCountdown");
  if (!el) return;
  const left = Math.max(0, Math.round((new Date(el.dataset.expires).getTime() - Date.now()) / 1000));
  el.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
  if (left === 0 && App.state.currentScreen === 59) {
    const s = CampusData.lecturePulse && CampusData.lecturePulse.lecturerSession;
    if (s && s.status === "active" && !App._qrAutoRefreshing) {
      App._qrAutoRefreshing = true;
      App.refreshQr().finally(() => { App._qrAutoRefreshing = false; });
    }
  }
}, 1000);

window.Phase2 = Phase2;
