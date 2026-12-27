/* Ai có link cũng xem được bản công khai. Người cập nhật đăng nhập, dữ liệu gốc lưu ở repo private;
   sau mỗi lần lưu, bản công khai (đã bỏ thông tin riêng của người còn sống) được ghi vào nhánh "data" của repo web.
   Trang chính gọi window.claude.use('db') để lấy kho dữ liệu; file này cung cấp kho đó. */
(() => {
const CFG = 'gp_cfg', SES = 'gp_session', API = 'https://api.github.com/repos/';
const ROLES = { admin: 'Quản trị', edit: 'Người cập nhật' };
const SITE = { owner: 'vietng228', repo: 'giapha', branch: 'data', path: 'data.json' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const read = k => { try { return JSON.parse(sessionStorage.getItem(k) || localStorage.getItem(k)); } catch { return null; } };
let cfg = read(CFG), data = null, sha = null, user = null, queue = Promise.resolve(), busy = false, timer = 0, siteQueue = Promise.resolve();
const listeners = { people: [], families: [] };

/* ---- GitHub ---- */
const repoUrl = () => API + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo);
const fileUrl = () => repoUrl() + '/contents/' + cfg.path.split('/').map(encodeURIComponent).join('/');
const call = (url, opt = {}) => fetch(url, { cache: 'no-store', ...opt, headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } })
  .catch(() => { throw Error('Không kết nối được GitHub. Kiểm tra mạng rồi thử lại.'); });
const enc = o => { let s = ''; for (const b of new TextEncoder().encode(JSON.stringify(o))) s += String.fromCharCode(b); return btoa(s); };
const dec = b => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0))));
function httpError(r) {
  if (r.status === 401) return Error('Mã truy cập GitHub sai hoặc đã hết hạn.');
  if (r.status === 403) return Error('Mã truy cập không có quyền ghi, hoặc GitHub đang giới hạn. Thử lại sau.');
  if (r.status === 404) return Error('Không tìm thấy repo, hoặc mã truy cập không được cấp quyền vào repo này.');
  return Error('GitHub báo lỗi ' + r.status + '.');
}
async function pull() {
  const r = await call(fileUrl() + '?ref=' + encodeURIComponent(cfg.branch));
  if (r.status === 404) { // file chưa có, hay là không vào được repo?
    const repo = await call(repoUrl());
    if (!repo.ok) throw httpError(repo);
    if (!(await repo.json()).private) throw Error('Repo này đang công khai. Chuyển repo dữ liệu sang private rồi kết nối lại.');
    sha = null; data = { users: [], people: {}, families: {} }; return;
  }
  if (!r.ok) throw httpError(r);
  const j = await r.json();
  if (!j.content) throw Error('File dữ liệu quá lớn để đọc trực tiếp.');
  if (j.sha !== sha) { data = { users: [], people: {}, families: {}, ...dec(j.content) }; sha = j.sha; }
}
/* Mỗi lần lưu là một commit. Máy khác vừa lưu thì tải bản mới rồi áp lại đúng thay đổi này. */
function change(fn, who = user?.username) {
  const job = queue.then(async () => {
    busy = true;
    try {
      for (let i = 0; ; i++) {
        const next = structuredClone(data); fn(next);
        const r = await call(fileUrl(), { method: 'PUT', body: JSON.stringify({ message: 'Cập nhật gia phả (' + who + ')', content: enc(next), branch: cfg.branch, ...(sha && { sha }) }) });
        if (r.ok) { sha = (await r.json()).content.sha; data = next; emit(); clearTimeout(timer); timer = setTimeout(publish, 4000); return; }
        if (i > 1 || (r.status !== 409 && r.status !== 422)) throw httpError(r);
        await pull();
      }
    } finally { busy = false; }
  });
  queue = job.catch(() => {});
  return job;
}

