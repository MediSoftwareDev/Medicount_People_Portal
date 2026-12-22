/* Medicount Inaivo — live adapter: sign-in, loading and saving records, user administration, files.
   proto.js holds the screens; this file connects them to the server. Nothing here is trusted by the server. */
(() => {
    'use strict';
    const q = s => document.querySelector(s);
    const h = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function displayName(value) {
        return String(value || '').trim().toLocaleLowerCase()
            .replace(/(^|[\s'-])(\p{L})/gu, (_, separator, letter) => separator + letter.toLocaleUpperCase())
            .replace(/\b(qa|uat)\b/gi, acronym => acronym.toLocaleUpperCase());
    }
    function displayRole(value) {
        return String(value || '').trim().toLocaleLowerCase()
            .replace(/\b(\p{L})/gu, letter => letter.toLocaleUpperCase())
            .replace(/\b(ar|epcr|rcm|qa|uat|hr|bgv|it)\b/gi, acronym => acronym.toLocaleUpperCase());
    }
    function profileIdentity(person, titleFirst = false) {
        const title = String(person.title || '').trim(), id = String(person.id || '').trim();
        const key = value => value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
        if (title && id && key(title) === key(id)) return h(title);
        return titleFirst ? `${h(title)} · ${h(id)}` : `${h(id)} · ${h(title)}`;
    }
    function displayDate(value, timeZone) {
        const raw = String(value ?? '').trim();
        const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
        if (dateOnly) return `${dateOnly[2]}-${dateOnly[3]}-${dateOnly[1]}`;
        const date = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(date.getTime())) return raw;
        const options = { month: '2-digit', day: '2-digit', year: 'numeric', ...(timeZone ? { timeZone } : {}) };
        const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', options).formatToParts(date).map(part => [part.type, part.value]));
        return `${parts.month}-${parts.day}-${parts.year}`;
    }
    function displayDateTime(value, timeZone) {
        const date = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(date.getTime())) return String(value ?? '');
        const options = { hour: 'numeric', minute: '2-digit', ...(timeZone ? { timeZone } : {}) };
        return `${displayDate(date, timeZone)}, ${date.toLocaleTimeString('en-US', options)}`;
    }
    let started = false;
    async function api(path, opt = {}) {
        const url = new URL(`api/${path.replace(/^\/+/, '')}`, document.baseURI);
        const hasBody = opt.body !== undefined && opt.body !== null;
        const isFormData = opt.body instanceof FormData;

        const headers = new Headers(opt.headers);
        headers.set('X-PP', '1');

        if (hasBody && !isFormData && !headers.has('Content-Type')) {
            headers.set('Content-Type', 'application/json');
        }

        let body;
        if (hasBody) {
            body = isFormData ? opt.body : JSON.stringify(opt.body);
        }

        const response = await fetch(url, {
            method: opt.method || 'GET',
            credentials: 'same-origin',
            cache: 'no-store',
            headers,
            body
        });

        let data;
        try {
            data = await response.json();
        } catch {
            // HTTP errors can have an empty or non-JSON body.
        }

        if (!response.ok) {
            if (response.status === 401 && started) {
                sessionStorage.setItem(
                    'pp_msg',
                    'You were signed out. Sign in again to continue.'
                );
                location.reload();
            }

            const fallback = response.status === 429
                ? 'Too many attempts. Wait a minute and try again.'
                : `Something went wrong (${response.status}).`;

            const error = new Error(data?.error || data?.detail || data?.title || data?.message || fallback);
            error.status = response.status;
            throw error;
        }

        if (data === undefined) {
            const finalPath = new URL(response.url || url.href).pathname;
            const redirect = response.redirected ? `, redirected to ${finalPath}` : '';

            const error = new Error(
                `Expected JSON from ${url.pathname} (HTTP ${response.status}${redirect}).`
            );
            error.status = response.status;
            throw error;
        }

        return data;
    }
    /* ================= sign-in screens ================= */
    let policy = { minLen: 12 };
    function authView(stage, msg, extra) {
        q('#app').hidden = true; const a = q('#auth'); a.hidden = false;
        const head = `<div class="panio-auth-brand"><img class="inaivo-mark" src="graphics/inaivo-mark.svg" alt="" width="48" height="48"><span class="inaivo-type"><span class="inaivo-parent">Medicount</span><span class="panio-wordmark">Inaivo</span><small>Together, forward.</small></span></div>`;
        const m = msg ? `<div class="${extra && extra.ok ? 'ok' : 'err'}" role="alert">${h(msg)}</div>` : '';
        let body = '';
        if (stage === 'login') body = `<h1>Sign in</h1><p>Medicount Inaivo · Medicount Management Private Limited</p>${m}
    <form id="f-login" class="au-f" autocomplete="on"><label>Work email<input id="a-email" type="email" autocomplete="username" required></label>
    <label>Password<input id="a-pw" type="password" autocomplete="current-password" required></label><button class="go">Sign in</button></form>
    <small>Authorised users only. Activity on this system is recorded.</small>`;

        if (stage === 'password') body = `<h1>Choose a new password</h1><p>${extra && extra.voluntary ? 'Change your password.' : 'Your password must be changed before you continue.'} Use at least ${policy.minLen} characters with an upper-case letter, a lower-case letter, a number and a symbol.</p>${m}
    <form id="f-pw"><label>Current password<input id="a-cur" type="password" autocomplete="current-password" required></label>
    <label>New password<input id="a-new" type="password" autocomplete="new-password" required></label><label>New password again<input id="a-new2" type="password" autocomplete="new-password" required></label><button class="go">Save password</button></form>
    <button class="link" id="a-out">${extra && extra.voluntary ? 'Cancel' : 'Sign out'}</button>`;
        a.innerHTML = `<div class="auth-layout"><main class="au">${head}${body}</main><div class="auth-art" aria-hidden="true"><img class="auth-visual" src="graphics/inaivo-login.svg" alt="" width="960" height="540" aria-hidden="true"></div></div>`;
        const first = a.querySelector('input'); if (first) first.focus();
    }
    async function next(stage) {
        if (stage === 'ok') { location.reload(); return; }
        authView(stage === 'password' ? 'password' : 'login');
    }
    document.addEventListener('submit', async e => {
        const f = e.target; if (!f.closest('#auth')) return; e.preventDefault();
        const btn = f.querySelector('button.go'); btn.disabled = true;
        try {
            if (f.id === 'f-login') {
                const r = await api('/auth/login',
                    {
                        method: 'POST',
                        body: { email: q('#a-email').value, password: q('#a-pw').value }
                    }); await next(r.next);
            }
            if (f.id === 'f-pw') {
                if (q('#a-new').value !== q('#a-new2').value)
                    throw new Error('The two new passwords do not match.');
                const r = await api('/auth/password',
                    {
                        method: 'POST',
                        body:
                        {
                            current: q('#a-cur').value,
                            new: q('#a-new').value
                        }
                    }); await next(r.next);
            }
        } catch (err) {
            const stage = f.id === 'f-login' ? 'login' : f.id === 'f-pw' ? 'password' : null;
            if (stage) authView(stage, err.message, stage === 'password' ? { voluntary: started } : null);
            else { const box = f.parentElement.querySelector('.err') || f.insertAdjacentElement('beforebegin', Object.assign(document.createElement('div'), { className: 'err' })); box.setAttribute('role', 'alert'); box.textContent = err.message; btn.disabled = false; }
        }
    });
    document.addEventListener('click', async e => {
        if (e.target.id === 'a-out') { if (started) { location.reload(); return; } try { await api('/auth/logout', { method: 'POST' }); } catch (x) { } location.reload(); }
    });

    /* ================= loading records into the screens ================= */
    const PER = ['shift', 'ts', 'bal', 'perf', 'sal', 'confirmed', 'docs', 'bgv', 'ack', 'punch', 'access', 'edu', 'pemp', 'pkg', 'sign', 'empx'];
    const ITEMS = ['reqs', 'exits', 'claims', 'tix'];
    const SINGLES = { cfg: () => S.cfg, runs: () => S.runs, pol: () => S.pol, routing: () => S.routing, docReq: () => S.docReq, holidays: () => HOLIDAYS, docList: () => DOCS };
    let state = null, base = new Map(), ver = new Map(), firstLoad = true, nextKeyNum = 0;
    const PP = window.PP = {
        family: () => state.me.family || state.me.role,
        isSA: () => state.me.role === 'SuperAdmin',
        profileIdentity,
        managesUsers: () => ['SuperAdmin', 'HR'].includes(state.me.role),
        firstEmp: () => Object.keys(E).find(k => S.pkg[k] && S.pkg[k].st !== 'Completed') || Object.keys(E)[0],
        newKey: () => { const used = Object.keys(E).map(k => +k.slice(1) || 0); nextKeyNum = Math.max(nextKeyNum, ...used) + 1; return 'U' + String(nextKeyNum).padStart(4, '0'); },
        newId: k => 'MC-' + k.slice(1),
        users: null, files: {}, api,
        sw: (k, d, hrs) => wfhOn(k, d) ? 0 : Math.min(Number(S.ts[k]?.[d]?.sw)||0,hrs),
        pt: (k, d, f) => { const p = S.punch[k], zone = browserTimeZone(); return p && p[f] && new Date(p.in).toLocaleDateString('en-CA',{timeZone:zone})===d ? new Date(p[f]).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit',timeZone:zone }) : S.ts[k]?.[d]?.[f]||'—'; },
        month: off => { const d = new Date(window.PP_TODAY.slice(0, 7) + '-01T00:00:00'); d.setMonth(d.getMonth() + off); return iso(d).slice(0, 7); },
        // Monday of the current week (plus an offset in days), and a prototype-era date shifted to the same distance from today
        week0: (off = 0) => { const d = new Date(window.PP_TODAY + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off); return iso(d); },
        rel: p => { const d = new Date(window.PP_TODAY + 'T00:00:00'); d.setDate(d.getDate() + Math.round((new Date(p + 'T00:00:00') - new Date('2026-11-11T00:00:00')) / 864e5)); return iso(d); }
    };
    function browserTimeZone() {
        const zone = String(PP.zone || '').trim();
        const aliases = {
            'Eastern Standard Time': 'America/New_York',
            'Central Standard Time': 'America/Chicago',
            'Mountain Standard Time': 'America/Denver',
            'US Mountain Standard Time': 'America/Phoenix',
            'Pacific Standard Time': 'America/Los_Angeles',
            'India Standard Time': 'Asia/Kolkata'
        };
        const candidate = aliases[zone] || zone || 'America/New_York';
        try {
            new Intl.DateTimeFormat('en-US', { timeZone: candidate });
            return candidate;
        } catch (error) {
            console.error(`Unsupported portal time zone "${zone}". Using the browser time zone.`, error);
            return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        }
    }
    PP.browserTimeZone = browserTimeZone;
    function toast(message) {
        if (typeof PP.toast !== 'function') {
            console.error('Portal notification helper is unavailable:', message);
            return;
        }
        PP.toast(message);
    }
    const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    function splitOvrKey(key) {
        let emp = '';
        Object.keys(E).forEach(k => { if (key.startsWith(k) && k.length > emp.length) emp = k; });
        return emp ? { emp, group: key.slice(emp.length) } : null;
    }
    function setObj(target, src) { Object.keys(target).forEach(k => delete target[k]); Object.assign(target, src); }
    function hydrate(st) {
        state = st; PP.zone=st.timeZone; const me = st.me.key, by = {};
        st.docs.forEach(d => { (by[d.c] = by[d.c] || {})[d.k] = d.v; ver.set(d.c + '/' + d.k, d.ver); });
        // people
        const displayPeople = Object.fromEntries(Object.entries(by.E || {}).map(([key, person]) => [key, { ...person, name: displayName(person.name), title: displayRole(person.title) }]));
        delete E.D1; setObj(E, displayPeople); if (!E[me]) { throw new Error('Employee profile missing or access revoked. Contact HR.'); }
        TEAM.length = 0; st.reports.forEach(k => TEAM.push(k));
        Object.keys(PERSONA).forEach(r => PERSONA[r] = me);
        // dates that the prototype had fixed
        S.calMonth = S.calMonth && !firstLoad ? S.calMonth : st.today.slice(0, 7);
        const y = +st.today.slice(0, 4), mth = +st.today.slice(5, 7), fy = mth >= 4 ? y : y - 1, yy = String(fy).slice(2), y1 = String(fy + 1).slice(2);
        QS.length = 0; QS.push('AMJ-' + yy, 'JAS-' + yy, 'OND-' + yy, 'Annual-' + y1);
        if (firstLoad) S.q = mth >= 4 && mth <= 6 ? QS[0] : mth >= 7 && mth <= 9 ? QS[1] : mth >= 10 ? QS[2] : QS[3];
        // per-employee records: start from blank defaults, then lay the saved records over them
        PER.forEach(c => S[c] = {}); setObj(ASSETS, {}); setObj(OVR, {}); setObj(EDITS, {});
        Object.keys(E).forEach(k => { seedEmp(k, false); S.sal[k] = 0; });
        PER.forEach(c => Object.assign(S[c], by[c] || {}));
        Object.assign(ASSETS, by.assets || {});
        Object.entries(by.ovr || {}).forEach(([k, groups]) => Object.entries(groups).forEach(([g, vals]) => OVR[k + g] = vals));
        ITEMS.forEach(c => S[c] = Object.values(by[c] || {}).sort((a, b) => (a.id > b.id ? 1 : a.id < b.id ? -1 : 0)));
        if (firstLoad) { S.ann = []; S.kudos = []; S.log = []; S.pol = []; if (S.survey) { S.survey.r = {}; S.survey.q = ""; } S.runs = {}; }
        Object.entries(SINGLES).forEach(([c, get]) => {
            const v = by[c] && by[c]._; if (v === undefined) return; const cur = get();
            if (Array.isArray(cur)) { cur.length = 0; v.forEach(x => cur.push(x)); } else if(['cfg','routing','docReq'].includes(c))Object.assign(cur,v);else setObj(cur, v);
        });
        Object.keys(E).forEach(k=>{if(E[k].employeeType||E[k].workLocation)S.empx[k]={type:E[k].employeeType||'',loc:E[k].workLocation||'',...S.empx[k]}; DOCS.forEach(n=>{if(!S.docs[k].some(d=>d.n===n))S.docs[k].push({n,st:'Pending',why:''});});});
        const ym = st.today.slice(0, 7); if (!S.runs[ym]) S.runs[ym] = 'Draft';
        setObj(MON, {});[...new Set(Object.keys(S.runs).concat(PP.month(-1), ym))].sort().forEach(m => { const [a, b] = m.split('-').map(Number); MON[m] = { n: new Date(a, b - 1, 1).toLocaleString('en-US', { month: 'long' }) + ' ' + a, d: new Date(a, b, 0).getDate() }; });
        rid = Date.now();
        if (firstLoad) Object.values(PROFILE).forEach(groups => groups.forEach(g => g.f.forEach(f => { if (!/\{/.test(f[1])) f[1] = ''; })));
        base = collect(); firstLoad = false;
    }
    function collect() {
        const m = new Map(), put = (c, k, v, owner) => m.set(c + '/' + k, { c, k, owner, json: JSON.stringify(v) });
        Object.keys(E).forEach(k => put('E', k, E[k], k));
        PER.forEach(c => Object.keys(S[c] || {}).forEach(k => { if (E[k] && S[c][k] !== undefined) put(c, k, S[c][k], k); }));
        Object.keys(ASSETS).forEach(k => { if (E[k]) put('assets', k, ASSETS[k], k); });
        const ovr = {};
        Object.keys(OVR).forEach(k => {
            const parsed = splitOvrKey(k);
            if (parsed) (ovr[parsed.emp] = ovr[parsed.emp] || {})[parsed.group] = OVR[k];
        });
        Object.keys(ovr).forEach(e => put('ovr', e, ovr[e], e));
        ITEMS.forEach(c => (S[c] || []).forEach(it => { if (it.id == null && !it._k) it._k = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); if (!it.emp) it.emp = state.me.key; put(c, String(it.id != null ? it.id : it._k), it, it.emp); }));
        Object.entries(SINGLES).forEach(([c, get]) => { const v = get(); if (v !== undefined) put(c, '_', v, null); });
        return m;
    }
    function canWrite(c, owner) {
        const r = state.rules[c]; if (!r) return false; const role = state.me.family || state.me.role, w = r.w;
        if (c === 'punch') return false; if(c==='tix'&&owner===state.me.key)return false; if (role === 'SuperAdmin') return true; if (state.permissions?.[c + '.edit'] === false && state.permissions?.[c + '.create'] === false) return false; if (c === 'sal' && owner !== state.me.key && !state.permissions?.['sal.edit'] && !state.permissions?.['sal.create']) return false; if (['cfg','routing','docReq','docList'].includes(c)) return role === 'HR' && !!state.permissions?.[c + '.configure']; if (c === 'reqs' || (w & 16)) return true;
        if ((w & 4) && role === 'HR') return true; 
        if ((w & 1) && owner === state.me.key) return true;
        return !!((w & 2) && owner && state.reports.includes(owner) && (role !== 'TeamLead' || c === 'perf'));
    }

    /* ================= saving ================= */
    let busy = false, again = false, timer = 0;
    function badge(on) { let b = q('.ppsave'); if (on && !b) { b = document.createElement('div'); b.className = 'ppsave'; b.setAttribute('role', 'status'); b.textContent = 'Saving…'; document.body.appendChild(b); } if (!on && b) b.remove(); }
    function schedule() { clearTimeout(timer); timer = setTimeout(sync, 250); }
    async function sync() {
        if (!started) return; if (busy) { again = true; return; }
        const cur = collect(), ops = [], sent = [];
        cur.forEach((d, key) => { if (base.get(key) && base.get(key).json === d.json) return; if (!canWrite(d.c, d.owner)) return; ops.push({ c: d.c, k: d.k, v: JSON.parse(d.json), ver: ver.get(key) || 0 }); sent.push([key, d]); });
        base.forEach((d, key) => { if (cur.has(key) || !ver.get(key) || !canWrite(d.c, d.owner)) return; ops.push({ c: d.c, k: d.k, v: null, ver: ver.get(key) }); sent.push([key, null]); });
        if (!ops.length) return;
        ops.sort((a, b) => (a.c === 'E' ? 0 : 1) - (b.c === 'E' ? 0 : 1));
        busy = true; badge(true);
        try {
            const r = await api('/sync', { method: 'POST', body: { ops } });
            sent.forEach(([key, d]) => { if (d) base.set(key, d); else { base.delete(key); ver.delete(key); } });
            r.results.forEach(x => { if (x.ver) ver.set(x.c + '/' + x.k, x.ver); }); if(ops.some(x=>x.c==='E')){await extras();toast('Employee profile saved.');}
        } catch (err) { toast(err.message); await reload(); }
        finally { busy = false; badge(false); if (again) { again = false; schedule(); } }
    }
    async function reload() { try { const st = await api('/state'); ver = new Map(); hydrate(st); await extras(); render(); } catch (e) { } }
    async function poll() {
        if (!started || busy || document.hidden || q('#dlg').open) return;
        const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
        if ([...collect()].some(([k, d]) => (!base.get(k) || base.get(k).json !== d.json) && canWrite(d.c, d.owner))) return;
        try {
            const st = await api('/state', { headers: { 'X-PP-Poll': '1' } }); if(st.today!==window.PP_TODAY){location.reload();return;}
            const sig = s => s.docs.map(d => d.c + '/' + d.k + ':' + d.ver).sort().join('|');
            if (JSON.stringify(st.permissions) !== JSON.stringify(state.permissions) || st.me.role !== state.me.role) { location.reload(); return; } if (sig(st) !== sig(state)) { ver = new Map(); hydrate(st); await extras(); render(); }
        } catch (e) { }
    }
    async function extras() {
        if (PP.isSA()) {
            try {
                const rows = await api('/audit?take=300');
                S.log = rows.map(a => ({ t: displayDateTime(new Date(/Z$/.test(a.at) ? a.at : a.at + 'Z')), who: a.email || 'system', m: a.action === 'app' ? a.detail : a.action + (a.target ? ' · ' + a.target : '') + (a.detail ? ' · ' + a.detail : '') }));
            } catch (e) { }
        }
        if (PP.managesUsers()) { try { PP.users = await api('/admin/users'); if (PP.isSA()) PP.policies = await api('/admin/permissions'); } catch (e) { toast(e.message); } }
    }

    function installOperations(){
        const allowed=(c,a)=>state.effective?.[c]?.[a] ?? state.permissions?.[c+'.'+a]!==false;
        PP.allowed=allowed;
        const own=()=>state.me.key;
        let pending=false, history=[], corrections=[], payslips=[], historyError='', payError='', historyLoaded=false, payLoaded=false, payLoading=false;
        const time=v=>v?displayDateTime(v,browserTimeZone()):'—';
        const reconRows=()=>{const rows=history.map(x=>{const p=x.punch,t=S.ts[x.emp]?.[x.date],n=p.out?Math.max(0,workMs(p,p.out)/3600000):null;return [h(E[x.emp]?.name||x.emp),h(displayDate(x.date)),time(p.in),time(p.out),n===null?'Open':n.toFixed(2),t?h(t.h):'—',t?.correctionId?'Corrected (approved)':n===null?'Open shift / missing punch out':!t?'Missing timesheet':Math.abs(n-Number(t.h))>.02?'Mismatch':'Matched'];});const seen=new Set(history.map(x=>x.emp+'|'+x.date));for(const [emp,days] of Object.entries(S.ts))for(const [date,t] of Object.entries(days||{}))if(Number(t.h)>0&&!seen.has(emp+'|'+date))rows.push([h(E[emp]?.name||emp),h(displayDate(date)),'—','—','—',h(t.h),t.correctionId?'Corrected (approved)':'No recorded punches']);return rows;};
        const refreshHistory=async()=>{try{const [a,b]=await Promise.all([api('/attendance/history'),api('/attendance/corrections')]);history=[...new Map(a.map(x=>[x.emp+'|'+x.date,x])).values()];corrections=b;historyError='';}catch(e){historyError=e.message;}historyLoaded=true;if(['attendance','breaksheet','reconciliation'].includes(S.view))render();};
        const photo = () => {
            const k = own(),
                f = (PP.files[k] || []).find(x => x.context === 'profile-photo') || (PP.files[k] || []).find(x => x.context === 'document:Passport-size photograph' && /\.(jpe?g|png)$/i.test(x.name));
            return `<div class="panel employee-photo-panel dashboard-person"><div class="employee-avatar"><span>${h(E[k].name.split(/\s+/).slice(0, 2).map(n => n[0]).join(''))}</span>${f ? `<img class="employee-portrait" src="api/profile-photo/${encodeURIComponent(f.id)}" alt="Your profile photograph">` : ''}</div><div><h2>${h(E[k].name)}</h2><p>${profileIdentity(E[k], true)}</p><a href="#profile">My profile</a></div></div>`;
        };
        const home=VIEWS.home;VIEWS.home=()=>photo()+home();
        const attendance=VIEWS.attendance;VIEWS.attendance=()=>{
            if(!historyLoaded){historyLoaded=true;refreshHistory();}
            const tab=S.view==='breaksheet'?'breaks':S.view==='reconciliation'?'reconcile':'clock';const tabs=tabsH('attOps',[['clock','Punch & timesheet'],['breaks','Break sheet'],['reconcile','Punch reconciliation']],tab);
            if(tab==='clock')return tabs+attendance();
            if(tab==='breaks')return tabs+punchCard(me())+`<section class="panel"><div class="head"><div><h2>Break sheet</h2><p>Recorded shift and break history · authorized employees only</p></div><button class="btn" data-act="att-refresh">Refresh</button></div>${historyError?`<p role="alert">${h(historyError)}</p>`:''}${tblH(['Employee','Shift date','Punch in','Punch out','Break type','Start','End','Minutes'],history.flatMap(x=>(x.punch.breaks||[]).map(b=>[h(E[x.emp]?.name||x.emp),h(displayDate(x.date)),time(x.punch.in),time(x.punch.out),h(b.type),time(b.start),time(b.end),b.end?Math.max(0,Math.round((b.end-b.start)/60000)):(!x.punch.out&&S.punch[x.emp]?.in===x.punch.in&&!S.punch[x.emp]?.out?Math.max(0,Math.round((Date.now()-b.start)/60000)):"Not recorded")])),'No recorded breaks.')}</section>`;
            return tabs+`<section class="panel"><div class="head"><div><h2>Punch reconciliation</h2><p>Compare recorded punches with the timesheet and request a correction.</p></div><button class="btn" data-act="att-refresh">Refresh</button></div>${historyError?`<p role="alert">${h(historyError)}</p>`:''}${tblH(['Employee','Date','Punch in','Punch out','Net hours','Timesheet hours','Check'],reconRows(),'No punches recorded.')}</section><section class="panel"><h2>Request attendance correction</h2><p class="muted">Shift date uses the configured portal time zone (${h(PP.zone||'America/New_York')}); enter actual times in your device’s local time. Original punch history is retained.</p><div class="form"><label class="f">Shift date<input id="rc-date" type="date" value="${h(TODAY)}"></label><label class="f">Correct punch in<input id="rc-in" type="datetime-local"></label><label class="f">Correct punch out<input id="rc-out" type="datetime-local"></label><label class="f">Break minutes<input id="rc-break" type="number" min="0" value="0"></label><label class="f wide">Reason<textarea id="rc-reason" maxlength="1000"></textarea></label></div><button class="btn pri" data-act="att-correction">Submit correction</button></section><section class="panel"><h2>Correction requests</h2>${tblH(['Employee','Date','Reason','Status','Reviewer comment','Actions'],corrections.map(x=>[h(E[x.emp]?.name||x.emp),h(displayDate(x.value.date)),h(x.value.reason),h(x.value.status),h(x.value.comment||'—'),x.canReview&&x.value.status==='Pending'?`<button class="btn sm pri" data-act="att-decision" data-id="${h(x.id)}" data-decision="Approved">Approve</button> <button class="btn sm" data-act="att-decision" data-id="${h(x.id)}" data-decision="Rejected">Reject</button>`:'—']),'No correction requests.')}</section>`;
        };
        VIEWS.breaksheet=VIEWS.attendance;VIEWS.reconciliation=VIEWS.attendance;VIEWS.monitoring=()=>`<div class="head"><div><h1>People Monitoring</h1><p>Live punch and break status</p></div></div>`+teamToday();
        const originalTab=ACT.tab;ACT.tab=(d,el)=>{if(d.v==='attOps'){S.tab.attOps=d.t;const target={clock:'attendance',breaks:'breaksheet',reconcile:'reconciliation'}[d.t];if(S.view===target)render();else location.hash=target;return;}return originalTab(d,el);};
        const originalApprovals=VIEWS.approvals;VIEWS.approvals=()=>`<div class="panel"><h2>Attendance reconciliation</h2><p>Review correction requests from employees within your authorized scope.</p><a class="btn" href="#reconciliation">Open punch reconciliation</a></div>`+originalApprovals();
        const pageLoader = q('#page-loading');
        const pageLoaderMessage = pageLoader?.querySelector('.page-loading-message');
        let pageLoaderTimer = 0, pageLoaderStarted = 0;
        const showPageLoader = message => {
            if (!pageLoader) return;
            clearTimeout(pageLoaderTimer);
            pageLoaderStarted = performance.now();
            if (pageLoaderMessage) pageLoaderMessage.textContent = message;
            pageLoader.hidden = false;
            pageLoaderTimer = setTimeout(() => { pageLoader.hidden = true; }, 3000);
        };
        const hidePageLoader = () => {
            if (!pageLoader || pageLoader.hidden) return;
            const remaining = Math.max(0, 250 - (performance.now() - pageLoaderStarted));
            clearTimeout(pageLoaderTimer);
            pageLoaderTimer = setTimeout(() => { pageLoader.hidden = true; }, remaining);
        };
        document.addEventListener('click', e => {
            const link = e.target.closest('a[href^="#"]');
            if (link && link.hash && link.hash !== '#main' && link.hash !== location.hash) {
                showPageLoader('Opening the selected page…');
                return;
            }
            const roleButton = e.target.closest('[data-role]');
            if (roleButton && roleButton.dataset.role !== S.role) {
                showPageLoader('Switching workspace…');
                return;
            }
            const action = e.target.closest('[data-act]')?.dataset.act;
            const hasSelection = document.querySelector('.apc:checked');
            const hasReason = q('#rf-why')?.value.trim();
            if ((action === 'approve' && hasSelection) || (action === 'refer-send' && hasSelection && hasReason) || action === 'dash-ok') showPageLoader('Updating selected items…');
        }, true);
        const run=async(path,body,refresh=true)=>{if(pending)return;pending=true;try{const result=await api(path,{method:'POST',body});if(refresh){await reload();await refreshHistory();}return result;}catch(e){toast(e.message);}finally{pending=false;}};
        for(const [act,action] of Object.entries({'punch-in':'in','punch-out':'out','brk-start':'break-start','brk-end':'break-end'}))ACT[act]=async()=>{const result=await run('/attendance/punch',{action,type:q('#pn-type')?.value||null});if(result)toast('Attendance saved.');};
        ACT['att-refresh']=refreshHistory;
        ACT['ts-copy']=async()=>{await refreshHistory();let count=0;for(const x of history.filter(x=>x.emp===own()&&x.punch.out)){const el=q('#ts-'+x.date);if(el){el.value=(workMs(x.punch,x.punch.out)/3600000).toFixed(2);count++;}}toast(count?count+' recorded days loaded. Save or submit the timesheet.':'No completed punches for the displayed week.');};
        ACT['att-correction']=async()=>{const a=q('#rc-in').value,b=q('#rc-out').value; if(!a||!b||!q('#rc-reason').value.trim())return toast('Enter both punch times and a reason.'); const r=await run('/attendance/correction',{date:q('#rc-date').value,in:new Date(a).toISOString(),out:new Date(b).toISOString(),breakMinutes:Number(q('#rc-break').value),reason:q('#rc-reason').value.trim()});if(r)toast('Correction submitted.');};
        ACT['att-decision']=d=>dlg(`<h2>${h(d.decision)} correction</h2><label class="f">Review comment<textarea id="rc-review" maxlength="1000"></textarea></label><div class="row"><button class="btn pri" data-act="att-decide-save" data-id="${h(d.id)}" data-decision="${h(d.decision)}">Confirm</button><button class="btn" data-act="close">Cancel</button></div>`);
        ACT['att-decide-save']=async d=>{const reason=q('#rc-review').value.trim();if(!reason)return toast('A review comment is required.');const r=await run('/attendance/correction/'+encodeURIComponent(d.id),{decision:d.decision,reason});if(r){q('#dlg').close();toast('Correction reviewed.');}};
        ACT['hd-add']=async()=>{const question=q('#hd-txt').value.trim();if(!question)return toast('Type your question.');const r=await run('/helpdesk',{category:q('#hd-cat').value,question},false);if(r){await reload();toast(r.emailSent?'Ticket saved and HR email sent.':'Ticket saved; HR email failed. Contact HR.');}};
        ACT['asset-report']=async()=>{const r=await run('/helpdesk',{category:'Asset damage or loss',question:'Reported from My assets. HR to follow up.'},false);if(r){await reload();toast(r.emailSent?'Ticket saved and HR notified.':'Ticket saved; HR email failed.');}};
        const loadPay=async()=>{if(payLoading)return;payLoading=true;payLoaded=true;payError='';if(S.view==='pay')render();try{payslips=await api('/payslips');}catch(e){payError=e.status===503?'Payslips are not configured for this environment. Contact HR.':e.status===502?'Payslips are temporarily unavailable. Try again later or contact HR.':e.message;}finally{payLoading=false;if(S.view==='pay')render();}};
        VIEWS.pay=()=>{if(!payLoaded)loadPay();return `<div class="head"><div><h1>Payslips</h1><p>Your published payslips from Zoho</p></div><button class="btn" data-act="zoho-refresh" ${payLoading?'disabled':''}>Refresh</button></div><div class="panel">${payLoading?'<p role="status">Loading payslips…</p>':payError?`<p role="alert">${h(payError)}</p>`:tblH(['Payslip','Modified date','Download'],payslips.map(x=>[h(x.name),h(displayDate(x.date)),allowed('sal','download')?`<a class="btn sm" href="api/payslips/${encodeURIComponent(x.id)}">Download PDF</a>`:'Not permitted']),'No published payslips found.')}</div>`;};
        ACT['zoho-refresh']=loadPay;
        delete VIEWS.engage;
        const oldRender=render;
        render=function(){
            try { oldRender(); }
            finally { hidePageLoader(); }
            const guards={'punch-in':['punch','create'],'punch-out':['punch','edit'],'brk-start':['punch','edit'],'brk-end':['punch','edit'],'att-correction':['reqs','submit'],'hd-add':['tix','create'],'asset-report':['tix','create'],'ts-save':['ts','edit'],'ts-copy':['ts','edit'],'ts-submit':['ts','submit']};for(const b of document.querySelectorAll('#main [data-act]')){const a=guards[b.dataset.act];if(a&&state.permissions?.[a.join('.')]===false){b.disabled=true;b.title='Restricted by your assigned role permissions';}}
        };
    }
    /* ================= start ================= */
    PP.ready = async function () {
        // a new employee starts with no leave balance and an empty history; HR sets the balances
        const _seed = seedEmp; seedEmp = function (k, done) { const had = !!S.bal[k]; _seed(k, done); if (!had) Object.values(S.bal[k]).forEach(b => { b.avail = 0; b.used = 0; }); if (!done) S.pkg[k].hist = []; };
        hydrate(state); await extras();
        try { PP.files[state.me.key]=await api('/files?emp='+encodeURIComponent(state.me.key)); } catch {}
        installOperations();
        // navigation: drop the review pages, add user administration for the super admin
        for (let i = NAV.length - 1; i >= 0; i--) if (['scope', 'comply', 'engage'].includes(NAV[i][0]) || (NAV[i][0] === 'sep' && NAV[i][1] === 'Review')) NAV.splice(i, 1);
        const ai=NAV.findIndex(x=>x[0]==='attendance');if(ai>=0)NAV.splice(ai+1,0,['breaksheet','Break sheet','emp mgr hr'],['reconciliation','Punch reconciliation','emp mgr hr'],['monitoring','People Monitoring','mgr hr']);
        if (PP.managesUsers()) NAV.push(['sep', 'Security', 'hr'], ['users', 'Users and security', 'hr']); if (PP.isSA()) NAV.push(['permissions','Role permissions','hr']);
        const role = state.me.family || state.me.role, allowed = { emp: true, mgr: ['Manager','TeamLead','SuperAdmin'].includes(role), hr: role === 'HR' || role === 'SuperAdmin' };
        document.querySelectorAll('.seg [data-role]').forEach(b => { b.hidden = !allowed[b.dataset.role]; b.textContent = ({emp:'Self-service',mgr:'People workspace',hr:'Administration'})[b.dataset.role]; });
        if (Object.values(allowed).filter(Boolean).length < 2) q('.seg').hidden = true;
        document.addEventListener('click', e => { const b = e.target.closest('[data-role]'); if (b && !allowed[b.dataset.role]) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
        const moduleCollections={people:'E',profile:'E',onboard:'pkg',attendance:'punch',breaksheet:'punch',reconciliation:'punch',monitoring:'punch',leave:'reqs',wfh:'reqs',pay:'sal',performance:'perf',claims:'claims',assets:'assets',policies:'pol',requests:'tix',exits:'exits',bgv:'bgv',shifts:'shift',reports:'E',approvals:'reqs',admin:'cfg'};
        for(let i=NAV.length-1;i>=0;i--){const col=moduleCollections[NAV[i][0]];if(col && state.permissions?.[col+'.view']===false && NAV[i][0]!=='profile') NAV.splice(i,1);}
        for(const item of NAV) if(item[0]==='pay') item[1]='Payslips';
        if(role==='TeamLead'){for(let i=NAV.length-1;i>=0;i--)if(['approvals','bgv'].includes(NAV[i][0]))NAV.splice(i,1);}
        if(role==='Manager'){for(let i=NAV.length-1;i>=0;i--)if(NAV[i][0]==='bgv')NAV.splice(i,1);}
        S.role = allowed.hr ? 'hr' : allowed.mgr ? 'mgr' : 'emp';
        q('.skip-link')?.addEventListener('click',e=>{e.preventDefault();q('#main').focus();});
        q('#who').insertAdjacentHTML('afterend', '<div class="ppbtns"><button type="button" id="pp-pw">Change password</button><button type="button" id="pp-out">Sign out</button></div>');
        q('#pp-out').onclick = async () => { await sync(); try { await api('/auth/logout', { method: 'POST' }); } catch (e) { } location.reload(); };
        q('#pp-pw').onclick = () => authView('password', '', { voluntary: true });
        // server-side audit trail replaces the in-page log
        log = function (m) { S.log.unshift({ t: displayDateTime(new Date()), who: state.me.email, m }); api('/note', { method: 'POST', body: { m: String(m).slice(0, 500) } }).catch(() => { }); };
        // letters can be printed (or saved as PDF from the print window)
        const _dlg = dlg; dlg = function (html) { _dlg(/class="sheet/.test(html) ? html.replace(/<div class="row">(?![\s\S]*<div class="row">)/, '<div class="row"><button class="btn" data-act="pp-print">Print or save as PDF</button>') : html); };
        ACT['pp-print'] = () => { let a = q('#printarea'); if (!a) { a = document.createElement('div'); a.id = 'printarea'; document.body.appendChild(a); } a.innerHTML = q('#dlg .sheet').outerHTML; window.print(); };
        users();
        ['click', 'change', 'input'].forEach(ev => document.addEventListener(ev, schedule));
        window.addEventListener('beforeunload', () => { clearTimeout(timer); });
        setInterval(poll, 45000); document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
        q('#auth').hidden = true; q('#app').hidden = false; started = true; go();
    };

    /* ================= files: upload on choose, list and download ================= */
    document.addEventListener('change', async e => {
        const t = e.target; if (!started || t.type !== 'file' || !t.files.length || t._ok) { if (t && t._ok) t._ok = false; return; }
        e.stopImmediatePropagation();
        if (t.id === 'profile-photo-upload') {
            const file = t.files[0];
            if (!['image/jpeg','image/png'].includes(file.type) || file.size > 5*1024*1024) { t.value=''; toast('Choose a JPG or PNG image up to 5 MB.'); return; }
            const emp = t.dataset.emp, fd = new FormData(); fd.append('file', file); fd.append('emp', emp); fd.append('ctx', 'profile-photo'); t.disabled = true;
            try { await api('/files', {method:'POST',body:fd}); delete PP.files[emp]; render(); toast('Employee photo saved.'); }
            catch(err) { t.disabled=false; t.value=''; toast(err.message); }
            return;
        }
        const emp = (S.role === 'hr' && S.viewEmp) || state.me.key, label = t.closest('label'), ctx = ((t.getAttribute('aria-label') || (label ? label.textContent : '') || t.id) + '').trim().slice(0, 100);
        const fd = new FormData(); fd.append('file', t.files[0]); fd.append('emp', emp); fd.append('ctx', ctx);
        if(t.classList.contains('doc-up')) fd.set('ctx', 'document:'+S.docs[emp][+t.dataset.doc].n);
        try { const uploaded = await api('/files', { method: 'POST', body: fd }); if(t.classList.contains('doc-up')) S.docs[emp][+t.dataset.doc].fileId=uploaded.id; delete PP.files[emp]; t._ok = true; t.dispatchEvent(new Event('change', { bubbles: true })); }
        catch (err) { t.value = ''; toast(err.message); }
    }, true);
    function filesPanel(emp) {
        const list = PP.files[emp];
        if (!list) { PP.files[emp] = []; api('/files?emp=' + encodeURIComponent(emp)).then(r => { PP.files[emp] = r; r.loaded = true; if (S.view === 'profile' || S.view === 'home' || r.length) render(); }).catch(err => { PP.files[emp].error=err.message; render(); }); }
        const rows = (list || []).map(f => `<tr><td><a href="api/files/${f.id}" download>${h(f.name)}</a></td><td>${h(f.context)}</td><td>${h(displayDate(new Date(/Z$/.test(f.at) ? f.at : f.at + 'Z')))}</td><td>${h(f.uploadedBy)}</td><td>${f.context?.startsWith("document:") && ["Draft","Returned"].includes(S.pkg[emp]?.st) ? `<button class="btn sm" data-act="pp-file-delete" data-id="${h(f.id)}" data-e="${h(emp)}">Remove</button>` : "Retained"}</td></tr>`).join('');
        return `<div class="panel"><h2>Uploaded files</h2>${rows ? `<div class="scroll"><table><tr><th>File</th><th>Uploaded for</th><th>Date</th><th>By</th><th>Action</th></tr>${rows}</table></div>` : `<p class="muted">${list?.error?h(list.error):list?.loaded?'No files uploaded yet.':'Loading files…'}</p>`}<p class="small muted">Files are stored encrypted. Every download is recorded.</p></div>`;
    }

    document.addEventListener('error', e => { if(e.target.classList?.contains('employee-portrait')) e.target.hidden=true; }, true);

    /* ================= users and security (super admin) ================= */
    function users() {
        if (PP.isSA()) {
            VIEWS.permissions = () => {
                const policies = PP.policies || { roles: {}, collections: [], actions: [] }, names = Object.keys(policies.roles).filter(x => x !== 'SuperAdmin'), selected = S.tab.policyRole || names[0], policy = policies.roles[selected] || {family:'Employee', actions:{}};
                return `<div class="head"><div><h1>Role permissions</h1><p>Configure action-level restrictions and explicit payroll/configuration grants. Changes apply to the next API authorization.</p></div></div><div class="panel"><div class="form"><label class="f">Select role<select id="policy-source">${names.map(n=>`<option value="${h(n)}" ${n===selected?'selected':''}>${h(({HR:"HR Admin / HR Manager",Manager:"Department Manager",TeamLead:"Team Lead / Supervisor",Employee:"Employee"})[n]||n)}</option>`).join('')}</select></label></div><p class="small muted">Default inherits the role family. Deny restricts the action. Allow does not override confidential-data or hierarchy safeguards. Super Admin cannot be modified.</p><div class="scroll"><table><thead><tr><th scope="col">Record type</th>${policies.actions.map(a=>`<th scope="col">${h(a)}</th>`).join('')}</tr></thead><tbody>${policies.collections.map(c=>`<tr><th scope="row">${h(({E:'Employee management / directory',shift:'Shift roster',ts:'Timesheet',bal:'Leave balances',perf:'Performance',sal:'Payslips / payroll',confirmed:'Employment confirmation',docs:'Employee documents',bgv:'Background verification',ack:'Policy acknowledgments',punch:'Punch, breaks & reconciliation',access:'Access records',edu:'Education',pemp:'Previous employment',pkg:'Onboarding',sign:'Document signing',empx:'Employment details',assets:'Assets',ovr:'Confidential profile fields',reqs:'Requests & approvals',exits:'Offboarding',claims:'Claims',tix:'HR helpdesk',cfg:'System settings',runs:'Payroll runs (legacy)',pol:'Policies',routing:'Approval routing',docReq:'Document requirements',holidays:'Holidays',docList:'Document master'})[c]||c)}</th>${policies.actions.map(a=>{const k=c+'.'+a,v=policy.actions[k];return `<td><select class="policy-cell" data-k="${h(k)}" aria-label="${h(c+' '+a)}"><option value="default" ${v===undefined?'selected':''}>Default: ${h(policies.defaults?.[selected]?.[k]||'inherited')}</option><option value="true" ${v===true?'selected':''}>Allow</option><option value="false" ${v===false?'selected':''}>Deny</option></select></td>`}).join('')}</tr>`).join('')}</tbody></table></div><button class="btn pri" data-act="policy-save">Save role</button></div>`;
            };
            ACT['policy-save'] = async () => { const name=q('#policy-source').value, family=name, actions={}; document.querySelectorAll('.policy-cell').forEach(x=>{if(x.value!=='default')actions[x.dataset.k]=x.value==='true'}); try {await api('/admin/permissions/'+encodeURIComponent(name),{method:'PUT',body:{family,actions}}); PP.policies=await api('/admin/permissions'); S.tab.policyRole=name; toast('Role saved.'); render();} catch(e){toast(e.message);} };
            document.addEventListener('change',e=>{if(e.target.id==='policy-source'){S.tab.policyRole=e.target.value;render();}});
        }
        ACT['pp-file-delete']=async d=>{if(!confirm('Remove this draft attachment? Its audit history will be retained.'))return;try{await sync();await api('/files/'+encodeURIComponent(d.id),{method:'DELETE'});delete PP.files[d.e];await reload();toast('Attachment removed.');}catch(e){toast(e.message)}};
        const _prof = VIEWS.profile; VIEWS.profile = () => {
            const emp = (S.role === 'hr' && S.viewEmp) || state.me.key, person = E[emp];
            if (!person) return _prof();
            const panel = filesPanel(emp), files = PP.files[emp] || [];
            const photo = files.find(f => f.context === 'profile-photo') || files.find(f => f.context === 'document:Passport-size photograph' && /\.(jpe?g|png)$/i.test(f.name));
            const initials = h(String(person.name || '').trim().split(/\s+/).slice(0,2).map(n=>n[0]||'').join('').toUpperCase());
            const canUpload = emp === state.me.key || S.role === 'hr';
            const portrait = `<div class="panel employee-photo-panel"><div class="employee-avatar"><span aria-hidden="true">${initials || '?'}</span>${photo ? `<img src="api/profile-photo/${encodeURIComponent(photo.id)}" alt="Employee profile photograph" class="employee-portrait">` : ''}</div><div class="employee-photo-info"><h2>${h(person.name)}</h2><p>${profileIdentity(person)}</p>${canUpload ? `<label class="f">${photo?'Replace':'Upload'} profile photo<input id="profile-photo-upload" type="file" accept="image/jpeg,image/png" data-emp="${h(emp)}"></label><p class="small muted">JPG or PNG, maximum 5 MB.</p>` : ''}</div></div>`;
            return portrait + _prof() + panel;
        };
        const _onb = VIEWS.onboard; VIEWS.onboard = () => _onb() + (S.role === 'emp' ? filesPanel(state.me.key) : S.role === 'hr' && (S.tab.onboard === 'verify') ? filesPanel(S.tab.obEmp || PP.firstEmp()) : '');
        const _leave = VIEWS.leave; VIEWS.leave = () => _leave() + (S.role !== 'hr' ? '' : `<div class="panel"><h2>Leave balances (HR)</h2><p class="muted">Days available to each employee. Approved leave is deducted automatically.</p><div class="scroll"><table><tr><th>Employee</th>${Object.values(S.bal[Object.keys(E)[0]]).map(b => `<th>${h(b.name)}</th>`).join('')}</tr>
    ${Object.keys(E).map(k => `<tr><td>${h(E[k].name)} · ${h(E[k].id)}</td>${Object.keys(S.bal[k]).map(t => `<td><input class="pp-bal" type="number" min="0" step="0.5" value="${S.bal[k][t].avail}" data-e="${k}" data-t="${t}" aria-label="${h(S.bal[k][t].name)} available for ${h(E[k].name)}" style="width:90px;min-height:38px;border:1px solid #c9d1d6;border-radius:8px;padding:0 8px;font:inherit"></td>`).join('')}</tr>`).join('')}</table></div></div>`);
        document.addEventListener('change', e => { const t = e.target; if (!t.classList || !t.classList.contains('pp-bal')) return; const v = Math.max(0, parseFloat(t.value) || 0); S.bal[t.dataset.e][t.dataset.t].avail = v; log('Set ' + S.bal[t.dataset.e][t.dataset.t].name + ' balance of ' + E[t.dataset.e].name + ' to ' + v); toast('Balance saved.'); });
        if (!PP.managesUsers()) return;
        VIEWS.users = () => {
            const us = PP.users?.users || [], free = (PP.users?.availableEmployees || []).filter(k => E[k]);
            const roles = PP.isSA() ? Object.keys(PP.policies?.roles || { Employee: {}, HR: {}, Manager: {}, TeamLead: {}, SuperAdmin: {} }) : ['Employee'];
            const roleName = role => ({SuperAdmin:'Super Admin', HR:'HR Admin / HR Manager', Manager:'Department Manager', TeamLead:'Team Lead / Supervisor', Employee:'Employee'}[role] || 'Unsupported legacy role');
            const d = x => x ? displayDateTime(new Date(/Z$/.test(x) ? x : x + 'Z')) : 'Never';
            const flag = u => !['Employee','HR','Manager','TeamLead','SuperAdmin'].includes(u.role) ? '<span class="chip bad">Role reassignment required</span>' : u.disabled ? '<span class="chip bad">Disabled</span>' : u.locked ? '<span class="chip bad">Locked</span>' : u.mustChangePassword ? '<span class="chip warn">Temporary password</span>' : '<span class="chip good">Active</span>';
            return `<div class="head"><div><h1>Users and security</h1><p>Logins, roles, password resets and account status.</p></div></div>
    ${S.tab.temp ? `<div class="rule warn"><b>Temporary password for ${h(S.tab.temp.email)}:</b> <code>${h(S.tab.temp.pw)}</code> — give it to the person directly. It is shown only once and must be changed at first sign-in. <button class="btn sm" data-act="pp-temp-ok">Done</button></div>` : ''}
    <div class="panel"><h2>Logins</h2><div class="scroll"><table><tr><th>Email</th><th>Employee</th><th>Role</th><th>Permission set</th><th>Status</th><th>Last sign-in</th><th>Actions</th></tr>
    ${us.map(u => `<tr><td>${h(u.email)}</td><td class="nowrap">${E[u.empKey] ? h(E[u.empKey].name) + ' · ' + h(E[u.empKey].id) : h(u.empKey)}</td>
      <td>${PP.isSA() && u.email !== state.me.email ? `<select class="pp-role" data-id="${u.id}" aria-label="Role for ${h(u.email)}">${!roles.includes(u.role)?'<option value="" selected disabled>Assign supported role</option>':''}${roles.map(r => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${roleName(r)}</option>`).join('')}</select>` : h(roleName(u.role))}</td>
      <td>${PP.isSA() && u.role !== 'SuperAdmin' && u.email !== state.me.email ? `<select class="pp-permset" data-id="${u.id}" aria-label="Permission set for ${h(u.email)}"><option value="">Role default</option>${roles.filter(r=>r!=='SuperAdmin' && PP.policies?.roles[r]?.family === PP.policies?.roles[u.role]?.family).map(r=>`<option value="${h(r)}" ${r===u.permissionSet?'selected':''}>${h(r)}</option>`).join('')}</select>` : h(u.permissionSet || 'Role default')}</td><td>${flag(u)}</td><td class="nowrap">${d(u.lastLoginAt)}</td><td style="min-width:260px">${u.email === state.me.email ? 'Current account' : `<button class="btn sm" data-act="pp-user" data-id="${u.id}" data-a="reset-password" data-e="${h(u.email)}">Reset password</button> ${u.locked ? `<button class="btn sm" data-act="pp-user" data-id="${u.id}" data-a="unlock">Unlock</button> ` : ''}<button class="btn sm" data-act="pp-user" data-id="${u.id}" data-a="${u.disabled ? 'enable' : 'disable'}">${u.disabled ? 'Enable' : 'Disable'}</button>`}</td></tr>`).join('')}</table></div></div>
    
      <div class="panel"><h2>Create a login</h2><div class="form">
    <label class="f">Employee<select id="nu-emp"><option value="">Select existing employee</option>${free.map(k => `<option value="${h(k)}">${h(E[k].name)} · ${h(E[k].id)}</option>`).join('')}</select></label>
    <p class="small muted">Create employee details under Employees before creating a login.</p>
    <label class="f">Work email<input id="nu-email" type="email" maxlength="200" autocomplete="off"></label>
    <label class="f">Role<select id="nu-role">${roles.map(r => `<option value="${r}">${roleName(r)}</option>`).join('')}</select></label></div>
    <button class="btn pri" data-act="pp-user-add">Create login</button></div>
    <div class="panel"><h2>Sign-in rules in force</h2><dl class="kv"><dt>Password</dt><dd>At least ${policy.minLen} characters with upper case, lower case, number and symbol; changed every ${policy.maxAgeDays} days; last 5 cannot be reused</dd><dt>Sign-in method</dt><dd>Work email and password</dd><dt>Lockout</dt><dd>Account locks after 5 wrong attempts</dd><dt>Sessions</dt><dd>Signed out after 30 minutes without activity</dd></dl></div>`;
        };
        const refresh = async () => { PP.users = await api('/admin/users'); render(); };
        ACT['pp-temp-ok'] = () => { S.tab.temp = null; render(); };
        ACT['pp-user'] = async d => { try { const r = await api('/admin/users/' + d.id + '/' + d.a, { method: 'POST', body: {} }); if (r.tempPassword) S.tab.temp = { email: d.e, pw: r.tempPassword }; toast('Done.'); await refresh(); } catch (e) { toast(e.message); } };
        ACT['pp-user-add'] = async () => { const email = q('#nu-email').value.trim(); try { const r = await api('/admin/users', { method: 'POST', body: { email, empKey: q('#nu-emp').value, role: q('#nu-role').value } }); S.tab.temp = { email, pw: r.tempPassword }; await refresh(); } catch (e) { toast(e.message); } };
        document.addEventListener('change', async e => { const t = e.target; if (t.id === 'nu-emp' && E[t.value]) q('#nu-email').value=E[t.value].email || '';  if (!t.classList || !(t.classList.contains('pp-role')||t.classList.contains('pp-permset'))) return; try { await api('/admin/users/' + t.dataset.id + (t.classList.contains('pp-permset')?'/permission-set':'/role'), { method: 'POST', body: { role: t.value } }); toast('Role changed.'); } catch (err) { toast(err.message); } await refresh(); });
    }

    /* ================= boot ================= */
    (async () => {
        const loading=q('#inaivo-loading');
        let me;
        try {
            me = await api('/me');
            if(loading)loading.hidden=true;
        }
        catch (e) {
            if(loading)loading.hidden=true;
            authView('login', 'The portal cannot reach its server. Try again in a moment.');
            return;
        }
        policy = me.policy || policy;
        const msg = sessionStorage.getItem('pp_msg'); sessionStorage.removeItem('pp_msg');
        if (me.stage !== 'ok') { authView(me.stage === 'password' ? 'password' : 'login', msg || ''); return; }
        try { state = await api('/state'); } catch (e) { authView('login', e.message); return; }
        window.PP_TODAY = state.today;
        const s = document.createElement('script');
        s.src = 'proto.js?v=inaivo-9';
        s.onerror = () => authView('login', 'The portal could not load. Refresh the page.');
        document.body.appendChild(s);
    })();
})();
