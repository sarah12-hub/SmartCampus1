// Native-app glue: start screen, back-stack, status-bar colour sync, image fallback.
(function () {
  const DARK_HEADER = [0, 1, 2, 19, 20, 23, 33, 34, 47];
  const history = [];
  const originalNavigate = App.navigateTo.bind(App);
  let restoring = false;

  // Remember where the user came from so the Android back button works.
  App.navigateTo = function (screenId) {
    const next = parseInt(screenId);
    const cur = App.state.currentScreen;
    if (next === 0 || next === 47) {
      history.length = 0;               // login/splash = fresh session
    } else if (!restoring && next !== cur) {
      history.push(cur);
      if (history.length > 40) history.shift();
    }
    originalNavigate(next);
    const scroller = document.querySelector(".screen-viewport");
    if (scroller) scroller.scrollTop = 0;
  };

  // Called from Android: returns true if it handled "back".
  App.goBack = function () {
    if (!history.length) return false;
    const prev = history.pop();
    restoring = true;
    try { originalNavigate(prev); } finally { restoring = false; }
    return true;
  };

  // Tell the Android shell what colour the top of the screen is.
  const originalRender = App.render.bind(App);
  App.render = function () {
    originalRender();
    try {
      if (window.AndroidBridge && AndroidBridge.onScreenChanged) {
        AndroidBridge.onScreenChanged(App.state.currentScreen, DARK_HEADER.includes(App.state.currentScreen));
      }
    } catch (e) {}
  };

  // Photos come from the web; show a neutral avatar if offline.
  const FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#CBD5E1'/>" +
    "<circle cx='50' cy='38' r='18' fill='#94A3B8'/><path d='M14 100c0-22 16-36 36-36s36 14 36 36z' fill='#94A3B8'/></svg>");
  document.addEventListener("error", function (e) {
    const t = e.target;
    if (t && t.tagName === "IMG" && t.src !== FALLBACK) { t.src = FALLBACK; }
  }, true);

  // Start on the splash screen, then move to login.
  App.state.currentScreen = 47;
  App.render();
  setTimeout(function () { if (App.state.currentScreen === 47) App.navigateTo(0); }, 2200);
})();