/* ---- bản công khai ---- */
const LIVING = ['name', 'alias', 'gender', 'family', 'order', 'branch'], GONE = [...LIVING, 'kind', 'birth', 'dead', 'death', 'ld', 'lm', 'leap', 'grave', 'bio'];
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k]).map(k => [k, o[k]]));
const publicCopy = () => ({ people: Object.fromEntries(Object.entries(data.people).map(([id, p]) => [id, pick(p, p.dead ? GONE : LIVING)])), families: data.families });
const siteUrl = path => API + SITE.owner + '/' + SITE.repo + '/contents/' + path;
function sitePut(path, message, make) {
  const job = siteQueue.then(async () => {
    for (let i = 0; ; i++) {
      const old = await call(siteUrl(path) + '?ref=' + SITE.branch);
      if (!old.ok && old.status !== 404) throw httpError(old);
      const j = old.ok ? await old.json() : {}, body = enc(await make(j.content ? dec(j.content) : {}));
      if ((j.content || '').replace(/\s/g, '') === body) return;
      const r = await call(siteUrl(path), { method: 'PUT', body: JSON.stringify({ message, content: body, branch: SITE.branch, ...(j.sha && { sha: j.sha }) }) });
      if (r.ok) return;
      if (i > 1 || (r.status !== 409 && r.status !== 422)) throw httpError(r);
    }
  });
  siteQueue = job.catch(() => {});
  return job;
}
async function publish() {
  let msg = '';
  try { await sitePut(SITE.path, 'Cập nhật bản xem chung', publicCopy); } catch (e) { msg = 'Đã lưu, nhưng bản xem chung chưa cập nhật. ' + e.message; }
  document.getElementById('pubE').textContent = msg;
}

/* ---- ổ khóa: mã GitHub được khóa bằng khóa chung, khóa chung được khóa bằng mật khẩu từng người ---- */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const aes = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(key, bytes) { const iv = rnd(12); return { iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)) }; }
const unseal = async (key, box) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct)));
async function pwKey(pw, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return aes(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 1000000, hash: 'SHA-256' }, k, 256));
}
const nameId = async n => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('giapha:' + n)));
async function enroll(name, pw) { // cho phép name đăng nhập bằng pw trên máy bất kỳ
  if (!data.key) await change(d => { d.key ||= b64(rnd(32)); }, name);
  const salt = rnd(16), box = await seal(await pwKey(pw, salt), unb64(data.key)), id = await nameId(name);
  const lock = await seal(await aes(unb64(data.key)), new TextEncoder().encode(JSON.stringify(cfg)));
  await sitePut('keys.json', 'Cập nhật đăng nhập', k => ({ cfg: lock, users: { ...k.users, [id]: { salt: b64(salt), ...box } } }));
}
async function expel(name) { const id = await nameId(name); await sitePut('keys.json', 'Cập nhật đăng nhập', k => { delete k.users?.[id]; return k; }); }
async function readKeys() {
  let r = await fetch(siteUrl('keys.json') + '?ref=' + SITE.branch, { cache: 'no-store' }).catch(() => null);
  if (r?.ok) return dec((await r.json()).content);
  if (r?.status === 404) return {};
  r = await fetch('https://raw.githubusercontent.com/' + [SITE.owner, SITE.repo, SITE.branch, 'keys.json'].join('/')).catch(() => null);
  if (!r || !r.ok && r.status !== 404) throw Error('Không kết nối được. Kiểm tra mạng rồi thử lại.');
  return r.ok ? r.json() : {};
}
async function loadPublic() {
  const r = await fetch('https://raw.githubusercontent.com/' + [SITE.owner, SITE.repo, SITE.branch, SITE.path].join('/')).catch(() => null);
  if (!r || !r.ok && r.status !== 404) throw Error();
  data = { users: [], people: {}, families: {}, ...(r.ok ? await r.json() : {}) };
  sha = null; // đây là bản rút gọn: lần pull sau phải tải lại bản gốc, không được ghi đè từ bản này
}

/* ---- kho dữ liệu cho trang chính ---- */
const snap = c => ({ docs: Object.entries(data[c]).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } });
const emit = () => { for (const c in listeners) for (const f of listeners[c]) f(snap(c)); };
const guard = () => { if (!user) throw Object.assign(Error(), { code: 'invalid_argument' }); };
const db = {
  doc(path) { const [c, id] = path.split('/'); return {
    async set(d) { guard(); await change(x => { x[c][id] = d; }); },
    async delete() { guard(); await change(x => { delete x[c][id]; }); } }; },
  collection: c => ({ onSnapshot(f) { listeners[c].push(f); f(snap(c)); } }),
};

