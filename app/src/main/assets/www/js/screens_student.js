// ==========================================================================
// Smart Campus Mobile Application - Student Screens (Screens 1 to 18)
// All content comes from the signed-in student's record and the university
// database (CampusData is filled after sign-in). Nothing here is sample data;
// sections with no records yet show an empty state.
// ==========================================================================

const StudentScreens = {
  emptyState: function(title, text) {
    return `
      <div class="campus-card p-6 text-center">
        <div class="w-10 h-10 mx-auto rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-4l-1 2h-6l-1-2H4"/></svg>
        </div>
        <h4 class="text-xs font-bold text-slate-700">${App.escapeHtml(title)}</h4>
        <p class="text-[11px] text-slate-500 mt-1">${App.escapeHtml(text)}</p>
      </div>
    `;
  },

  // Screen 1: Student Dashboard
  renderScreen1: function() {
    const student = CampusData.users.student || {};
    const exams = CampusData.examinations || [];
    const announcements = CampusData.announcements || [];
    const todayKey = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()];
    const todayClasses = (CampusData.timetables && CampusData.timetables[todayKey]) || [];
    const next = todayClasses[0];
    const nextExam = exams[0];
    const latest = announcements[0];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="bg-gradient-to-r from-[#0A192F] to-[#1E3A8A] text-white p-5 pt-3 rounded-b-3xl shadow-lg">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-3">
              ${App.avatarHtml(student, "w-11 h-11 rounded-2xl text-sm")}
              <div>
                <p class="text-[11px] text-blue-200 uppercase font-semibold tracking-wider">Welcome back,</p>
                <h1 class="text-base font-bold text-white">${App.escapeHtml(student.name || "")}</h1>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="App.navigateTo(53)" class="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              </button>
              <button onclick="App.navigateTo(15)" class="relative w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between bg-white/10 backdrop-blur-md rounded-2xl p-2.5 px-3.5 border border-white/10 text-xs">
            <div>
              <span class="text-[10px] text-blue-200 block">ID: ${App.escapeHtml(student.id || "")}</span>
              <span class="font-bold text-white text-[11px]">${App.escapeHtml(student.academicYear || "")}</span>
            </div>
            <div class="h-6 w-px bg-white/20"></div>
            <div>
              <span class="text-[10px] text-blue-200 block">Department</span>
              <span class="font-bold text-emerald-300 text-[11px]">${App.escapeHtml(student.departmentCode || student.department || "—")}</span>
            </div>
            <div class="h-6 w-px bg-white/20"></div>
            <div>
              <span class="text-[10px] text-blue-200 block">Status</span>
              <span class="font-bold text-teal-300 text-[11px]">Enrolled</span>
            </div>
          </div>
        </div>

        <div class="p-4 space-y-4">
          ${(CampusData.lecturerEvaluations || []).some(e => e.acceptingResponses && !e.submitted) ? `
          <button onclick="App.navigateTo(64)" class="w-full p-3 rounded-xl bg-teal-50 border border-teal-200 text-left text-xs font-bold text-teal-800">
            Anonymous course feedback · ${(CampusData.lecturerEvaluations || []).filter(e => e.acceptingResponses && !e.submitted).length} available
          </button>` : ""}
          <div>
            <div class="grid grid-cols-4 gap-2 text-center">
              <button onclick="App.navigateTo(3)" class="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 transition flex flex-col items-center">
                <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-1">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <span class="text-[11px] font-semibold text-slate-700">Timetable</span>
              </button>
              <button onclick="App.navigateTo(4)" class="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 transition flex flex-col items-center">
                <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
                </div>
                <span class="text-[11px] font-semibold text-slate-700">Courses</span>
              </button>
              <button onclick="App.navigateTo(8)" class="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 transition flex flex-col items-center">
                <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-1">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
                </div>
                <span class="text-[11px] font-semibold text-slate-700">Exams</span>
              </button>
              <button onclick="App.navigateTo(13)" class="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 transition flex flex-col items-center">
                <div class="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-1">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                </div>
                <span class="text-[11px] font-semibold text-slate-700">Report</span>
              </button>
            </div>
          </div>

          <button onclick="App.navigateTo(60)" class="campus-card w-full p-3.5 text-left flex items-center justify-between border-l-4 border-l-blue-500">
            <div>
              <h3 class="text-xs font-bold text-slate-900">Assignments</h3>
              <p class="text-[11px] text-slate-500 mt-0.5">${(CampusData.assignments || []).length} published · view deadlines and submit work.</p>
            </div>
            <span class="text-blue-600 font-bold text-sm">→</span>
          </button>
          <button onclick="App.navigateTo(62)" class="campus-card w-full p-3.5 text-left flex items-center justify-between border-l-4 border-l-amber-500">
            <div>
              <h3 class="text-xs font-bold text-slate-900">Lost and Found</h3>
              <p class="text-[11px] text-slate-500 mt-0.5">Report an item you lost or found, and check possible matches.</p>
            </div>
            <span class="text-amber-600 font-bold text-sm">→</span>
          </button>
          <button onclick="App.navigateTo(67)" class="campus-card w-full p-3.5 text-left flex items-center justify-between border-l-4 border-l-indigo-500">
            <div>
              <h3 class="text-xs font-bold text-slate-900">AI Academic Assistant</h3>
              <p class="text-[11px] text-slate-500 mt-0.5">Explanations, revision questions and practice quizzes.</p>
            </div>
            <span class="text-indigo-600 font-bold text-sm">→</span>
          </button>
          <button onclick="App.navigateTo(68)" class="campus-card w-full p-3.5 text-left flex items-center justify-between border-l-4 border-l-emerald-500">
            <div>
              <h3 class="text-xs font-bold text-slate-900">My Study Plan</h3>
              <p class="text-[11px] text-slate-500 mt-0.5">Recommended materials and topics, based on your own progress.</p>
            </div>
            <span class="text-emerald-600 font-bold text-sm">→</span>
          </button>
          <button onclick="App.navigateTo(58)" class="campus-card w-full p-3.5 text-left flex items-center justify-between border-l-4 border-l-teal-500">
            <div>
              <h3 class="text-xs font-bold text-slate-900">Join Lecture Pulse</h3>
              <p class="text-[11px] text-slate-500 mt-0.5">Check in and share how today's class is going.</p>
            </div>
            <span class="text-teal-600 font-bold text-sm">→</span>
          </button>

          <div class="campus-card p-4">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <span class="live-dot"></span>
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Today's Next Class</h3>
              </div>
              <button onclick="App.navigateTo(3)" class="text-xs font-semibold text-blue-600 hover:text-blue-700">Full Schedule →</button>
            </div>
            ${next ? `
            <div class="p-3 bg-blue-50/70 border border-blue-200/60 rounded-xl flex items-start justify-between">
              <div>
                <span class="px-2 py-0.5 rounded bg-blue-600 text-white font-bold text-[10px]">${App.escapeHtml(next.course)}</span>
                <h4 class="text-sm font-bold text-slate-900 mt-1">${App.escapeHtml(next.title)}</h4>
                <p class="text-xs text-slate-600 mt-0.5">${App.escapeHtml(next.lecturer || "")}</p>
                <div class="flex items-center gap-3 mt-2 text-[11px] text-slate-500 font-medium">
                  <span class="flex items-center gap-1"><svg class="w-3.5 h-3.5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>${App.escapeHtml(next.time)}</span>
                  <span class="flex items-center gap-1"><svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/></svg>${App.escapeHtml(next.room || "")}</span>
                </div>
              </div>
            </div>` : `<p class="text-[11px] text-slate-500">No classes scheduled for today. Your timetable will appear here once the registrar publishes it.</p>`}
          </div>

          ${nextExam ? `
          <div onclick="App.navigateTo(8)" class="campus-card p-3.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white cursor-pointer shadow-md">
            <div class="flex items-center justify-between">
              <div>
                <h4 class="text-xs font-bold">Upcoming Exam</h4>
                <p class="text-[11px] text-amber-100">${App.escapeHtml(nextExam.courseCode)} ${App.escapeHtml(nextExam.courseTitle)} • ${App.escapeHtml(nextExam.date)} ${App.escapeHtml(nextExam.time || "")}</p>
              </div>
              <span class="text-xs font-semibold bg-white/25 px-2.5 py-1 rounded-lg">View Details →</span>
            </div>
          </div>` : ""}

          <div class="campus-card p-4">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Recent Announcements</h3>
              <button onclick="App.navigateTo(10)" class="text-xs font-semibold text-blue-600 hover:text-blue-700">View All →</button>
            </div>
            ${latest ? `
            <div onclick="App.navigateTo(11)" class="p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer hover:border-blue-300">
              <div class="flex items-center justify-between mb-1">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded ${latest.isUrgent ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-700'}">${App.escapeHtml(latest.category || "Notice")}</span>
                <span class="text-[10px] text-slate-400">${App.escapeHtml(latest.date || "")}</span>
              </div>
              <h4 class="text-xs font-bold text-slate-900 leading-snug">${App.escapeHtml(latest.title)}</h4>
              <p class="text-[11px] text-slate-500 mt-1 line-clamp-2">${App.escapeHtml(latest.summary || "")}</p>
            </div>` : `<p class="text-[11px] text-slate-500">No announcements yet.</p>`}
          </div>
        </div>
      </div>
    `;
  },

  // Screen 2: Student Profile
  renderScreen2: function() {
    const student = CampusData.users.student || {};
    const row = (label, value) => `
            <div class="flex justify-between text-xs">
              <span class="text-slate-500">${label}:</span>
              <span class="font-semibold text-slate-800 text-right">${App.escapeHtml(value || "—")}</span>
            </div>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="bg-gradient-to-b from-[#0A192F] to-[#1E293B] text-white p-6 pt-4 rounded-b-3xl shadow-md text-center">
          <div class="flex items-center justify-between mb-4">
            <h1 class="text-sm font-bold tracking-wide uppercase text-slate-300">Student Profile</h1>
            <button onclick="App.navigateTo(18)" class="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            </button>
          </div>
          <div class="relative w-20 h-20 mx-auto mb-3">
            ${App.avatarHtml(student, "w-20 h-20 rounded-3xl text-2xl")}
          </div>
          <h2 class="text-base font-bold text-white">${App.escapeHtml(student.name || "")}</h2>
          <p class="text-xs text-blue-300 font-medium">${App.escapeHtml(student.id || "")}</p>
          <span class="inline-block mt-2 px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold border border-emerald-400/30">Enrolled</span>
        </div>

        <div class="p-4 space-y-3.5">
          <div class="campus-card p-4 space-y-2.5">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 pb-1 border-b border-slate-100">Academic Details</h3>
            ${row("Program", student.program)}
            ${row("Department", student.department)}
            ${row("Faculty", student.faculty)}
            ${row("Academic Year", student.academicYear)}
            ${row("Intake Year", student.intakeYear ? String(student.intakeYear) : "")}
          </div>

          <div class="campus-card p-4 bg-gradient-to-r from-blue-700 to-indigo-800 text-white relative overflow-hidden">
            <div class="absolute -right-4 -bottom-6 w-28 h-28 rounded-full bg-white/10 pointer-events-none"></div>
            <div class="flex justify-between items-start mb-4">
              <div>
                <span class="text-[10px] text-blue-200 uppercase font-bold tracking-wider">Digital Campus Pass</span>
                <h4 class="text-xs font-bold">Smart Campus University</h4>
              </div>
              <span class="text-[10px] bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 px-2 py-0.5 rounded font-bold">ACTIVE</span>
            </div>
            <div class="bg-white p-2 rounded-xl text-center">
              <div class="h-10 w-full flex items-center justify-between px-2 bg-slate-900 rounded">
                <span class="text-[9px] font-mono text-slate-300">||| |||| || ||||| |||| ||| |||||||</span>
                <span class="text-[9px] font-mono text-slate-300">${App.escapeHtml(student.id || "")}</span>
              </div>
            </div>
          </div>

          <div class="campus-card p-4 space-y-2 text-xs">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 pb-1 border-b border-slate-100">Personal Details</h3>
            <div class="flex justify-between"><span class="text-slate-500">Campus Email:</span><span class="font-medium text-slate-800">${App.escapeHtml(student.email || "—")}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">Personal Email:</span><span class="font-medium text-slate-800">${App.escapeHtml(student.contactEmail || "—")}</span></div>
            <div class="flex justify-between"><span class="text-slate-500">Phone Number:</span><span class="font-medium text-slate-800">${App.escapeHtml(student.phone || "—")}</span></div>
          </div>

          <button onclick="App.navigateTo(18)" class="btn-secondary w-full text-xs">
            Account Preferences & Security Settings
          </button>
        </div>
      </div>
    `;
  },

  // Screen 3: Student Timetable
  renderScreen3: function() {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const timetables = CampusData.timetables || {};
    const activeDay = App.state.activeTimetableDay || "Mon";
    const classes = timetables[activeDay] || [];
    const student = CampusData.users.student || {};
    const colorClass = c => c === 'blue' ? 'border-l-blue-600' : c === 'teal' ? 'border-l-teal-600' : c === 'purple' ? 'border-l-purple-600' : 'border-l-amber-600';

    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Weekly Timetable</h1>
          </div>
          <span class="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">${App.escapeHtml(student.academicYear || "")}</span>
        </div>

        <div class="p-3 bg-white border-b border-slate-200">
          <div class="grid grid-cols-5 gap-1.5">
            ${days.map(d => `
              <button onclick="App.setTimetableDay('${d}')" class="py-2 rounded-xl text-xs font-bold transition flex flex-col items-center ${d === activeDay ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                <span>${d}</span>
                <span class="text-[10px] font-normal opacity-80">${(timetables[d] || []).length} classes</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="p-4 space-y-3 flex-1 overflow-y-auto">
          <div class="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1">
            <span>SCHEDULE FOR ${activeDay.toUpperCase()}</span>
            <span>${classes.length} Sessions</span>
          </div>

          ${classes.length === 0 ? this.emptyState("No classes scheduled", "Nothing is scheduled for this day yet.") : classes.map(c => `
            <div class="campus-card p-4 border-l-4 ${colorClass(c.color)}">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">${App.escapeHtml(c.course)}</span>
                <span class="text-xs font-bold text-blue-600">${App.escapeHtml(c.time)}</span>
              </div>
              <h4 class="text-sm font-bold text-slate-900">${App.escapeHtml(c.title)}</h4>
              <p class="text-xs text-slate-600 mt-1">${App.escapeHtml(c.lecturer || "")}</p>
              <div class="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span class="font-medium">${App.escapeHtml(c.room || "")}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">${App.escapeHtml(c.status || "")}</span>
              </div>
            </div>
          `).join('')}
          <div class="pt-2">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Published Timetables</h2>
            ${(CampusData.publishedTimetables || []).length ? CampusData.publishedTimetables.map(t => `
              <div class="campus-card p-3 mb-2 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <h3 class="text-xs font-bold text-slate-900 truncate">${App.escapeHtml(t.title)}</h3>
                  <p class="text-[10px] text-slate-500">${App.escapeHtml(t.department)} • ${App.escapeHtml(t.academicYear)} • Semester ${t.semester}</p>
                </div>
                <button onclick="App.downloadCampusFile('timetables', ${t.id})" class="text-[10px] font-semibold text-blue-700 px-2 py-1 bg-blue-50 rounded-lg flex-shrink-0">Download</button>
              </div>
            `).join("") : this.emptyState("No timetable files", "Published timetable files will appear here.")}
          </div>
        </div>
      </div>
    `;
  },

  // Screen 4: Course List (only the student's own department courses)
  renderScreen4: function() {
    const courses = CampusData.courses || [];
    const departments = (CampusData.departments || []).map(department => ({
      ...department,
      courses: courses.filter(course =>
        course.departmentCode === department.code || course.departmentId === department.id || course.department === department.name
      )
    })).filter(department => department.courses.length);
    const assigned = new Set(departments.flatMap(department => department.courses.map(course => course.code)));
    const unassigned = courses.filter(course => !assigned.has(course.code));
    if (unassigned.length) departments.push({ code: "OTHER", name: "Other", courses: unassigned });
    const courseCard = course => `
      <div onclick="App.navigateToCourse('${App.escapeHtml(course.code)}')" class="campus-card p-4 cursor-pointer hover:border-blue-400">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-extrabold px-2.5 py-1 rounded-lg text-white" style="background-color: ${App.escapeHtml(course.color || '#2563EB')}">${App.escapeHtml(course.code)}</span>
          <span class="text-xs font-semibold text-slate-500">${App.escapeHtml(course.credits)} Credits</span>
        </div>
        <h3 class="text-sm font-bold text-slate-900">${App.escapeHtml(course.title)}</h3>
        <p class="text-xs text-slate-500 mt-1">${App.escapeHtml(course.lecturer || "Not assigned yet")}</p>
        <div class="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
          <span>${App.escapeHtml(course.semesterText || "")}</span>
          <span class="text-blue-600 font-semibold">View Details →</span>
        </div>
      </div>
    `;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">My Courses</h1>
          </div>
          <span class="text-xs text-slate-500 font-semibold">${courses.length} Modules</span>
        </div>

        <div class="p-4 space-y-3">
          ${departments.length ? departments.map(department => `
            <section class="space-y-2">
              <div class="flex items-center justify-between px-1">
                <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">${App.escapeHtml(department.name)}</h2>
                <span class="text-[10px] font-semibold text-slate-500">${department.courses.length} courses</span>
              </div>
              ${department.courses.map(courseCard).join("")}
            </section>
          `).join("") : this.emptyState("No courses yet", "Courses for your department will appear here once you are enrolled.")}
        </div>
      </div>
    `;
  },

  // Screen 5: Course Details
  renderScreen5: function() {
    const courses = CampusData.courses || [];
    const course = courses.find(item => item.code === App.state.selectedCourseCode) || courses[0];
    if (!course) {
      return `
        <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900 pb-16">
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(4)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Course Details</h1>
          </div>
          ${this.emptyState("No course selected", "Choose a course from your course list.")}
        </div>
      `;
    }
    const resources = (CampusData.resources || []).filter(r => r.courseCode === course.code);
    const lecturerName = course.lecturer || "Not assigned yet";
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="bg-gradient-to-r from-blue-700 to-indigo-900 text-white p-5 pt-3 rounded-b-3xl shadow-md">
          <div class="flex items-center justify-between mb-3">
            <button onclick="App.navigateTo(4)" class="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold">${App.escapeHtml(course.code)} • ${App.escapeHtml(course.credits)} Credits</span>
          </div>
          <h1 class="text-lg font-bold text-white">${App.escapeHtml(course.title)}</h1>
          <p class="text-xs text-blue-200 mt-1">${App.escapeHtml(course.department || "")} • ${App.escapeHtml(course.semesterText || "")}</p>

          <div class="mt-4 p-3 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-between border border-white/10">
            <div>
              <p class="text-[10px] text-blue-200">Lecturer</p>
              <h4 class="text-xs font-bold text-white">${App.escapeHtml(lecturerName)}</h4>
            </div>
          </div>
        </div>

        <div class="p-4 space-y-4">
          <div class="campus-card p-4 space-y-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Course Description</h3>
            <p class="text-xs text-slate-600 leading-relaxed">${App.escapeHtml(course.description || "No description has been added for this course yet.")}</p>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button onclick="App.navigateTo(6)" class="campus-card p-3 flex items-center gap-3 hover:border-blue-300">
              <div class="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
              </div>
              <div class="text-left">
                <h4 class="text-xs font-bold text-slate-900">Lecture Materials</h4>
                <p class="text-[10px] text-slate-500">${resources.length} Documents</p>
              </div>
            </button>
            <button onclick="App.navigateTo(10)" class="campus-card p-3 flex items-center gap-3 hover:border-blue-300">
              <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"/></svg>
              </div>
              <div class="text-left">
                <h4 class="text-xs font-bold text-slate-900">Announcements</h4>
                <p class="text-[10px] text-slate-500">${(CampusData.announcements || []).length} Posted</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    `;
  },

  // Screen 6: Learning Resources
  renderScreen6: function() {
    const resources = CampusData.resources || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Learning Resources</h1>
          </div>
          
        </div>
        <div class="p-4 space-y-3">
          ${resources.length ? resources.map(res => `
            <div class="campus-card p-3.5 flex items-center gap-3 hover:border-blue-300">
              <div class="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
              </div>
              <div class="flex-1 min-w-0">
                <span class="text-[10px] font-bold text-blue-600">${App.escapeHtml(res.courseCode || "")}</span>
                <h4 class="text-xs font-bold text-slate-900 truncate">${App.escapeHtml(res.title)}</h4>
                <p class="text-[10px] text-slate-400 mt-0.5">${App.escapeHtml(res.fileSize || "")} ${res.uploadDate ? "• Uploaded " + App.escapeHtml(res.uploadDate) : ""}</p>
              </div>
              <button onclick="App.downloadCampusFile('materials', ${res.id})" class="text-[10px] font-semibold text-blue-700 px-2 py-1 bg-blue-50 rounded-lg flex-shrink-0">Download</button>
            </div>
          `).join('') : this.emptyState("No learning materials yet", "Materials your lecturers upload will appear here.")}
        </div>
      </div>
    `;
  },

  // Screen 7: Resource Details
  renderScreen7: function() {
    const res = (CampusData.resources || []).find(item => String(item.id) === String(App.state.selectedResourceId))
      || (CampusData.resources || [])[0];
    if (!res) {
      return `
        <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900 pb-16">
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(6)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Resource Preview</h1>
          </div>
          ${this.emptyState("No resource selected", "There is no learning material to preview yet.")}
        </div>
      `;
    }
    return `
      <div class="min-h-full flex flex-col justify-between p-5 bg-slate-50 text-slate-900 pb-16">
        <div>
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(6)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Resource Preview</h1>
          </div>
          <div class="campus-card p-5 space-y-4">
            <div class="text-center">
              <span class="text-xs font-bold text-blue-600">${App.escapeHtml(res.courseCode || "")} ${res.courseName ? "— " + App.escapeHtml(res.courseName) : ""}</span>
              <h2 class="text-sm font-bold text-slate-900 mt-1">${App.escapeHtml(res.title)}</h2>
              <p class="text-xs text-slate-500 mt-0.5">${res.lecturer ? "Uploaded by " + App.escapeHtml(res.lecturer) : ""}</p>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-600">
              <div class="flex justify-between"><span>File Format:</span><span class="font-bold text-slate-800">${App.escapeHtml(res.type || "—")}</span></div>
              <div class="flex justify-between"><span>File Size:</span><span class="font-bold text-slate-800">${App.escapeHtml(res.fileSize || "—")}</span></div>
              <div class="flex justify-between"><span>Publication Date:</span><span class="font-bold text-slate-800">${App.escapeHtml(res.uploadDate || "—")}</span></div>
            </div>
            <p class="text-xs text-slate-500 leading-relaxed">${App.escapeHtml(res.description || "")}</p>
          </div>
        </div>
      </div>
    `;
  },

  // Screen 8: Examination Schedule
  renderScreen8: function() {
    const exams = CampusData.examinations || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Examination Schedule</h1>
          </div>
          
        </div>
        <div class="p-4 space-y-3">
          ${exams.length ? exams.map(exam => `
            <div onclick="App.state.selectedExamId=${exam.id};App.navigateTo(9)" class="campus-card p-4 cursor-pointer hover:border-blue-400">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700">${App.escapeHtml(exam.courseCode)}</span>
                <span class="text-[9px] uppercase font-bold ${exam.status === "scheduled" ? "text-emerald-700" : "text-red-700"}">${App.escapeHtml(exam.status)}</span>
              </div>
              <h3 class="text-sm font-bold text-slate-900">${App.escapeHtml(exam.courseTitle)}</h3>
              <div class="mt-2 text-xs text-slate-600 space-y-1">
                <div>${App.escapeHtml(exam.dayName || "")} ${App.escapeHtml(exam.date || "")} ${exam.time ? "• " + App.escapeHtml(exam.time) : ""}</div>
                <div>${App.escapeHtml(exam.venue || "")}</div>
              </div>
            </div>
          `).join('') : this.emptyState("No examinations scheduled", "Exam dates will be listed here once the registrar publishes them.")}
        </div>
      </div>
    `;
  },

  // Screen 9: Examination Details
  renderScreen9: function() {
    const exam = (CampusData.examinations || []).find(item => String(item.id) === String(App.state.selectedExamId))
      || (CampusData.examinations || [])[0];
    if (!exam) {
      return `
        <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900 pb-16">
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(8)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Examination Instructions</h1>
          </div>
          ${this.emptyState("No examination selected", "There are no examinations scheduled yet.")}
        </div>
      `;
    }
    return `
      <div class="min-h-full flex flex-col justify-between p-5 bg-slate-50 text-slate-900 pb-16">
        <div>
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(8)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Examination Instructions</h1>
          </div>
          <div class="campus-card p-5 space-y-4">
            <div>
              <span class="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">${App.escapeHtml(exam.courseCode)}</span>
              <h2 class="text-base font-bold text-slate-900 mt-1.5">${App.escapeHtml(exam.courseTitle)}</h2>
              <p class="text-xs font-semibold ${exam.status === "scheduled" ? "text-emerald-700" : "text-red-700"}">${App.escapeHtml(exam.title)} · ${App.escapeHtml(exam.status)}</p>
              <p class="text-xs text-slate-500">${App.escapeHtml(exam.venue || "")}</p>
            </div>
            <div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div class="flex justify-between"><span class="text-slate-500">Date:</span><span class="font-bold text-slate-800">${App.escapeHtml(exam.date || "—")}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Time:</span><span class="font-bold text-slate-800">${App.escapeHtml(exam.time || "—")}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Duration:</span><span class="font-bold text-slate-800">${App.escapeHtml(exam.duration || "—")}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Academic term:</span><span class="font-bold text-slate-800">${App.escapeHtml(exam.academicYear)} · Semester ${App.escapeHtml(exam.semester)}</span></div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // Screen 10: Announcements
  renderScreen10: function() {
    const announcements = CampusData.announcements || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Campus Announcements</h1>
          </div>
          <span class="text-xs font-semibold text-blue-600">${announcements.length} Updates</span>
        </div>
        <div class="p-4 space-y-3">
          ${announcements.length ? announcements.map(ann => `
            <div onclick="App.openAnnouncement(${ann.id})" class="campus-card p-4 cursor-pointer hover:border-blue-400">
              <div class="flex items-center justify-between mb-1.5">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded ${ann.isUrgent ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}">${App.escapeHtml(ann.category || "Notice")}</span>
                <span class="text-[11px] text-slate-400">${App.escapeHtml(ann.date || "")}</span>
              </div>
              <h3 class="text-xs font-bold text-slate-900 leading-snug">${App.escapeHtml(ann.title)}</h3>
              <p class="text-xs text-slate-500 mt-1 line-clamp-2">${App.escapeHtml(ann.summary || "")}</p>
            </div>
          `).join('') : this.emptyState("No announcements yet", "Campus and course announcements will appear here.")}
        </div>
      </div>
    `;
  },

  // Screen 11: Announcement Details
  renderScreen11: function() {
    const ann = (CampusData.announcements || []).find(item => String(item.id) === String(App.state.selectedAnnouncementId))
      || (CampusData.announcements || [])[0];
    if (!ann) {
      return `
        <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900 pb-16">
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(10)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Announcement</h1>
          </div>
          ${this.emptyState("No announcement selected", "There are no announcements yet.")}
        </div>
      `;
    }
    return `
      <div class="min-h-full flex flex-col justify-between p-5 bg-slate-50 text-slate-900 pb-16">
        <div>
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(10)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Announcement</h1>
          </div>
          <div class="campus-card p-5 space-y-4">
            <div>
              <span class="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">${App.escapeHtml(ann.category || "Notice")}</span>
              <h2 class="text-base font-bold text-slate-900 mt-2 leading-tight">${App.escapeHtml(ann.title)}</h2>
              <div class="mt-2 text-xs text-slate-500">${App.escapeHtml(ann.author || "")} ${ann.date ? "• " + App.escapeHtml(ann.date) : ""}</div>
            </div>
            <div class="text-xs text-slate-700 leading-relaxed pt-2 border-t border-slate-100">
              <p>${App.escapeHtml(ann.content || ann.summary || "")}</p>
            </div>
          </div>
        </div>
        <div class="pt-4">
          <button onclick="App.navigateTo(10)" class="btn-secondary w-full text-xs">Back to All Announcements</button>
        </div>
      </div>
    `;
  },

  // Screen 12: Campus Services Directory
  renderScreen12: function() {
    const services = CampusData.queueServices || [];
    const ticket = CampusData.myQueueTicket;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Campus Services</h1>
          </div>
          <button onclick="App.navigateTo(13)" class="text-xs font-bold text-blue-600">+ Report Issue</button>
        </div>
        <div class="p-4 space-y-3">
          ${ticket ? `
            <div class="campus-card p-4 border-blue-200 bg-blue-50 space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div><p class="text-[10px] uppercase tracking-wider font-bold text-blue-700">Your queue ticket</p>
                  <h3 class="font-mono text-lg font-extrabold text-slate-900">${App.escapeHtml(ticket.ticketCode)}</h3>
                  <p class="text-xs text-slate-600">${App.escapeHtml(ticket.serviceName)}</p></div>
                <span class="px-2 py-1 rounded-full bg-white text-[10px] font-bold uppercase text-blue-700">${App.escapeHtml(ticket.status)}</span>
              </div>
              ${ticket.status === "waiting" ? `<p class="text-xs text-slate-700">Position <b>${ticket.position}</b> · estimated wait about <b>${ticket.estimatedWaitMinutes} minutes</b>.</p>
                <div class="flex items-center justify-between"><button onclick="App.reload()" class="text-xs font-bold text-blue-700">Refresh position</button>
                  <button onclick="App.cancelQueueTicket(${ticket.id})" class="text-xs font-bold text-red-700">Cancel ticket</button></div>` : `<p class="text-xs font-semibold text-emerald-800">Please proceed to the service counter.</p>`}
            </div>
          ` : ""}
          ${services.length ? services.map(srv => `
            <div class="campus-card p-4 space-y-2">
              <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase tracking-wider">${App.escapeHtml(srv.category || "")}</span>
              <h3 class="text-sm font-bold text-slate-900">${App.escapeHtml(srv.name)}</h3>
              <p class="text-xs text-slate-500 leading-relaxed">${App.escapeHtml(srv.description || "")}</p>
              <div class="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                <div><svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/></svg> ${App.escapeHtml(srv.location || "")}</div>
                <div>${App.escapeHtml(srv.hours || "")}</div>
              </div>
              ${srv.active ? `<button onclick="App.joinServiceQueue(${srv.id})" ${ticket ? "disabled" : ""} class="btn-primary w-full text-xs ${ticket ? "opacity-50" : ""}">${ticket ? "Finish or cancel your active ticket first" : "Get a queue ticket"}</button>` : `<p class="text-[11px] font-semibold text-amber-700">Not currently accepting queue tickets</p>`}
            </div>
          `).join('') : this.emptyState("No services listed yet", "Campus services and their opening hours will appear here.")}
          <button onclick="App.navigateTo(62)" class="campus-card w-full p-4 text-left border-l-4 border-l-amber-500">
            <h3 class="text-xs font-bold text-slate-900">Lost and Found</h3>
            <p class="text-[11px] text-slate-500 mt-1">Report a missing or found item and review possible matches.</p>
          </button>
        </div>
      </div>
    `;
  },

  // Screen 13: Report a Campus Issue
  renderScreen13: function() {
    const count = (CampusData.issues || []).length;
    return `
      <div class="min-h-full flex flex-col justify-between p-5 bg-slate-50 text-slate-900 pb-16">
        <div>
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(1)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Report Campus Issue</h1>
          </div>
          <form id="issueReportForm" onsubmit="App.submitCampusIssue(event)" class="campus-card p-4 space-y-3.5">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Issue Category</label>
              <select id="issueCategory" class="campus-input text-xs" required>
                <option value="Classroom Technology">Classroom Technology & Projectors</option>
                <option value="IT & Wi-Fi">Campus Wi-Fi & Internet</option>
                <option value="Facilities & Estates">Facilities, AC & Lighting</option>
                <option value="Hostel & Residence">Hostel & Accommodation</option>
                <option value="Library">Library Amenities</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Issue Title</label>
              <input type="text" id="issueTitle" required class="campus-input text-xs" placeholder="Brief summary of the problem">
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Exact Campus Location</label>
              <input type="text" id="issueLocation" required class="campus-input text-xs" placeholder="e.g. Science Block, Room 310">
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Detailed Description</label>
              <textarea id="issueDesc" rows="3" required class="campus-input text-xs" placeholder="Please describe what happened."></textarea>
            </div>
            <button type="submit" class="btn-primary w-full text-xs">Submit Ticket</button>
          </form>
        </div>
        <div class="text-center pt-2">
          <button onclick="App.navigateTo(14)" class="text-xs text-blue-600 font-semibold">View My Tickets (${count})</button>
        </div>
      </div>
    `;
  },

  // Screen 14: My Issue Reports
  renderScreen14: function() {
    const issues = CampusData.issues || [];
    const statusStyle = { open: "bg-blue-100 text-blue-700", in_progress: "bg-amber-100 text-amber-700", resolved: "bg-emerald-100 text-emerald-700", rejected: "bg-red-100 text-red-700" };
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">My Issue Reports</h1>
          </div>
          <button onclick="App.navigateTo(13)" class="text-xs font-bold text-blue-600">+ New Report</button>
        </div>
        <div class="p-4 space-y-3">
          ${issues.length ? issues.map(iss => `
            <div class="campus-card p-4 space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="font-mono text-[10px] font-bold text-slate-500">${App.escapeHtml(iss.id)}</span>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusStyle[iss.status] || 'bg-blue-100 text-blue-700'}">${App.escapeHtml(iss.status.replace("_", " "))}</span>
              </div>
              <h3 class="text-xs font-bold text-slate-900 leading-snug">${App.escapeHtml(iss.title)}</h3>
              <p class="text-[11px] text-slate-500">${App.escapeHtml(iss.location || "")}</p>
              <div class="text-[11px] text-slate-500">Logged ${App.escapeHtml(iss.date || "")}</div>
              ${iss.resolution ? `<p class="text-[11px] text-slate-600 border-t border-slate-100 pt-2">${App.escapeHtml(iss.resolution)}</p>` : ""}
            </div>
          `).join('') : this.emptyState("No tickets yet", "Issues you report will be tracked here.")}
        </div>
      </div>
    `;
  },

  // Screen 15: Notifications
  renderScreen15: function() {
    const notifs = CampusData.notifications || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Notifications</h1>
          </div>
          
        </div>
        <div class="p-4 space-y-3">
          ${notifs.length ? notifs.map(n => `
            <div onclick="App.markNotificationRead(${n.id})" class="campus-card p-3.5 cursor-pointer hover:border-blue-300 ${n.read ? "" : "border-l-4 border-l-blue-500"}">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-bold text-slate-900">${App.escapeHtml(n.title)}</h4>
                <span class="text-[10px] text-slate-400">${App.escapeHtml(n.time || "")}</span>
              </div>
              <p class="text-xs text-slate-500 mt-1 line-clamp-2">${App.escapeHtml(n.message || "")}</p>
              ${n.read ? "" : `<span class="text-[9px] uppercase tracking-wider font-bold text-blue-700">Unread · tap to mark read</span>`}
            </div>
          `).join('') : this.emptyState("You're all caught up", "New notifications will appear here.")}
        </div>
      </div>
    `;
  },

  // Screen 16: Messages
  renderScreen16: function() {
    const chat = (CampusData.messages || [])[0];
    if (!chat) {
      return `
        <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900 pb-16">
          <div class="flex items-center gap-3 pt-2 mb-4">
            <button onclick="App.navigateTo(1)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-base font-bold text-slate-900">Messages</h1>
          </div>
          ${this.emptyState("No messages yet", "Conversations with your lecturers will appear here.")}
        </div>
      `;
    }
    return `
      <div class="min-h-full flex flex-col justify-between bg-slate-50 text-slate-900 pb-16">
        <div class="p-3 bg-white border-b border-slate-200 flex items-center gap-2.5">
          <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
          <h3 class="text-xs font-bold text-slate-900">${App.escapeHtml(chat.contactName || "")}</h3>
        </div>
        <div class="p-4 space-y-3 flex-1 overflow-y-auto">
          ${(chat.thread || []).map(msg => `
            <div class="flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}">
              <div class="max-w-[78%] p-3 rounded-2xl text-xs leading-relaxed ${msg.sender === 'me' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-slate-800 rounded-bl-none border border-slate-200'}">
                <p>${App.escapeHtml(msg.text)}</p>
                <span class="text-[9px] mt-1 block text-right ${msg.sender === 'me' ? 'text-blue-200' : 'text-slate-400'}">${App.escapeHtml(msg.time || "")}</span>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
          <input type="text" id="chatInput" placeholder="Type a message..." class="flex-1 py-2 px-3 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500">
          <button onclick="App.sendMessage()" class="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
          </button>
        </div>
      </div>
    `;
  },

  // Screen 17: Academic Calendar (current month; events come from CampusData.calendarEvents)
  renderScreen17: function() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
    const monthName = now.toLocaleString("en-US", { month: "long" });
    const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // Monday first
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const events = CampusData.calendarEvents || {};
    const key = d => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(`<span class="p-2"></span>`);
    for (let d = 1; d <= daysInMonth; d++) {
      const has = (events[key(d)] || []).length > 0;
      cells.push(`<span class="p-2 relative ${d === today ? 'bg-blue-600 text-white rounded-xl font-bold shadow-md' : ''}">${d}${has ? '<span class="w-1 h-1 bg-blue-500 rounded-full absolute bottom-1 left-1/2 -translate-x-1/2"></span>' : ''}</span>`);
    }
    const todays = events[key(today)] || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Academic Calendar</h1>
          </div>
          <span class="text-xs font-bold text-blue-600">${monthName} ${y}</span>
        </div>
        <div class="p-4 space-y-4">
          <div class="campus-card p-4">
            <div class="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-400 mb-2">
              <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
            </div>
            <div class="grid grid-cols-7 gap-1 text-center text-xs">${cells.join("")}</div>
          </div>
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Events today</h3>
            <div class="space-y-2">
              ${todays.length ? todays.map(ev => `
                <div class="campus-card p-3 border-l-4 border-l-blue-600">
                  <span class="text-[10px] text-blue-600 font-bold">${App.escapeHtml(ev.time || "")}</span>
                  <h4 class="text-xs font-bold text-slate-900">${App.escapeHtml(ev.title)}</h4>
                  <p class="text-[11px] text-slate-500">${App.escapeHtml(ev.venue || "")}</p>
                </div>
              `).join("") : this.emptyState("No events", "Nothing is on the academic calendar for today.")}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // Screen 18: Settings and Help
  renderScreen18: function() {
    return `
      <div class="min-h-full flex flex-col justify-between p-5 bg-slate-50 text-slate-900 pb-16">
        <div>
          <div class="flex items-center gap-2 pt-2 mb-4">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-base font-bold text-slate-900">Settings & Help</h1>
          </div>

          <div class="space-y-3">
            <!-- Preferences Card -->
            <div class="campus-card p-4 space-y-3">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">System Preferences</h3>
              
              <div class="flex items-center justify-between text-xs">
                <div>
                  <h4 class="font-semibold text-slate-800">Push Notifications</h4>
                  <p class="text-[11px] text-slate-400">Class & timetable instant alerts</p>
                </div>
                <input type="checkbox" checked class="w-4 h-4 rounded text-blue-600">
              </div>

              <div class="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                <div>
                  <h4 class="font-semibold text-slate-800">Biometric Sign-In</h4>
                  <p class="text-[11px] text-slate-400">Use Face ID / Touch ID</p>
                </div>
                <input type="checkbox" checked class="w-4 h-4 rounded text-blue-600">
              </div>

              <div class="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                <div>
                  <h4 class="font-semibold text-slate-800">Dark Mode</h4>
                  <p class="text-[11px] text-slate-400">Automatic system match</p>
                </div>
                <input type="checkbox" class="w-4 h-4 rounded text-blue-600">
              </div>
            </div>

            <!-- Support & Security -->
            <div class="campus-card p-4 space-y-2 text-xs">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500">Help & Support</h3>
              <button onclick="App.navigateTo(50)" class="w-full text-left py-2 border-b border-slate-100 text-slate-700 font-medium flex justify-between">
                <span>Change Account Password</span>
                <span>→</span>
              </button>
              <button onclick="App.showToast('Contacting Campus IT Help Desk...')" class="w-full text-left py-2 border-b border-slate-100 text-slate-700 font-medium flex justify-between">
                <span>IT Help Desk FAQ & Ticket</span>
                <span>→</span>
              </button>
              <button onclick="App.navigateTo(48)" class="w-full text-left py-2 text-slate-700 font-medium flex justify-between">
                <span>App Feature Walkthrough</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>

        <div class="space-y-2 pt-4">
          <button onclick="App.handleLogout()" class="btn-navy w-full text-xs">
            Sign Out of Smart Campus
          </button>
          <p class="text-center text-[10px] text-slate-400">Smart Campus App</p>
        </div>
      </div>
    `;
  },

  // Screen 58: Join a live Lecture Pulse session.
  renderScreen58: function() {
    const pulse = CampusData.lecturePulse || {};
    const session = pulse.studentSession;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-sm font-bold text-slate-900">Lecture Pulse</h1>
          </div>
        </div>
        <div class="p-4 space-y-3">
          ${session ? `
            <div class="campus-card p-4 border-l-4 border-l-teal-500">
              <p class="text-[10px] uppercase tracking-wider font-bold text-teal-700">Checked in</p>
              <h2 class="text-sm font-extrabold text-slate-900 mt-1">${App.escapeHtml(session.courseCode)} · ${App.escapeHtml(session.courseTitle)}</h2>
              <p class="text-[11px] text-slate-500 mt-1">Your attendance has been recorded for this class.</p>
            </div>
            <div class="campus-card p-4 space-y-3">
              <div>
                <h3 class="text-xs font-bold text-slate-900">How confident do you feel about today's topic?</h3>
                <p class="text-[11px] text-slate-500 mt-1">Only class totals are shown to your lecturer.</p>
              </div>
              ${pulse.responseSubmitted ? `
                <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800">Thanks — your response has been included.</div>
              ` : `
                <div class="grid grid-cols-1 gap-2">
                  <button onclick="App.submitLecturePulseResponse('unsure')" class="p-3 rounded-xl border border-amber-200 bg-amber-50 text-left text-xs font-semibold text-amber-900">I need a little more explanation</button>
                  <button onclick="App.submitLecturePulseResponse('getting_it')" class="p-3 rounded-xl border border-blue-200 bg-blue-50 text-left text-xs font-semibold text-blue-900">I’m getting it</button>
                  <button onclick="App.submitLecturePulseResponse('confident')" class="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-left text-xs font-semibold text-emerald-900">I feel confident</button>
                </div>
              `}
            </div>
          ` : `
            <div class="campus-card p-4">
              <h2 class="text-sm font-bold text-slate-900">Join your live class</h2>
              <p class="text-[11px] text-slate-500 mt-1">Ask your lecturer for the 6-character Lecture Pulse code.</p>
              <form onsubmit="App.joinLecturePulse(event)" class="mt-4 space-y-3">
                <div>
                  <label for="pulseJoinCode" class="block text-xs font-semibold text-slate-700 mb-1">Class code</label>
                  <input id="pulseJoinCode" type="text" maxlength="6" minlength="6" pattern="[A-Za-z0-9]{6}" autocomplete="off" autocapitalize="characters" class="campus-input text-center text-lg font-extrabold tracking-widest uppercase" placeholder="ABC234" required>
                </div>
                <button id="pulseJoinButton" type="submit" class="btn-primary w-full text-xs">Check in to class</button>
              </form>
            </div>
            <div class="campus-card p-4 space-y-3">
              <h3 class="text-xs font-bold text-slate-900">Or scan the class QR code</h3>
              ${(App.p2 && App.p2.scan.active) ? `
                <video id="qrVideo" playsinline muted class="w-full rounded-xl bg-black aspect-square object-cover"></video>
                <button onclick="App.stopQrScan(true)" class="btn-secondary w-full text-xs">Cancel scanning</button>
              ` : `
                <p class="text-[11px] text-slate-500">Point your camera at the QR code your lecturer is showing. If your device cannot scan, type the class code above.</p>
                <button onclick="App.startQrScan()" class="btn-secondary w-full text-xs">Scan QR code</button>
              `}
            </div>
          `}
        </div>
      </div>
    `;
  },

  renderScreen60: function() {
    const assignments = CampusData.assignments || [];
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-sm font-bold text-slate-900">My Assignments</h1>
          </div>
        </div>
        <div class="p-4 space-y-3">
          ${assignments.length ? assignments.map(a => `
            <div class="campus-card p-4 space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div><p class="text-[10px] font-bold text-blue-700">${App.escapeHtml(a.courseCode)} · ${App.escapeHtml(a.courseTitle)}</p><h2 class="text-sm font-bold text-slate-900 mt-1">${App.escapeHtml(a.title)}</h2></div>
                <span class="text-[10px] font-semibold text-slate-500">${App.escapeHtml(a.maxScore)} pts</span>
              </div>
              <p class="text-[11px] text-slate-600 whitespace-pre-line">${App.escapeHtml(a.instructions)}</p>
              <p class="text-[10px] text-amber-700 font-semibold">Due ${App.escapeHtml(a.dueAt)}</p>
              ${a.mySubmission ? `
                <div class="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <p class="text-[10px] font-semibold text-slate-700">Submitted ${App.escapeHtml(a.mySubmission.submittedAt)} · Revision ${a.mySubmission.revision}</p>
                  <button onclick="App.downloadCampusFile('assignment-submissions', ${a.mySubmission.id})" class="mt-1 text-[10px] font-bold text-blue-700">${App.escapeHtml(a.mySubmission.filename)} · Download</button>
                  ${a.mySubmission.grade !== null ? `<p class="text-xs font-bold text-emerald-700 mt-2">Grade: ${App.escapeHtml(a.mySubmission.grade)} / ${App.escapeHtml(a.maxScore)}</p><p class="text-[11px] text-slate-600 mt-1">${App.escapeHtml(a.mySubmission.feedback || "No written feedback.")}</p>` : `<p class="text-[10px] text-slate-500 mt-1">Not graded yet.</p>`}
                </div>
              ` : `<p class="text-[10px] text-slate-500">Not submitted yet.</p>`}
              <form onsubmit="StudentScreens.submitAssignment(event, ${a.id})" class="space-y-2">
                <label class="block text-[10px] font-semibold text-slate-700">Upload your work (PDF, Word or text; max 10 MB)</label>
                <input id="assignmentFile${a.id}" type="file" accept=".pdf,.doc,.docx,.txt" class="campus-input text-xs" required>
                <button id="assignmentSubmit${a.id}" type="submit" class="btn-primary w-full text-xs">${a.mySubmission ? "Submit a new revision" : "Submit assignment"}</button>
              </form>
            </div>
          `).join("") : this.emptyState("No assignments yet", "Published assignments for your enrolled courses will appear here.")}
        </div>
      </div>
    `;
  },

  renderScreen62: function() {
    const data = CampusData.lostFound || { reports: [], matches: [] };
    const reports = data.reports || [];
    const matches = data.matches || [];
    const today = new Date().toISOString().slice(0, 10);
    const reportCard = report => `
      <div class="campus-card p-3 space-y-1.5">
        <div class="flex items-start justify-between gap-2">
          <div><p class="font-mono text-[10px] text-slate-500">${App.escapeHtml(report.reportCode)}</p>
            <h3 class="text-xs font-bold text-slate-900">${App.escapeHtml(report.itemName)}</h3></div>
          <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] uppercase font-bold text-slate-600">${App.escapeHtml(report.type)} · ${App.escapeHtml(report.status)}</span>
        </div>
        <p class="text-[10px] text-slate-600">${App.escapeHtml(report.category)} · ${App.escapeHtml(report.location)} · ${App.escapeHtml(report.eventDate)}</p>
        <p class="text-[11px] text-slate-600">${App.escapeHtml(report.description)}</p>
        ${report.hasPhoto && report.isMine ? `<button onclick="App.downloadCampusFile('lost-found',${report.id})" class="text-[10px] font-bold text-blue-700">Download your photo</button>` : ""}
      </div>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(12)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-sm font-bold text-slate-900">Lost and Found</h1>
          </div>
        </div>
        <div class="p-4 space-y-4">
          <form id="lostFoundForm" onsubmit="App.submitLostFoundReport(event)" class="campus-card p-4 space-y-2.5">
            <div>
              <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Report a lost or found item</h2>
              <p class="text-[10px] text-slate-500 mt-1">To list an item you picked up, choose “I found an item.” The registrar reviews reports and ownership claims.</p>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <label class="text-[10px] font-semibold text-slate-600">Report type
                <select name="type" class="campus-input text-xs mt-1"><option value="lost">I lost an item</option><option value="found">I found an item</option></select></label>
              <label class="text-[10px] font-semibold text-slate-600">Category
                <select name="category" class="campus-input text-xs mt-1"><option>Electronics</option><option>Documents</option><option>Keys</option><option>Clothing</option><option>Books</option><option>Accessories</option><option>Other</option></select></label>
            </div>
            <input name="itemName" maxlength="120" class="campus-input text-xs" placeholder="Item name" required>
            <textarea name="description" maxlength="4000" rows="3" class="campus-input text-xs" placeholder="Describe identifying marks or contents" required></textarea>
            <div class="grid grid-cols-2 gap-2">
              <input name="location" maxlength="160" class="campus-input text-xs" placeholder="Where lost or found" required>
              <input name="eventDate" type="date" max="${today}" class="campus-input text-xs" required>
            </div>
            <label class="block text-[10px] font-semibold text-slate-600">Photo (optional, JPG/PNG/WebP; max 10 MB)
              <input name="photo" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" class="campus-input text-xs mt-1"></label>
            <button type="submit" class="btn-primary w-full text-xs">Submit report</button>
          </form>

          <section class="space-y-2">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Possible matches for your reports</h2>
            ${matches.length ? matches.map(match => `
              <div class="campus-card p-3 space-y-2">
                <div class="flex items-center justify-between"><span class="text-[10px] font-bold text-teal-700">${match.score}% match</span>
                  <span class="text-[9px] uppercase font-bold text-slate-500">${App.escapeHtml(match.status)}</span></div>
                <p class="text-[11px] text-slate-700">Lost: <b>${App.escapeHtml(match.lost.itemName)}</b> · ${App.escapeHtml(match.lost.location)} · ${App.escapeHtml(match.lost.eventDate)}</p>
                <p class="text-[11px] text-slate-700">Found: <b>${App.escapeHtml(match.found.itemName)}</b> · ${App.escapeHtml(match.found.location)} · ${App.escapeHtml(match.found.eventDate)}</p>
                ${match.canClaim ? `<textarea id="lostFoundClaim${match.id}" maxlength="2000" rows="2" class="campus-input text-xs" placeholder="Private ownership details for staff verification (not shown to the finder)"></textarea>
                  <button onclick="App.claimLostFoundMatch(${match.id})" class="btn-primary w-full text-xs">Submit ownership claim</button>` : ""}
                ${match.claimNote ? `<p class="text-[10px] text-blue-700">Your claim is awaiting staff verification.</p>` : ""}
                ${match.reviewNote ? `<p class="text-[10px] text-slate-600">Staff update: ${App.escapeHtml(match.reviewNote)}</p>` : ""}
              </div>`).join("") : this.emptyState("No possible matches yet", "Reports with similar category, item details, location, and date will be suggested here.")}
          </section>
          <section class="space-y-2">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">Campus reports</h2>
            ${reports.length ? reports.map(reportCard).join("") : this.emptyState("No open reports", "Lost and found reports will appear here.")}
          </section>
        </div>
      </div>`;
  },

  renderScreen64: function() {
    const evaluations = CampusData.lecturerEvaluations || [];
    const ratingSelect = name => `<select name="${name}" class="campus-input text-xs" required>
      <option value="">Choose rating</option><option value="1">1 · Needs improvement</option>
      <option value="2">2 · Fair</option><option value="3">3 · Good</option>
      <option value="4">4 · Very good</option><option value="5">5 · Excellent</option></select>`;
    return `
      <div class="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-16">
        <div class="screen-header">
          <div class="flex items-center gap-2">
            <button onclick="App.navigateTo(1)" class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg></button>
            <h1 class="text-sm font-bold text-slate-900">Anonymous Course Feedback</h1>
          </div>
        </div>
        <div class="p-4 space-y-3">
          <p class="text-[11px] text-slate-600">Your feedback is stored without your account ID. Results and comments stay hidden until at least five responses are received.</p>
          ${evaluations.length ? evaluations.map(evaluation => `
            <section class="campus-card p-4 space-y-3">
              <div><p class="text-[10px] font-bold text-blue-700">${App.escapeHtml(evaluation.courseCode)} · ${App.escapeHtml(evaluation.courseTitle)}</p>
                <h2 class="text-xs font-bold text-slate-900">${App.escapeHtml(evaluation.title)}</h2>
                <p class="text-[10px] text-slate-500">Closes ${App.escapeHtml(evaluation.closesAt)}</p></div>
              ${evaluation.submitted ? `<p class="rounded-lg bg-emerald-50 p-2 text-[10px] font-semibold text-emerald-700">Feedback submitted. Thank you.</p>`
                : evaluation.acceptingResponses ? `
                  <form id="evaluationForm${evaluation.id}" onsubmit="App.submitLecturerEvaluation(event,${evaluation.id})" class="space-y-2.5">
                    <label class="block text-[10px] font-semibold text-slate-600">Lesson clarity${ratingSelect("lessonClarity")}</label>
                    <label class="block text-[10px] font-semibold text-slate-600">Communication${ratingSelect("communication")}</label>
                    <label class="block text-[10px] font-semibold text-slate-600">Learning materials${ratingSelect("learningMaterials")}</label>
                    <label class="block text-[10px] font-semibold text-slate-600">Engagement${ratingSelect("engagement")}</label>
                    <textarea name="comment" maxlength="1500" rows="3" class="campus-input text-xs" placeholder="Optional comment (avoid names or identifying details)"></textarea>
                    <button type="submit" class="btn-primary w-full text-xs">Submit anonymous feedback</button>
                  </form>` : `<p class="text-[10px] text-slate-500">${evaluation.status === "closed" ? "This evaluation is closed." : "This evaluation is not currently accepting responses."}${evaluation.submitted ? " Your response was received." : ""}</p>`}
            </section>`).join("") : this.emptyState("No course evaluations", "Your course evaluations will appear here when the registrar publishes them.")}
        </div>
      </div>`;
  },

  submitAssignment: async function(event, assignmentId) {
    event.preventDefault();
    const file = document.getElementById("assignmentFile" + assignmentId)?.files[0];
    if (!file) return App.showToast("Choose a file to submit.");
    const form = new FormData();
    form.append("file", file);
    const button = document.getElementById("assignmentSubmit" + assignmentId);
    App.setBusy(button, true, "Submitting...");
    try {
      await Api.upload("/assignments/" + encodeURIComponent(assignmentId) + "/submissions", form);
      App.showToast("Assignment submitted");
      await App.reload();
      App.render();
    } catch (e) {
      App.showToast(e.message || "Could not submit assignment.");
    } finally {
      App.setBusy(button, false);
    }
  }
};
