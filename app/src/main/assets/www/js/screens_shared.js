// ==========================================================================
// Smart Campus Mobile Application - Shared & Authentication Screens
// Screen 0 (Login), Screen 47-55 (Splash, Onboarding, Password, Errors, States)
// ==========================================================================

const SharedScreens = {
  // Screen 0: Shared Authentication (Login Screen)
  renderScreen0: function() {
    return `
      <div class="min-h-full flex flex-col justify-between p-6 bg-gradient-to-b from-slate-900 via-slate-900 to-[#0A192F] text-white">
        <!-- Top Branding -->
        <div class="pt-6 text-center">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/30 mb-3 border border-blue-400/30">
            <svg class="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>
            </svg>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-white">Smart Campus</h1>
          <p class="text-xs text-blue-200 mt-1 font-medium">Your campus, all in one place.</p>
          <div class="inline-block mt-2 px-3 py-0.5 rounded-full bg-blue-500/10 text-blue-300 text-[11px] border border-blue-400/20">
            Smart Campus University (SCU)
          </div>
        </div>

        <!-- Login Form Card -->
        <div class="my-auto py-4">
          <div class="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 shadow-2xl">
            <h2 class="text-base font-semibold text-white mb-1">Single Sign-On Portal</h2>
            <p class="text-xs text-slate-300 mb-4">Enter your University ID or Institutional Email to access your portal.</p>

            <form id="loginForm" onsubmit="App.handleLogin(event)" class="space-y-3.5">
              <!-- Identifier Field -->
              <div>
                <label class="block text-[11px] font-semibold text-slate-200 uppercase tracking-wider mb-1">Student / Lecturer / Registrar ID or Email</label>
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  </div>
                  <input type="text" id="loginUsername" required autocomplete="username" autocapitalize="none"
                    placeholder="e.g. SCU-2026-IT-0001 or name@smartcampus.ac" 
                    class="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                </div>
              </div>

              <!-- Password Field -->
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-[11px] font-semibold text-slate-200 uppercase tracking-wider">Password</label>
                  <button type="button" onclick="App.navigateTo(49)" class="text-[11px] text-blue-400 hover:text-blue-300">Forgot?</button>
                </div>
                <div class="relative">
                  <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                  </div>
                  <input type="password" id="loginPassword" required autocomplete="current-password"
                    placeholder="Enter password" 
                    class="w-full pl-10 pr-10 py-2.5 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                  <button type="button" onclick="App.togglePasswordVisibility('loginPassword', 'eyeIcon')" class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200">
                    <svg id="eyeIcon" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                    </svg>
                  </button>
                </div>
              </div>

              <!-- Submit Button -->
              <button type="submit" class="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2">
                <span>Sign In to Campus</span>
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
              </button>
            </form>

            <button type="button" onclick="App.navigateTo(56)" class="w-full mt-3 py-2 border border-white/15 rounded-xl text-[11px] font-semibold text-blue-200 hover:bg-white/5">
              New student? Register for an account
            </button>

            <!-- Server settings -->
            <details class="mt-4 pt-3 border-t border-white/10">
              <summary class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider cursor-pointer text-center">Server settings</summary>
              <div class="mt-2 space-y-2">
                <input type="text" id="serverAddress" value="${App.escapeHtml(Api.base())}" autocapitalize="none"
                  class="w-full px-3 py-2 bg-slate-900/60 border border-slate-700 rounded-xl text-white text-[11px] focus:outline-none focus:border-blue-500">
                <button type="button" onclick="App.saveServerAddress()" class="w-full py-1.5 border border-white/15 rounded-lg text-[11px] text-blue-200 hover:bg-white/5">Save server address</button>
                ${App.state.serverError ? `<p class="text-[10px] text-amber-300 leading-snug">${App.escapeHtml(App.state.serverError)}</p>` : ""}
              </div>
            </details>
          </div>
        </div>

        <!-- Footer / Help Link -->
        <div class="text-center pt-2">
          <div class="flex items-center justify-center gap-4 text-[11px] text-slate-400">
            <button onclick="App.navigateTo(51)" class="hover:text-white transition">Trouble Signing In?</button>
            <span>•</span>
            <button onclick="App.navigateTo(18)" class="hover:text-white transition">IT Support</button>
          </div>
          <p class="text-[10px] text-slate-500 mt-2">Smart Campus Portal</p>
        </div>
      </div>
    `;
  },

  // Screen 56: Student Registration (saved in the MySQL database)
  renderScreen56: function() {
    const credentials = App.state.lastGeneratedCredentials;
    if (credentials && credentials.role === "student") {
      return `
        <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900">
          <div class="flex items-center gap-3 pt-2 mb-6">
            <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">✓</div>
            <div>
              <h1 class="text-base font-bold">Registration complete</h1>
              <p class="text-[11px] text-slate-500">Welcome, ${App.escapeHtml(credentials.name)}. Your student account is ready.</p>
            </div>
          </div>
          <div class="campus-card p-4 space-y-3">
            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-600">Your sign-in details</h2>
            <div>
              <span class="text-[10px] text-slate-500 block">Student ID</span>
              <strong class="text-sm font-mono">${App.escapeHtml(credentials.id)}</strong>
            </div>
            <div>
              <span class="text-[10px] text-slate-500 block">Campus email</span>
              <strong class="text-xs break-all">${App.escapeHtml(credentials.email)}</strong>
            </div>
            <p class="text-[10px] text-slate-600 bg-slate-100 rounded-lg p-2">Sign in with your Student ID or campus email and the password you just chose. You were enrolled in the first-year courses of your department.</p>
          </div>
          <button onclick="App.continueAfterRegistration()" class="btn-primary w-full text-xs mt-4">Continue to my dashboard</button>
        </div>
      `;
    }

    const departments = CampusData.departments;
    const firstDept = departments[0];
    const programs = firstDept ? CampusData.programs.filter(p => p.departmentId === firstDept.id) : [];
    let body;
    if (!departments.length) {
      body = `
        <div class="campus-card p-4 space-y-3 text-center">
          <p class="text-xs text-slate-600">${App.state.serverError ? App.escapeHtml(App.state.serverError) : "Loading departments from the campus server..."}</p>
          <button onclick="App.loadPublicMeta()" class="btn-secondary w-full text-xs">Try again</button>
          <button onclick="App.navigateTo(0)" class="text-[11px] text-blue-600 font-semibold">Back to sign in to change the server address</button>
        </div>`;
    } else {
      body = `
        <form onsubmit="App.submitStudentRegistration(event)" class="campus-card p-4 space-y-3">
          <div>
            <label for="registrationName" class="block text-xs font-semibold text-slate-700 mb-1">Full name</label>
            <input id="registrationName" class="campus-input text-xs" autocomplete="name" required minlength="2" maxlength="80" placeholder="As shown on your admission documents">
          </div>
          <div>
            <label for="registrationEmail" class="block text-xs font-semibold text-slate-700 mb-1">Personal email</label>
            <input id="registrationEmail" type="email" class="campus-input text-xs" autocomplete="email" required maxlength="120" placeholder="you@example.com">
          </div>
          <div>
            <label for="registrationPhone" class="block text-xs font-semibold text-slate-700 mb-1">Phone number</label>
            <input id="registrationPhone" type="tel" class="campus-input text-xs" autocomplete="tel" required maxlength="30" placeholder="+250 ...">
          </div>
          <div>
            <label for="registrationDepartment" class="block text-xs font-semibold text-slate-700 mb-1">Department</label>
            <select id="registrationDepartment" class="campus-input text-xs" required onchange="App.onRegistrationDepartmentChange()">
              ${departments.map(d => `<option value="${d.id}">${App.escapeHtml(d.name)} — ${App.escapeHtml(d.faculty)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label for="registrationProgram" class="block text-xs font-semibold text-slate-700 mb-1">Degree program</label>
            <select id="registrationProgram" class="campus-input text-xs" required>
              ${programs.length ? programs.map(p => `<option value="${p.id}">${App.escapeHtml(p.name)}</option>`).join("") : `<option value="">No programs in this department yet</option>`}
            </select>
          </div>
          <div>
            <label for="registrationPassword" class="block text-xs font-semibold text-slate-700 mb-1">Create a password</label>
            <input id="registrationPassword" type="password" class="campus-input text-xs" autocomplete="new-password" required minlength="8" placeholder="8+ characters, upper & lower case, number, symbol">
          </div>
          <div>
            <label for="registrationConfirm" class="block text-xs font-semibold text-slate-700 mb-1">Confirm password</label>
            <input id="registrationConfirm" type="password" class="campus-input text-xs" autocomplete="new-password" required minlength="8">
          </div>
          <button type="submit" class="btn-primary w-full text-xs">Register</button>
          <p class="text-[10px] text-slate-500 text-center">Your student ID and campus email are generated automatically.</p>
        </form>`;
    }
    return `
      <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900">
        <div class="flex items-center gap-3 pt-2 mb-5">
          <button onclick="App.state.lastGeneratedCredentials = null; App.navigateTo(0)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600">←</button>
          <div>
            <h1 class="text-base font-bold">Student Registration</h1>
            <p class="text-[11px] text-slate-500">Enter your details to create a campus account.</p>
          </div>
        </div>
        ${body}
      </div>
    `;
  },

  // Screen 47: Splash Screen
  renderScreen47: function() {
    return `
      <div class="min-h-full flex flex-col items-center justify-between p-8 bg-gradient-to-b from-[#0A192F] via-[#0F1E36] to-[#0A192F] text-white">
        <div></div>
        <div class="text-center animate-pulse">
          <div class="w-24 h-24 mx-auto rounded-3xl bg-blue-600/30 border-2 border-blue-400/40 p-4 shadow-2xl shadow-blue-500/40 flex items-center justify-center mb-6">
            <svg class="w-14 h-14 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 14l9-5-9-5-9 5 9 5z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>
            </svg>
          </div>
          <h1 class="text-3xl font-extrabold tracking-tight text-white mb-2">Smart Campus</h1>
          <p class="text-sm text-blue-300 font-medium">Your campus, all in one place.</p>
        </div>
        <div class="w-full text-center pb-4">
          <div class="w-48 h-1.5 bg-slate-800 rounded-full mx-auto overflow-hidden mb-3">
            <div class="h-full bg-blue-500 rounded-full animate-pulse" style="width: 75%"></div>
          </div>
          <p class="text-[11px] text-slate-400">Loading university resources...</p>
          <button onclick="App.navigateTo(0)" class="mt-4 text-xs text-blue-400 underline">Tap to Skip to Login</button>
        </div>
      </div>
    `;
  },

  // Screen 48: Onboarding Screen
  renderScreen48: function() {
    return `
      <div class="min-h-full flex flex-col justify-between p-6 bg-white text-slate-900">
        <div class="flex items-center justify-between pt-2">
          <span class="text-xs font-bold text-blue-600 tracking-wider uppercase">Welcome to Smart Campus</span>
          <button onclick="App.navigateTo(0)" class="text-xs font-semibold text-slate-400 hover:text-slate-600">Skip</button>
        </div>

        <div class="my-auto text-center px-2">
          <div class="w-64 h-64 mx-auto mb-6 rounded-3xl bg-blue-50 flex items-center justify-center p-6 border border-blue-100 relative">
            <div class="absolute -top-3 -right-3 w-10 h-10 rounded-xl bg-teal-500 text-white flex items-center justify-center shadow-lg">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
            </div>
            <svg class="w-36 h-36 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </div>

          <h2 class="text-2xl font-bold text-slate-900 mb-2">Real-Time Academic Hub</h2>
          <p class="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
            Stay on top of live class timetables, examination schedules, verified lecture materials, and instant faculty announcements.
          </p>

          <!-- Carousel Dots -->
          <div class="flex items-center justify-center gap-1.5 mt-6">
            <span class="w-6 h-2 rounded-full bg-blue-600"></span>
            <span class="w-2 h-2 rounded-full bg-slate-300"></span>
            <span class="w-2 h-2 rounded-full bg-slate-300"></span>
          </div>
        </div>

        <div class="space-y-2.5 pb-2">
          <button onclick="App.navigateTo(0)" class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-blue-500/25 transition">
            Get Started with Institutional Login
          </button>
          <p class="text-[11px] text-center text-slate-400">Available for Students, Lecturers, & Academic Staff</p>
        </div>
      </div>
    `;
  },

  // Screen 49: Forgot Password - the registrar issues a temporary password
  renderScreen49: function() {
    return `
      <div class="min-h-full flex flex-col justify-between p-6 bg-slate-50 text-slate-900">
        <div>
          <div class="flex items-center gap-3 pt-2 mb-6">
            <button onclick="App.navigateTo(0)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-lg font-bold text-slate-900">Forgot Password</h1>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>
            </div>
            <h2 class="text-sm font-bold text-slate-900">Ask the Academic Registrar</h2>
            <p class="text-xs text-slate-500 leading-relaxed">
              Passwords are reset by the Registrar's office. Contact the registrar with your Student or Lecturer ID. You will receive a temporary password and will be asked to choose a new one the first time you sign in.
            </p>
            <p class="text-xs text-slate-500">Registrar: <span class="font-semibold text-slate-700">registrar@smartcampus.ac</span></p>
            <button onclick="App.navigateTo(0)" class="btn-primary w-full text-xs">Back to Sign In</button>
          </div>
        </div>
        <div></div>
      </div>
    `;
  },

  // Screen 50: Set a new password (required after a temporary password)
  renderScreen50: function() {
    return `
      <div class="min-h-full flex flex-col justify-between p-6 bg-slate-50 text-slate-900">
        <div>
          <div class="flex items-center gap-3 pt-2 mb-6">
            <h1 class="text-lg font-bold text-slate-900">Set New Password</h1>
          </div>
          <form onsubmit="App.changePassword(event)" class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h2 class="text-sm font-bold text-slate-900">Choose your own password</h2>
              <p class="text-xs text-slate-500 mt-1">You signed in with a temporary password. Use at least 8 characters with uppercase, lowercase, a number and a symbol.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Temporary / current password</label>
              <input type="password" id="currentLecturerPassword" required autocomplete="current-password" class="campus-input">
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">New password</label>
              <input type="password" id="newLecturerPassword" required autocomplete="new-password" minlength="8" class="campus-input">
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Confirm new password</label>
              <input type="password" id="confirmLecturerPassword" required autocomplete="new-password" minlength="8" class="campus-input">
            </div>
            <button type="submit" class="btn-primary w-full text-xs">Save password</button>
          </form>
        </div>
        <div class="text-center pb-2">
          <button onclick="App.handleLogout()" class="text-xs text-blue-600 font-semibold">Sign out</button>
        </div>
      </div>
    `;
  },

  // Screen 51: Login Error Screen
  renderScreen51: function() {
    return `
      <div class="min-h-full flex flex-col justify-between p-6 bg-slate-50 text-slate-900">
        <div>
          <div class="flex items-center gap-3 pt-2 mb-6">
            <button onclick="App.navigateTo(0)" class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h1 class="text-lg font-bold text-slate-900">Authentication Error</h1>
          </div>

          <div class="bg-red-50 border border-red-200 rounded-2xl p-5 text-center">
            <div class="w-14 h-14 mx-auto rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3">
              <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            </div>
            <h2 class="text-base font-bold text-red-900">Invalid Credentials</h2>
            <p class="text-xs text-red-700 mt-1 leading-relaxed">
              ${App.escapeHtml(App.state.loginError || "The university identifier or password entered does not match our records.")}
            </p>
            <div class="mt-4 p-3 bg-white rounded-xl border border-red-100 text-left text-xs space-y-1.5 text-slate-700">
              <p class="font-semibold text-slate-900">Troubleshooting Steps:</p>
              <p>• Verify Caps Lock is disabled.</p>
              <p>• Ensure using your full institutional email (@smartcampus.ac).</p>
              <p>• Accounts lock temporarily after 5 invalid attempts.</p>
            </div>
          </div>
        </div>

        <div class="space-y-2.5 pb-2">
          <button onclick="App.navigateTo(0)" class="btn-primary w-full text-xs">
            Return & Try Again
          </button>
          <button onclick="App.navigateTo(49)" class="btn-secondary w-full text-xs">
            Reset Forgotten Password
          </button>
        </div>
      </div>
    `;
  },

  // Screen 52: Notification Detail (no notifications are stored yet)
  renderScreen52: function() {
    return `
      <div class="min-h-full flex flex-col items-center justify-center p-6 bg-slate-50 text-center text-slate-900">
        <h2 class="text-base font-bold mb-1">No notification selected</h2>
        <p class="text-xs text-slate-500 max-w-xs mb-5">You have no notifications yet.</p>
        <button onclick="App.navigateToRoleDashboard()" class="btn-primary text-xs">Back Home</button>
      </div>
    `;
  },

  // Screen 53: Search - searches the signed-in user's courses
  renderScreen53: function() {
    return `
      <div class="min-h-full flex flex-col p-5 bg-slate-50 text-slate-900">
        <div class="pt-2 mb-4">
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            </div>
            <input type="text" id="globalSearchInput" oninput="App.filterGlobalSearch(this.value)" placeholder="Search courses by code or title..."
              class="w-full pl-10 pr-16 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 shadow-sm focus:outline-none focus:border-blue-500">
            <button onclick="App.navigateToRoleDashboard()" class="absolute inset-y-0 right-0 pr-3 flex items-center text-xs font-semibold text-slate-400 hover:text-slate-600">Cancel</button>
          </div>
        </div>
        <div id="searchResults" class="space-y-3 flex-1 overflow-y-auto">${SharedScreens.searchResultsHtml(App.state.searchFilter || "")}</div>
      </div>
    `;
  },

  searchResultsHtml: function(keyword) {
    const k = String(keyword || "").trim().toLowerCase();
    const list = CampusData.courses.filter(c => !k || (c.code + " " + c.title + " " + c.department).toLowerCase().includes(k));
    if (!list.length) {
      return `<p class="text-xs text-slate-500 text-center pt-8">${CampusData.courses.length ? "No courses match your search." : "There are no courses to search yet."}</p>`;
    }
    const route = App.state.currentRole === "student" ? "App.navigateToCourse" : null;
    return `<p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Courses</p>` + list.map(c => `
      <div ${route ? `onclick="${route}('${App.escapeHtml(c.code)}')"` : ""} class="campus-card p-3 flex items-center gap-3 ${route ? "cursor-pointer hover:border-blue-300" : ""}">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs" style="background:${c.bgColor};color:${c.color}">${App.escapeHtml(c.departmentCode)}</div>
        <div class="flex-1 min-w-0">
          <h4 class="text-xs font-bold text-slate-900 truncate">${App.escapeHtml(c.code)}: ${App.escapeHtml(c.title)}</h4>
          <p class="text-[11px] text-slate-500 truncate">${App.escapeHtml(c.department)} • ${c.credits} Credits</p>
        </div>
      </div>`).join("");
  },

  // Screen 54: Empty State Screen
  renderScreen54: function() {
    return `
      <div class="min-h-full flex flex-col items-center justify-center p-6 bg-slate-50 text-center">
        <div class="w-20 h-20 rounded-3xl bg-slate-200/70 text-slate-400 flex items-center justify-center mb-4">
          <svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/></svg>
        </div>
        <h2 class="text-base font-bold text-slate-900 mb-1">Nothing Here Yet</h2>
        <p class="text-xs text-slate-500 max-w-xs leading-relaxed mb-6">
          Nothing to show here yet.
        </p>
        <div class="flex gap-2">
          <button onclick="App.navigateToRoleDashboard()" class="btn-primary text-xs">Back Home</button>
        </div>
      </div>
    `;
  },

  // Screen 55: Confirmation Screen
  renderScreen55: function() {
    return `
      <div class="min-h-full flex flex-col justify-between p-6 bg-slate-50 text-slate-900 text-center">
        <div></div>
        <div>
          <div class="w-20 h-20 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
            <svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>
          </div>
          <h2 class="text-xl font-bold text-slate-900 mb-1">Action Successful!</h2>
          <p class="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed mb-6">
            Your request has been processed.
          </p>

        </div>

        <div class="space-y-2 pb-2">
          <button onclick="App.navigateToRoleDashboard()" class="btn-primary w-full text-xs">
            Return to Dashboard
          </button>
        </div>
      </div>
    `;
  }
};