/* ---- tài khoản ---- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hash(pw, salt = hex(crypto.getRandomValues(new Uint8Array(16)))) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: Uint8Array.from(salt.match(/../g), x => parseInt(x, 16)), iterations: 600000, hash: 'SHA-256' }, key, 256);
  return { salt, hash: hex(bits) };
}
/* "Cụ Ba", "cu ba" và "cuba" là một tên, để các cụ gõ kiểu nào cũng vào được */
const plainName = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, '');
function check(name, pw) {
  if (name !== undefined && !/^[a-z0-9._-]{2,40}$/.test(name)) throw Error('Tên đăng nhập cần ít nhất 2 chữ hoặc số.');
  if (pw.length < 8 || /^\d+$/.test(pw)) throw Error('Mật khẩu cần ít nhất 8 ký tự và phải có chữ.');
}
/* Mật khẩu gợi ý dễ đọc, dễ gõ: bako-tumi-4821 */
const suggest = () => { const r = crypto.getRandomValues(new Uint32Array(12)), c = 'bcdghklmnprstvx', v = 'aeiou', w = i => c[r[i] % 15] + v[r[i + 1] % 5] + c[r[i + 2] % 15] + v[r[i + 3] % 5];
  return w(0) + '-' + w(4) + '-' + [8, 9, 10, 11].map(i => r[i] % 10).join(''); };
const current = () => { const s = read(SES); return s && data.users.find(u => u.id === s.id && u.version === s.version && !u.disabled) || null; };
const logout = () => { sessionStorage.removeItem(SES); localStorage.removeItem(SES); location.reload(); };

