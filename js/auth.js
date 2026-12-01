const SESSION_KEY = "hvm_session";
const Auth = {
  login(username, password) {
    const u = APP_CONFIG.users.find(x => x.username === username.trim().toLowerCase() && x.password === password);
    if (!u) return null;
    const s = { username: u.username, name: u.name, role: u.role, last: Date.now() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); return s;
  },
  current() {
    try { const s = JSON.parse(sessionStorage.getItem(SESSION_KEY)); if (!s) return null;
      if (Date.now() - s.last > APP_CONFIG.sessionMinutes * 60000) { this.logout(); return null; } return s; } catch { return null; }
  },
  touch() { const s = this.current(); if (s) { s.last = Date.now(); sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } },
  logout() { sessionStorage.removeItem(SESSION_KEY); }
};
