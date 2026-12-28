// h`` builds HTML and escapes every inserted value, which blocks script injection
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(esc).join('') : String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const h = (s, ...v) => new Raw(s.reduce((a, p, i) => a + esc(v[i - 1]) + p));
const $ = s => document.querySelector(s);
let me = JSON.parse(localStorage.getItem('me') || 'null');
function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(t.t); t.t = setTimeout(() => t.className = '', 2500); }
async function api(url, body, method) {
  const r = await fetch('/api' + url, { method: method || (body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (me?.token || '') }, body: body && JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok) { if (r.status === 401 && me) logout(); toast(d.error); throw new Error(d.error); }
  return d;
}
function logout() { localStorage.removeItem('me'); me = null; location.hash = '#login'; route(); }
function authView() {
  $('#app').innerHTML = h`<form class="card auth"><h1>Welcome</h1><p>Log in or create an account.</p>
  <input name="name" placeholder="Username" required><input name="password" type="password" placeholder="Password (6+ characters)" required>
  <button value="login">Log in</button><button value="register" class="ghost">Create account</button></form>`;
  $('form').onsubmit = async e => { e.preventDefault(); const d = await api('/' + e.submitter.value, Object.fromEntries(new FormData(e.target)));
    me = { ...d.user, token: d.token }; localStorage.setItem('me', JSON.stringify(me)); location.hash = '#'; route(); };
}
const on = (sel, fn, ev = 'click') => document.querySelectorAll(sel).forEach(el => el['on' + ev] = e => { e.preventDefault(); fn(el, e); });
const form = (sel, fn) => on(sel, f => fn(Object.fromEntries(new FormData(f)), f), 'submit');
function nav(links) { $('#nav').innerHTML = h`<a class="logo" href="#">${document.title}</a><span>${links.map(l => h`<a href="${l[0]}">${l[1]}</a>`)}${me ? h`<button class="ghost" onclick="logout()">Log out ${me.name}</button>` : h`<a href="#login">Log in</a>`}</span>`; }
addEventListener('hashchange', () => route());