/* ---- màn hình đăng nhập ---- */
document.head.insertAdjacentHTML('beforeend', `<style>
#gate{position:fixed;inset:0;z-index:9;overflow:auto;background:var(--field);display:grid;place-items:center;padding:20px}
#gate .in{width:min(460px,100%);min-height:0;background:var(--bg)}#gate h2{text-align:center;font-size:34px}#gate p{margin:0}
#gate .seal{justify-self:center;width:84px;font:700 54px/80px "Noto Serif TC",serif;text-align:center;background:var(--son);color:var(--gold)}
.acct{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px!important}.acct span{flex:1 1 180px;font:18px/1.3 Lora,serif}
.usr{border-top:1px solid var(--line);padding-top:12px;display:grid;gap:8px}.usr p{margin:0}
.xem :is([data-a=edit],[data-a=child],[data-a=spouse],[data-a=parent],[data-a=del],#first){display:none}
</style>`);
const field = (id, label, o = {}) => `<label>${label}<input id="${id}" type="${o.type || 'text'}" value="${esc(o.value)}" autocomplete="${o.ac || 'off'}" autocapitalize="none" spellcheck="false">${o.type === 'password' && o.ac === 'current-password' ? '<span class="ck"><input type="checkbox" id="sh"><span>Hiện mật khẩu</span></span>' : ''}</label>`;
const val = id => document.getElementById(id).value.trim();
function gate(title, body, button, submit) {
  document.getElementById('gate')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="gate"><div class="in"><span class="seal" aria-hidden="true">阮</span><h2>${title}</h2><form id="gF" novalidate>${body}<p class="err" id="gE" role="alert"></p><button class="go" id="gB">${button}</button></form><div id="gX" class="act"><button id="gQ">Quay lại xem</button></div></div></div>`);
  document.getElementById('gQ').onclick = () => location.reload();
  return new Promise(done => { document.getElementById('gF').onsubmit = async e => {
    e.preventDefault(); const b = document.getElementById('gB'); b.disabled = true; b.textContent = 'Đang xử lý…';
    try { await submit(); done(); } catch (x) { document.getElementById('gE').textContent = x.message; }
    b.disabled = false; b.textContent = button;
  }; });
}
const connectForm = () => gate('Quản trị kết nối', '<p>Chỉ quản trị cần làm, một lần trên mỗi máy.</p>'
    + field('gO', 'Chủ repo', { value: cfg?.owner || 'vietng228' }) + field('gR', 'Repo dữ liệu (private)', { value: cfg?.repo || 'giapha-data' })
    + field('gT', 'Mã truy cập GitHub (token)', { type: 'password' }), 'Kết nối', async () => {
    cfg = { owner: val('gO'), repo: val('gR'), branch: 'main', path: 'data/gia-pha.json', token: val('gT') };
    if (!cfg.owner || !cfg.repo || !cfg.token) throw Error('Điền đủ ba ô.');
    sha = null; await pull(); localStorage.setItem(CFG, JSON.stringify(cfg));
  });
async function signIn(u, keep) {
  sessionStorage.removeItem(SES); localStorage.removeItem(SES);
  (keep ? localStorage : sessionStorage).setItem(SES, JSON.stringify({ id: u.id, version: u.version })); user = u;
}
const setupForm = () => gate('Tạo quản trị đầu tiên', '<p>Gia phả chưa có tài khoản nào.</p>' + field('u', 'Tên đăng nhập', { value: 'admin', ac: 'username' })
  + field('p', 'Mật khẩu (ít nhất 8 ký tự, có chữ)', { type: 'password', ac: 'new-password' }) + field('p2', 'Nhập lại mật khẩu', { type: 'password', ac: 'new-password' }), 'Tạo tài khoản', async () => {
  const name = plainName(val('u')), pw = document.getElementById('p').value; check(name, pw);
  if (pw !== document.getElementById('p2').value) throw Error('Hai mật khẩu chưa giống nhau.');
  const u = { id: crypto.randomUUID(), username: name, role: 'admin', disabled: false, version: crypto.randomUUID(), ...await hash(pw) };
  await change(d => { if (d.users.length) throw Error('Đã có quản trị. Tải lại trang để đăng nhập.'); d.users.push(u); }, name);
  await enroll(name, pw);
  signIn(u, true);
});
const wrong = () => Error('Tên đăng nhập hoặc mật khẩu chưa đúng.');
function loginForm(admin) { // admin: vừa nhập mã GitHub trên máy này
  const p = gate(admin ? 'Quản trị đăng nhập' : 'Gia phả họ Nguyễn', field('u', 'Tên đăng nhập', { ac: 'username' }) + field('p', 'Mật khẩu', { type: 'password', ac: 'current-password' })
    + '<label class="ck"><input type="checkbox" id="k" checked><span>Nhớ đăng nhập trên máy này</span></label>', 'Đăng nhập', async () => {
    const name = plainName(val('u')), pw = document.getElementById('p').value;
    if (!admin) {
      const keys = await readKeys(), box = keys.users?.[await nameId(name)];
      if (!keys.users) throw Error('Chưa có tài khoản nào. Quản trị bấm nút bên dưới để tạo.');
      if (!box) throw wrong();
      let shared; try { shared = await unseal(await pwKey(pw, unb64(box.salt)), box); } catch { throw wrong(); }
      cfg = JSON.parse(new TextDecoder().decode(await unseal(await aes(shared), keys.cfg)));
      sha = null; await pull();
    }
    const u = data.users.find(x => x.username === name && !x.disabled);
    if (!u) throw wrong();
    if (admin) {
      if (u.role !== 'admin' || (await hash(pw, u.salt)).hash !== u.hash) throw wrong();
      await enroll(name, pw);
    }
    localStorage.setItem(CFG, JSON.stringify(cfg));
    signIn(u, document.getElementById('k').checked);
  });
  document.getElementById('sh').onchange = e => { document.getElementById('p').type = e.target.checked ? 'text' : 'password'; };
  if (!admin) {
    document.getElementById('gX').insertAdjacentHTML('beforeend', '<button id="gC">Quản trị: nhập mã GitHub</button>');
    document.getElementById('gC').onclick = async () => { await connectForm(); await (data.users.length ? loginForm(true) : setupForm()); location.reload(); };
  }
  return p;
}

/* ---- quản lý tài khoản ---- */
function accountBar() {
  document.body.classList.toggle('xem', !user);
  document.getElementById('list').insertAdjacentHTML('afterbegin', `<div class="acct">${user
    ? `<span>${esc(user.username)}, ${ROLES[user.role].toLowerCase()}</span>${user.role === 'admin' ? '<button id="aM">Tài khoản</button>' : ''}<button id="aO">Đăng xuất</button><p class="err" id="pubE" role="alert"></p>`
    : '<span>Đang xem gia phả</span><button data-in>Đăng nhập để cập nhật</button>'}</div>`);
  if (!user) {
    document.getElementById('eB').insertAdjacentHTML('beforeend', '<button data-in>Đăng nhập để cập nhật</button>');
    for (const b of document.querySelectorAll('[data-in]')) b.onclick = login; return;
  }
  document.getElementById('aO').onclick = logout;
  if (user.role === 'admin') document.getElementById('aM').onclick = () => accounts();
}
document.body.insertAdjacentHTML('beforeend', '<dialog id="acc" aria-label="Tài khoản"><div class="in" id="accIn"></div></dialog>');
function accounts(msg = '') {
  const box = document.getElementById('accIn'), dlg = document.getElementById('acc');
  box.innerHTML = `<div class="hd"><h2>Tài khoản</h2><button data-o="close">Đóng</button></div><p class="err" id="aE" role="alert">${esc(msg)}</p>`
    + data.users.map(u => `<div class="usr" data-id="${esc(u.id)}"><p>${esc(u.username)}, ${ROLES[u.role].toLowerCase()}${u.disabled ? ', đã khóa' : ''}</p><div class="act"><button data-o="pw">Đổi mật khẩu</button>${u.id === user.id ? '' : `<button data-o="lock">${u.disabled ? 'Mở khóa' : 'Khóa'}</button>`}</div></div>`).join('')
    + `<form id="aF" class="usr" novalidate><h2>Thêm tài khoản</h2>${field('nU', 'Tên đăng nhập')}${field('nP', 'Mật khẩu (sửa được, ít nhất 8 ký tự, có chữ)', { value: suggest() })}<label>Quyền<select id="nR"><option value="edit">Người cập nhật</option><option value="admin">Quản trị</option></select></label><button class="go">Thêm</button></form>`;
  if (!dlg.open) dlg.showModal();
  const fail = e => { document.getElementById('aE').textContent = e.message; dlg.scrollTop = 0; };
  const save = async (fn, done) => { try { await fn(); accounts(done); } catch (e) { fail(e); } };
  box.onclick = async e => {
    const b = e.target.closest('[data-o]'); if (!b) return;
    if (b.dataset.o === 'close') return dlg.close();
    const row = b.closest('.usr'), id = row.dataset.id;
    if (b.dataset.o === 'lock') { b.disabled = true; const t = data.users.find(x => x.id === id);
      if (t.disabled) { row.querySelector('[data-o=pw]').click(); return fail(Error('Đặt mật khẩu mới để mở khóa ' + t.username + '.')); }
      return save(async () => { await change(d => { const u = d.users.find(x => x.id === id); u.disabled = true; u.version = crypto.randomUUID(); }); await expel(t.username); }, 'Đã khóa ' + t.username + '.'); }
    if (b.dataset.o === 'pw' && !row.querySelector('form')) {
      row.insertAdjacentHTML('beforeend', `<form novalidate>${field('cP', 'Mật khẩu mới', { value: suggest() })}<button class="go">Lưu mật khẩu</button></form>`);
      row.querySelector('form').onsubmit = async ev => { ev.preventDefault(); const pw = row.querySelector('input').value;
        try { check(undefined, pw); } catch (x) { return fail(x); }
        const h = await hash(pw), version = crypto.randomUUID();
        const t = data.users.find(x => x.id === id);
        await save(async () => { await change(d => { Object.assign(d.users.find(x => x.id === id), h, { version, disabled: false }); }); await enroll(t.username, pw); }, 'Đã lưu. ' + t.username + ' đăng nhập bằng: ' + pw);
        if (id === user.id) logout(); };
    }
  };
  document.getElementById('aF').onsubmit = async e => { e.preventDefault();
    const name = plainName(val('nU')), pw = document.getElementById('nP').value, role = document.getElementById('nR').value;
    try { check(name, pw); if (data.users.some(u => u.username === name)) throw Error('Tên đăng nhập đã có.'); } catch (x) { return fail(x); }
    const u = { id: crypto.randomUUID(), username: name, role, disabled: false, version: crypto.randomUUID(), ...await hash(pw) };
    save(async () => { await change(d => { d.users.push(u); }); await enroll(name, pw); }, 'Đã thêm. Nhắn cho họ: tên ' + name + ', mật khẩu ' + pw); };
}

/* ---- khởi động ---- */
async function login() { await loginForm(false); location.reload(); }
async function open() {
  if (cfg && read(SES)) try { await pull(); user = current(); } catch { user = null; }
  if (!user) await loadPublic();
  document.getElementById('gate')?.remove();
  accountBar();
  if (!user) return db;
  publish();
  setInterval(async () => {
    if (document.hidden || busy || document.querySelector('dialog[open]')) return;
    const old = sha; try { await queue; await pull(); } catch { return; }
    if (sha === old) return;
    const u = current(); if (!u) return logout();
    if (u.role !== user.role) return location.reload();
    user = u; emit();
  }, 60000);
  return db;
}
document.body.insertAdjacentHTML('beforeend', '<div id="gate"><p>Đang mở gia phả…</p></div>');
const opened = open().catch(() => { document.getElementById('gate')?.remove(); return null; });
window.claude = { use: () => opened };
})();
