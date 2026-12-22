
/* ---------- sample data ---------- */
const TODAY = window.PP_TODAY;
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const E = {
    E1: { id: 'MC-1012', name: 'Kavya Raman', title: 'AR Analyst', mgr: 'M1', doj: '2025-08-18' },
    E2: { id: 'MC-1015', name: 'Arjun Mehta', title: 'AR Analyst', mgr: 'M1', doj: '2025-10-06' },
    E3: { id: 'MC-1019', name: 'Divya Nair', title: 'Coding Specialist', mgr: 'M1', doj: '2026-01-12' },
    E4: { id: 'MC-1023', name: 'Rohan Iyer', title: 'Data Entry Associate', mgr: 'M1', doj: '2026-03-02' },
    E5: { id: 'MC-1027', name: 'Sneha Pillai', title: 'Data Entry Associate', mgr: 'M1', doj: '2026-06-15' },
    M1: { id: 'MC-1003', name: 'Meera Krishnan', title: 'Team Lead', mgr: 'H1', doj: '2025-02-03' },
    H1: { id: 'MC-1001', name: 'HR Manager', title: 'Human Resources Manager', mgr: 'H1', doj: '2025-01-06' }
};
const TEAM = ['E1', 'E2', 'E3', 'E4', 'E5'];
const PERSONA = { emp: 'E1', mgr: 'M1', hr: 'H1' };
const HOLIDAYS = { // two calendars, as discussed on the call
    '2026-11-26': { n: 'Thanksgiving Day', cal: 'US' }, '2026-11-27': { n: 'Day after Thanksgiving', cal: 'US' },
    '2026-12-25': { n: 'Christmas Day', cal: 'US + India' }, '2026-11-08': { n: 'Deepavali', cal: 'India' }, '2027-01-01': { n: "New Year's Day", cal: 'US + India' }
};
const S = {
    role: 'emp', view: 'home', tab: {}, sel: [],
    shift: {}, // emp -> {start,end,wfh,off:[dow]}
    ts: {},    // emp -> iso -> {h,st,sw,in,out}
    reqs: [],  // approvals queue
    bal: {}, perf: {}, exits: [], claims: [], q: 'OND-26', calMonth: '2026-11', pick: []
};
let rid = 100;
TEAM.concat('M1', 'H1').forEach((k, i) => {
    S.shift[k] = { start: '18:30', end: '03:30', wfh: k === 'E3', off: [6, 0] };
    S.bal[k] = { AL: { name: 'Annual leave', avail: 13.5 - i, used: 4 + i }, CO: { name: 'Compensatory off', avail: i % 3, used: 1 }, RH: { name: 'Restricted holiday', avail: i % 2 ? 1 : 0, used: i % 2 ? 1 : 2 } };
    S.ts[k] = {};
    [PP.week0(-7), '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06'].forEach(d => S.ts[k][d] = { h: 9, st: 'approved', sw: S.shift[k].wfh ? 0 : 8.4 + ((i * 7) % 10) / 10, in: '18:2' + i, out: '03:3' + i });
    [PP.week0(), '2026-11-10'].forEach(d => S.ts[k][d] = { h: 9, st: 'submitted', sw: S.shift[k].wfh ? 0 : 8.6 + ((i * 3) % 8) / 10, in: '18:2' + (i + 1), out: '03:4' + i });
});
S.ts.E1['2026-11-06'] = { h: 0, st: 'lwp', sw: 0 };           // missed the 3-day window
S.ts.E1[PP.week0()].st = 'approved';
S.ts.E4['2026-11-10'] = { h: 9, st: 'submitted', sw: 5.2, in: '18:31', out: '23:44' };
S.reqs.push(
    { id: ++rid, kind: 'leave', emp: 'E2', title: 'Restricted holiday · Tue 24 Nov', detail: 'Guru Nanak Jayanti', st: 'Pending', data: { type: 'RH', dates: ['2026-11-24'] } },
    { id: ++rid, kind: 'leave', emp: 'E5', title: 'Annual leave · 19–20 Nov (2 days)', detail: 'Family function in Madurai', st: 'Pending', data: { type: 'AL', dates: ['2026-11-19', '2026-11-20'] } },
    { id: ++rid, kind: 'wfh', emp: 'E4', title: 'Work from home · Short term · 16–20 Nov', detail: 'Parenting · School closed for the week', st: 'Pending', data: { from: '2026-11-16', to: '2026-11-20' } },
    { id: ++rid, kind: 'holiday', emp: 'E3', title: 'Holiday worked · Deepavali, Sun 8 Nov', detail: 'India calendar · Worked full shift for month-end posting', st: 'Pending', data: {} },
    { id: ++rid, kind: 'profile', emp: 'E2', title: 'Current address', detail: 'Old: 14 Lake View Rd, Velachery → New: 7B Shanti Apts, Thoraipakkam', st: 'Pending', data: { key: 'personal2', vals: ['7B Shanti Apts, Thoraipakkam, Chennai 600097'] } },
    { id: ++rid, kind: 'profile', emp: 'E5', title: 'Salary bank account', detail: 'Old: ••••4410 → New: ••••9027 (cancelled cheque attached)', st: 'Pending', data: { key: 'account0', vals: ['', '••••••9027', '', ''] } },
    { id: ++rid, kind: 'leave', emp: 'E1', title: 'Compensatory off · Fri 23 Oct', detail: 'Comp-off for 17 Oct', st: 'Approved', data: { type: 'CO', dates: ['2026-10-23'] } }
);
const PROFILE = {
    personal: [
        { t: 'Personal data', f: [['Full name', '{name}'], ['Date of birth', '03-14-1997'], ['Marital status', 'Single'], ['Nationality', 'Indian'], ['Blood group', 'O+']] },
        { t: 'Communication', f: [['Work email', '{first}@medicount.com'], ['Personal email', '{first}.r@gmail.com'], ['Mobile', '+91 90000 01012']] },
        { t: 'Current address', f: [['Address', '22 Canal Bank Road, Perungudi, Chennai 600096']] },
        { t: 'Permanent address', f: [['Address', '5 Temple Street, Tiruchirappalli 620001']] },
        { t: 'Emergency contact', f: [['Name', 'R. Lakshmi (Mother)'], ['Phone', '+91 90000 04455']] },
        { t: 'Family details', f: [['Father', 'S. Raman'], ['Mother', 'R. Lakshmi']] },
        { t: 'Education', f: [['Degree', 'B.Com, University of Madras, 2018'], ['Certification', 'Medical Coding (CPC), 2021']] },
        { t: 'Previous employment', f: [['Aug 2021 – Jul 2025', 'Sample RCM Services Pvt Ltd · AR Caller → Senior AR Caller']] },
        { t: 'Passport and visa', f: [['Passport no.', '•••••4821'], ['Valid until', 'Jul 2034'], ['Visa', 'None on file']] }
    ],
    employment: [
        { t: 'Organization assignment', lock: 'Set by HR', f: [['Designation', '{title}'], ['Department', 'Revenue Cycle Operations'], ['Employee group', 'Full time'], ['Bonus group', 'Level 2'], ['Office', 'Perungudi, Chennai']] },
        { t: 'Reporting manager', note: 'This person approves your leave, attendance and every other request.', f: [['Manager', '{mgr}'], ['Effective from', '01 Oct 2026']] },
        { t: 'Date of joining and experience', lock: 'From onboarding', f: [['Date of joining', '{doj}'], ['Prior experience', '4 yrs 0 mos'], ['Source', 'Joining form, verified by HR']] },
        { t: 'Working location', f: [['Location', 'Workafella, TVH Agnitio Park, Perungudi'], ['Seat', '7F-129-04'], ['Mode', '{mode}']] },
        { t: 'Travel plan', f: [['Upcoming travel', 'None recorded']] }
    ],
    account: [
        { t: 'Salary bank account', f: [['Bank', 'Sample Bank Ltd'], ['Account no.', '••••••2961'], ['IFSC', 'SAMP0001234'], ['Payroll status', 'Updated']] },
        { t: 'Reimbursement bank account', f: [['Bank', 'Sample Bank Ltd'], ['Account no.', '••••••2961'], ['Payroll status', 'Updated']] },
        { t: 'PAN', f: [['PAN', 'ABCDE••••F'], ['Proof', 'PAN card uploaded']] },
        { t: 'Aadhaar', f: [['Aadhaar', '•••• •••• 7712']] },
        { t: 'UAN (Provident Fund)', f: [['UAN', 'Not applicable yet']], note: 'Shown for completeness. Becomes active only when the company starts PF deductions.' }
    ]
};
// Profile date and email validation (no inline event handlers).
function formatDateOfBirth(input) {
    const digits = input.value.replace(/\D/g, '').slice(0, 8);
    input.value = [digits.slice(0, 2), digits.slice(2, 4),
    digits.slice(4)].filter(Boolean).join('-');
}

function validateDateOfBirth(value) {
    if (!/^\d{2}-\d{2}-\d{4}$/.test(value)) return false;
    const [month, day, year] = value.split('-').map(Number);
    if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    const date = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date.getFullYear() === year && date.getMonth() === month - 1 &&
        date.getDate() === day && date <= today;
}

function normalizeProfileDOB(value) {
    const raw = String(value ?? '').trim();
    let result = raw;
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    const legacy = /^(\d{1,2})\s+([a-z]{3})\s+(\d{4})$/i.exec(raw);
    if (iso) result = `${iso[2]}-${iso[3]}-${iso[1]}`;
    else if (/^\d{8}$/.test(raw)) result = `${raw.slice(0, 2)}-${raw.slice(2, 4)}-${raw.slice(4)}`;
    else if (legacy) {
        const month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(legacy[2].toLowerCase()) + 1;
        if (month) result = `${String(month).padStart(2, '0')}-${legacy[1].padStart(2, '0')}-${legacy[3]}`;
    }
    return validateDateOfBirth(result) ? result : raw;
}

function validateEmail(email) {
    return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/.test(email.trim()) &&
        !email.trim().split('@')[0].startsWith('.') && !email.trim().split('@')[0].endsWith('.') && !email.trim().split('@')[0].includes('..');
}

function validateWorkEmail(email) {
    return validateEmail(email) && email.trim().toLowerCase().endsWith('@medicount.com');
}

function profileEditValue(g, f, j) {
    const p = E[me()] || {};
    const stored = (OVR[me() + g] || {})[j];
    let value = stored ?? (f[1].startsWith('{') ? '' : f[1]);
    if (stored == null && f[0] === 'Work email') value = p.email || f[1].replace('{first}', (p.name || '').trim().split(/\s+/)[0].toLowerCase());
    if (stored == null && f[0] === 'Personal email') value = p.personalEmail || f[1].replace('{first}', (p.name || '').trim().split(/\s+/)[0].toLowerCase());
    return f[0] === 'Date of birth' ? normalizeProfileDOB(value) : String(value ?? '');
}

function validateEditProfile(g) {
    const grp = grpOf(g);
    let firstInvalid = null;
    grp.f.forEach((f, j) => {
        const input = document.getElementById(`ed-${j}`);
        if (!input || !input.dataset.profileValidation) return;
        const value = input.value.trim();
        let error = '';
        if (f[0] === 'Date of birth') {
            input.value = normalizeProfileDOB(value);
            if (!validateDateOfBirth(input.value)) error = 'Enter a valid date of birth (MM-dd-yyyy), not a future date.';
        } else if (f[0] === 'Work email' && !validateWorkEmail(value)) {
            error = 'Enter a valid @medicount.com email address.';
        } else if (f[0] === 'Personal email' && !validateEmail(value)) {
            error = 'Enter a valid personal email address.';
        }
        input.setCustomValidity(error);
        input.setAttribute('aria-invalid', String(Boolean(error)));
        const message = document.getElementById(`ed-error-${j}`);
        if (message) { message.textContent = error; message.hidden = !error; }
        if (error && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) { firstInvalid.focus(); return false; }
    return true;
}

const EDITS = {}; // "group title" -> pending text
const OVR = { E2personal2: { 0: '14 Lake View Rd, Velachery, Chennai 600042' }, E5account0: { 1: '••••••4410' } }; // approved per-employee values: emp+group -> {fieldIndex:value}
const ASSETS = { E1: [{ k: 'Laptop', m: 'Sample ProBook 14 G10', sn: 'SN-5CD2297X', tag: 'MC-LT-0042', issued: '18 Aug 2025', war: '17 Aug 2028', st: 'In use' }, { k: 'Headset', m: 'Sample USB H390', sn: 'SN-HS-11873', tag: 'MC-HS-0061', issued: '18 Aug 2025', war: '17 Aug 2026', st: 'In use · warranty expired' }, { k: 'Monitor', m: 'Sample 24" FHD', sn: 'SN-MN-77120', tag: 'MC-MN-0033', issued: '02 Sep 2025', war: '01 Sep 2028', st: 'In use' }] };
TEAM.slice(1).concat('M1', 'H1').forEach((k, i) => ASSETS[k] = [{ k: 'Laptop', m: 'Sample ProBook 14 G10', sn: 'SN-5CD23' + (10 + i) + 'K', tag: 'MC-LT-00' + (43 + i), issued: fmt(E[k].doj), war: '3 yrs from issue', st: 'In use' }]);
const QS = ['AMJ-26', 'JAS-26', 'OND-26', 'Annual-27'];
const STAGES = ['Goal setting', 'Self-assessment', 'Appraiser feedback', 'Calibration', 'Review completed'];
const G = (t, d, self, ss, sc, rm) => ({ t, d, self: self || '', ss: ss || '', sc: sc || '', rm: rm || '' });
TEAM.forEach((k, i) => {
    S.perf[k] = {
        'AMJ-26': { stage: 5, goals: [G('Zero human error per SOP', '100% adherence to the data entry and coding SOP', 'No errors found in QA sampling', 9, 9, 'Consistent quality all quarter.'), G('AR follow-up productivity', 'Work 45 claims a day on average', 'Averaged 47 a day', 9, 9 - (i % 2), 'Met target.')] },
        'JAS-26': { stage: i === 0 ? 2 : (i < 3 ? 2 : 5), goals: [G('Zero human error per SOP', '100% adherence to the data entry and coding SOP', 'Maintained 100% adherence with zero errors in the review period', 9, i < 3 ? '' : 8, i < 3 ? '' : 'Good.'), G('Denial resolution time', 'Resolve denials within 5 working days', 'Average 4.2 days', 8, i < 3 ? '' : 8, i < 3 ? '' : 'On track.')] },
        'OND-26': { stage: i === 4 ? 0 : 1, goals: i === 4 ? [] : [G('Zero human error per SOP', '100% adherence to the data entry and coding SOP'), G('AR over 90 days', 'Reduce assigned AR over 90 days by 10%')] },
        'Annual-27': { stage: 0, goals: [] }
    };
});
S.exits.push({ emp: 'E4', resigned: '2026-11-05', lwdNotice: '2027-01-04', lwd: '', type: 'Voluntary', by: 'Employee', st: 'Pending acceptance', clear: { IT: false, Finance: false, HR: false, Admin: false }, assets: false, q: null });
S.claims.push({ id: 'CL-2507', cat: 'Broadband', amt: 1886, on: '21 Nov 2025', st: 'Disbursed' });

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function fmt(value) {
    const raw = String(value ?? '').trim();
    let year, month, day, match;
    if ((match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(raw))) [, year, month, day] = match;
    else if ((match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/.exec(raw))) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        month = String(months.findIndex(m => m.toLowerCase() === match[2].toLowerCase()) + 1).padStart(2, '0');
        [, day, , year] = match;
    } else return raw;
    return `${month}-${String(day).padStart(2, '0')}-${year}`;
}
function formatUsDateInput(value) {
    const digits = String(value ?? '').replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}
function parseUsDate(value) {
    const raw = String(value ?? '').trim();
    const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(raw) || /^(\d{2})(\d{2})(\d{4})$/.exec(raw);
    if (!match) return null;
    const month = Number(match[1]), day = Number(match[2]), year = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (year < 1 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
function fmtS(value) { return fmt(value) }
function addD(iso, n) { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
function easternShiftWindow(start, end, date) {
    const startMinutes = start.split(':').reduce((hours, minutes) => hours * 60 + Number(minutes));
    const endMinutes = end.split(':').reduce((hours, minutes) => hours * 60 + Number(minutes));
    const endDate = endMinutes <= startMinutes ? addD(date, 1) : date;
    const format = (shiftDate, time) => new Date(`${shiftDate}T${time}:00+05:30`).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
    return `${format(date, start)}–${format(endDate, end)} US Eastern`;
}
const countNoun = (count, singular, plural) => count === 1 ? singular : (plural || singular + 's');
const dow = iso => new Date(iso + 'T00:00:00').getDay();
const hm = h => { const m = Math.round(h * 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') };
const me = () => PERSONA[S.role];
const chip = st => { const c = { Pending: 'warn', Approved: 'good', 'Referred back': 'bad', Rejected: 'bad', Disbursed: 'good', Accepted: 'good', 'Pending acceptance': 'warn', 'Exit complete': 'info', Draft: '' }[st] || ''; return `<span class="chip ${c}">${esc(st)}</span>` };
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600) }
PP.toast = toast;
const myReqs = k => S.reqs.filter(r => r.emp === k);
const HRKINDS = ['profile', 'letter'];
const whyOf = r => r.why ? `<br><span class="small muted">Reason: ${esc(r.why)}</span>` : '';
function queue() { // what the current role must act on
    if (S.role === 'mgr') return S.reqs.filter(r => r.st === 'Pending' && !HRKINDS.includes(r.kind) && E[r.emp].mgr === me());
    if (S.role === 'hr') return S.reqs.filter(r => r.st === 'Pending' && HRKINDS.includes(r.kind));
    return [];
}
function tsQueue() { const out = []; if (S.role !== 'mgr' || PP.family?.() === 'TeamLead') return out; TEAM.forEach(k => { const d = Object.keys(S.ts[k]).filter(x => S.ts[k][x].st === 'submitted').sort(); if (d.length) out.push({ emp: k, days: d }) }); return out }
function leaveOn(k, iso) { return S.reqs.find(r => r.kind === 'leave' && r.emp === k && r.data.dates.includes(iso) && (r.st === 'Approved' || r.st === 'Pending')) }
function wfhOn(k, iso) { return S.shift[k].wfh || S.reqs.some(r => r.kind === 'wfh' && r.emp === k && r.st === 'Approved' && iso >= r.data.from && iso <= r.data.to) }
function dayType(k, iso) { if (HOLIDAYS[iso] && HOLIDAYS[iso].cal !== 'India') return 'hol'; if (S.shift[k].off.includes(dow(iso))) return 'off'; const l = leaveOn(k, iso); if (l && l.st === 'Approved') return 'leave'; return 'work' }

/* ---------- navigation ---------- */
const NAV = [
    ['home', 'Home'], ['approvals', 'My approvals', 'mgr hr'], ['sep', 'Me'], ['profile', 'My profile'], ['attendance', 'Attendance'], ['leave', 'Leave'], ['assets', 'Laptop pass'], ['claims', 'Claims'],
    ['sep', 'Team', 'mgr hr'], ['shifts', 'Shift roster', 'mgr hr'], ['exits', 'Exits', 'mgr hr'], ['sep', 'Review'], ['scope', 'Scope from the call']
];
function renderNav() {
    const n = queue().length + tsQueue().length;
    $('#nav').innerHTML = NAV.filter(x => !x[2] || x[2].includes(S.role)).map(([k, l]) => k === 'sep' ? `<div class="sep">${l}</div>` :
        `<a href="#${k}" ${S.view === k ? 'aria-current="page"' : ''}>${l}${k === 'approvals' && n ? `<span class="count">${n}</span>` : ''}</a>`).join('');
    document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === S.role));
    const p = E[me()]; $('#who').innerHTML = `<b>${esc(p.name)}</b>${esc(p.title)}`;
}
function go() { let v = location.hash.slice(1) || 'home'; const ok = NAV.find(x => x[0] === v && (!x[2] || x[2].includes(S.role))); S.view = ok ? v : 'home'; render() }
function render() {
    renderNav(); const main = $('#main');
    const entering = main.dataset.motionView !== S.view;
    if (entering) { main.classList.remove('pp-page-enter'); main.dataset.motionView = S.view; }
    main.innerHTML = (VIEWS[S.view] || VIEWS.home)() +
        `<footer>Medicount Inaivo · Medicount Management Private Limited · Confidential</footer>`;
    applyModulePhotography(main, S.view);
    if (entering) { void main.offsetWidth; main.classList.add('pp-page-enter'); }
    else { main.classList.remove('pp-page-enter'); }
}

// Decorative, local-only images. No user data or permissions are read here.
const MODULE_PHOTOS = Object.freeze({ profile: 'profile', people: 'onboarding', onboard: 'onboarding', bgv: 'onboarding', attendance: 'roster', breaksheet: 'breaks', reconciliation: 'roster', shifts: 'roster', wfh: 'leave', leave: 'leave', performance: 'performance', pay: 'roster', claims: 'assets', reports: 'dashboard', approvals: 'leave', policies: 'assets', requests: 'leave', assets: 'assets', exits: 'exit', monitoring: 'dashboard' });
function addModulePhoto(head, name) {
    if (!head || !name) return;
    const frame = document.createElement('span');
    frame.className = 'module-photo-frame';
    frame.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.className = 'module-photo'; img.alt = ''; img.width = 960; img.height = 540;
    img.decoding = 'async'; img.src = 'graphics/inaivo-' + name + '.svg';
    frame.append(img);
    const wrap = document.createElement('div'); wrap.className = 'photo-head';
    head.before(wrap); wrap.append(head, frame);
}
function applyModulePhotography(main, view) {
    if (view === 'home') {
        const image = main.querySelector('.hero-art');
        if (image) { image.src = 'graphics/inaivo-dashboard.svg'; image.width = 960; image.height = 540; }
    } else if (Object.hasOwn(MODULE_PHOTOS, view)) {
        addModulePhoto(main.querySelector(':scope > .head') || main.querySelector('section.panel > .head') || main.querySelector('.panel > .head'), MODULE_PHOTOS[view]);
    }
    addModulePhoto(main.querySelector('.monitor > .head'), 'dashboard');
    if (view === 'profile') { const panel = main.querySelector('.employee-photo-panel'); if (panel) { const art = document.createElement('img'); art.className = 'inaivo-profile-art'; art.src = 'graphics/inaivo-profile.svg'; art.alt = ''; art.width = 160; art.height = 90; panel.append(art); } }
    if (['leave', 'approvals'].includes(view)) { for (const item of main.querySelectorAll('.chip')) { if (/^(Referred back|Returned for correction)$/i.test(item.textContent.trim())) { const art = document.createElement('img'); art.className = 'inaivo-status-art'; art.src = 'graphics/inaivo-referred.svg'; art.alt = ''; art.width = 48; art.height = 27; item.prepend(art); } } }
}

/* ---------- views ---------- */
const VIEWS = {};
VIEWS.home = () => {
    const k = me(), p = E[k], q = queue().length + tsQueue().length, mine = myReqs(k).filter(r => r.st === 'Pending').length;
    const lwp = Object.values(S.ts[k]).some(d => d.st === 'lwp');
    const tiles = [['profile', 'My profile', 'Personal, job and bank details'], ['attendance', 'Attendance', 'Weekly timesheet and work from home'], ['leave', 'Leave', 'Balances and apply'], ['assets', 'Laptop pass', 'Company assets issued to you'], ['claims', 'Claims', 'Expense reimbursement']];
    if (S.role !== 'emp') tiles.unshift(['approvals', 'My approvals', 'Everything waiting on you'], ['shifts', 'Shift roster', 'Assign shifts and week offs']);
    return `<div class="hero"><div><span class="editorial-label">[ People workspace ]</span><h1>Welcome, ${esc(p.name.split(' ')[0])}</h1><p>${fmt(TODAY)} · Shift ${S.shift[k].start}–${S.shift[k].end} IST (${easternShiftWindow(S.shift[k].start, S.shift[k].end, TODAY)})</p></div><img class="hero-art" src="graphics/inaivo-dashboard.svg" alt="" width="960" height="540" aria-hidden="true"></div>
  ${lwp ? `<div class="rule warn"><b>Action needed:</b> Fri 6 Nov was marked Leave Without Pay because no time was entered within 3 days. <a href="#attendance">Request a reversal</a>.</div>` : ''}
  <div class="cols">
   <div class="panel"><h2>Action cards</h2>
      ${S.role !== 'emp' ? `<div class="row"><b>${q}</b> ${countNoun(q, 'approval')} waiting on you <a class="btn sm" href="#approvals">Open</a></div>` : ''}
      <div class="row"><b>${mine}</b> of your requests awaiting approval <a class="btn sm" href="#leave">View</a></div>
      <div class="row"><span class="muted">Laptop pass</span> <b>${ASSETS[k][0].sn}</b> <a class="btn sm" href="#assets">View details</a></div></div>
   <div class="panel"><h2>Your HR contact</h2><dl class="kv"><dt>Reporting manager</dt><dd>${esc(E[p.mgr].name)}</dd><dt>HR partner</dt><dd>HR Manager</dd><dt>HR email</dt><dd>hr_ind@medicount.com</dd><dt>Office</dt><dd>Perungudi, Chennai</dd></dl></div>
  </div>
  <div class="panel"><h2>Applications</h2><div class="tiles">${tiles.map(t => `<a class="tile" href="#${t[0]}"><b>${t[1]}</b><span>${t[2]}</span></a>`).join('')}</div></div>
  <div class="panel"><h2>Upcoming holidays</h2><div class="scroll"><table><tr><th>Date</th><th>Holiday</th><th>Calendar</th></tr>${Object.keys(HOLIDAYS).filter(d => d >= TODAY).sort().map(d => `<tr><td>${fmt(d)}</td><td>${HOLIDAYS[d].n}</td><td><span class="chip info">${HOLIDAYS[d].cal}</span></td></tr>`).join('')}</table></div></div>`;
};

VIEWS.profile = () => {
    const k = S.role === 'hr' && S.viewEmp ? S.viewEmp : me(), p = E[k], own = k === me(); let tab = S.tab.profile || 'personal'; if (!own && tab === 'documents') tab = 'personal';
    //const sub = s => s.replace('{name}', p.name).replace('{first}', p.name.split(' ')[0].toLowerCase()).replace('{title}', p.title).replace('{mgr}', (E[p.mgr] || p).name + ' (' + (E[p.mgr] || p).id + ')').replace('{doj}', fmt(p.doj)).replace('{mode}', S.shift[k].wfh ? 'Work from home' : 'Office');
    if (!p) {
        return '<div class="panel"><h1>Employee profile unavailable</h1></div>';
    }

    const name = typeof p.name === 'string' ? p.name.trim() : '';
    const manager = E[p.mgr];
    const joined = typeof p.doj === 'string'
        && /^\d{4}-\d{2}-\d{2}$/.test(p.doj)
        && !Number.isNaN(Date.parse(p.doj + 'T00:00:00'))
        ? fmt(p.doj)
        : '';
    const worksFromHome = S.shift[k]?.wfh;

    const values = {
        name,
        first: name.split(/\s+/)[0].toLowerCase(),
        title: p.title ?? '',
        mgr: manager?.name
            ? manager.name + (manager.id ? ' (' + manager.id + ')' : '')
            : '',
        doj: joined,
        mode: worksFromHome === true ? 'Work from home'
            : worksFromHome === false ? 'Office' : ''
    };

    const sub = value => typeof value === 'string'
        ? value.replace(/\{(name|first|title|mgr|doj|mode)\}/g, (_, key) => values[key])
        : value ?? '';

    const tabs = [['personal', 'Personal'], ['employment', 'Employment'], ['account', 'Bank and tax'], ['documents', 'Documents and letters'], ['changes', own ? 'My change requests' : 'Change requests']].filter(t => (own || t[0] !== 'documents') && !(own && PP.isSA?.() && t[0] === 'changes'));
    let body = '';
    if (PROFILE[tab]) body = `<div class="cols">${PROFILE[tab].map((g, i) => {
        const key = tab + i, pend = EDITS[k + key];
        return `<div class="panel"><div class="row" style="justify-content:space-between"><h3>${g.t}</h3>${g.lock ? `<span class="chip">${g.lock}</span>` : pend ? chip('Pending') : own ? `<button class="btn sm" data-act="edit" data-g="${key}">Edit</button>` : ''}</div>
    <dl class="kv">${g.f.map((f, j) => `<dt>${f[0]}</dt><dd>${esc(f[0] === 'Date of birth' ? normalizeProfileDOB((OVR[k + key] || {})[j] ?? sub(f[1])) : (OVR[k + key] || {})[j] ?? (f[0] === 'Work email' ? p.email || sub(f[1]) : f[0] === 'Personal email' ? p.personalEmail || sub(f[1]) : sub(f[1])))}</dd>`).join('')}</dl>
    ${pend ? `<p class="small muted">Requested change: ${esc(pend)}. Shows here once ${PP.isSA?.() ? 'it is saved directly' : (S.role === 'mgr' || S.role === 'hr' ? 'the Super Admin approves' : 'your reporting manager approves')}.</p>` : ''}${g.note ? `<p class="small muted">${g.note}</p>` : ''}</div>`
    }).join('')}</div>`;
    if (tab === 'documents') body = `<div class="cols">
    <div class="panel"><h3>Personal information form</h3><p class="muted small">One document with everything on file: personal data, addresses, family, education, previous employment and a signed declaration.</p><div><button class="btn" data-act="pif">Preview form</button></div></div>
    <div class="panel"><h3>Form 16 and tax documents</h3><p class="muted small">HR uploads Form 16 and similar documents here each year so you can find them later.</p><p class="chip">Nothing uploaded yet</p></div>
    <div class="panel"><h3>Employment / address proof letter</h3><p class="muted small">A letter on company letterhead for a bank, passport office or similar.</p>
      <div class="form"><label class="f">Purpose<select id="lt-purpose"><option>Applying for home loan</option><option>Applying for credit card</option><option>Applying for driving licence</option><option>Applying for passport</option><option>Applying for PAN card</option><option>Applying for broadband connection</option><option>Applying for gas connection</option><option>Children's school admission</option><option>Marriage registration</option></select></label>
      <label class="f">Address to show<select id="lt-addr"><option value="c">Current address</option><option value="w">Current working location</option></select></label></div>
      <div><button class="btn pri" data-act="letter">Preview and request</button></div></div>
    <div class="panel"><h3>Roles and responsibilities letter</h3><p class="muted small">Request a signed description of your role.</p><div><button class="btn" data-act="rr">Request letter</button></div></div></div>`;
    if (tab === 'changes') { const r = myReqs(k).filter(x => HRKINDS.includes(x.kind)); body = `<div class="panel">${r.length ? `<div class="scroll"><table><tr><th>Request</th><th>Detail</th><th>Status</th></tr>${r.map(x => `<tr><td>${esc(x.title)}</td><td>${esc(x.detail)}</td><td>${stPill(x)}${whyOf(x)}</td></tr>`).join('')}</table></div>` : '<p class="muted">No change requests yet. Edit any section and your reporting approver will review it.</p>'}</div>` }
    return `<div class="head"><div><h1>${own ? 'My profile' : 'Employee profile'}</h1><p>${esc(p.name)} · ${PP.profileIdentity(p)}</p></div>${S.role === 'hr' ? `<label class="f">View employee<select id="pf-emp">${Object.keys(E).map(e => `<option value="${e}" ${e === k ? 'selected' : ''}>${esc(E[e].name)} · ${E[e].id}</option>`).join('')}</select></label>` : ''}</div>
   <div class="rule">${PP.isSA?.() ? 'Changes made by Super Admin are applied immediately and do not require approval.' : (S.role === 'mgr' || S.role === 'hr' ? 'Changes you make here go to Super Admin for approval before they replace what is on file.' : 'Changes you make here go to your reporting manager for approval before they replace what is on file.')}</div>
  <div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" aria-selected="${t[0] === tab}" data-act="tab" data-v="profile" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>${body}`;
};

function week(start) { return [0, 1, 2, 3, 4, 5, 6].map(i => addD(start, i)) }
VIEWS.attendance = () => {
    const k = me(), wk = S.tab.week || PP.week0(), days = week(wk), t = S.ts[k];
    const cell = d => {
        const ty = dayType(k, d), x = t[d];
        if (ty === 'off') return '<span class="cell c-off">Weekly off</span>'; if (ty === 'hol') return `<span class="cell c-hol">${HOLIDAYS[d].n}</span>`; if (ty === 'leave') return '<span class="cell c-leave">Leave</span>';
        if (x && x.st === 'lwp') return `<span class="cell c-lwp">LWP</span><br><button class="btn sm" data-act="lwp" data-d="${d}" style="margin-top:4px">Request reversal</button>`;
        if (x && x.st === 'lwp-req') return '<span class="cell c-submitted">Reversal requested</span>';
        if (x && (x.st === 'approved' || x.st === 'submitted')) return `<span class="cell c-${x.st}">${hm(x.h)}</span>`;
        if (d > TODAY) return '<span class="muted">—</span>';
        return `<input id="ts-${d}" type="number" min="0" max="16" step="0.5" value="${x ? x.h : ''}" placeholder="9" aria-label="Hours ${fmtS(d)}">${x && x.st === 'referred' ? `<br><span class="cell c-referred">Referred back</span>${x.why ? '<br><span class="small muted">' + esc(x.why) + '</span>' : ''}` : ''}`
    };
    const tot = days.reduce((a, d) => a + ((t[d] && t[d].st !== 'lwp' && t[d].h) || 0), 0);
    const wr = myReqs(k).filter(r => r.kind === 'wfh' || r.kind === 'lwp' || r.kind === 'holiday');
    return `<div class="head"><div><h1>Attendance</h1><p>Weekly timesheet · standard day 9:00 hours</p></div>
   <div class="row"><button class="btn sm" data-act="wk" data-w="${PP.week0(-7)}">Last week</button><button class="btn sm" data-act="wk" data-w="${PP.week0()}">This week</button></div></div>
  <div class="rule"><b>${S.cfg.grace}-day rule:</b> enter each day's time within ${S.cfg.grace} days. A day left empty after that is marked Leave Without Pay automatically, you and your manager are emailed, and you must request a reversal before you can enter time.</div>
  <div class="panel"><div class="scroll"><table class="ts"><tr><th>${fmt(days[0])} – ${fmt(days[6])}</th>${days.map(d => `<th>${fmtS(d)}</th>`).join('')}<th>Total</th></tr>
   <tr><td>Hours worked</td>${days.map(d => `<td>${cell(d)}</td>`).join('')}<td><b>${hm(tot)}</b></td></tr>
   <tr><td>Office access hours<br><span class="small muted">From door swipe, if in office</span></td>${days.map(d => `<td class="muted">${t[d] && dayType(k, d) === 'work' ? (wfhOn(k, d) ? 'WFH' : hm(t[d].sw || 0)) : '—'}</td>`).join('')}<td></td></tr>
   </table></div>
   <div class="row"><button class="btn" data-act="ts-save">Save</button><button class="btn" data-act="ts-copy">Use recorded punches</button><button class="btn pri" data-act="ts-submit">Submit for approval</button></div>
   <div class="legend"><span><span class="cell c-submitted">Submitted</span> waiting for manager</span><span><span class="cell c-approved">Approved</span></span><span><span class="cell c-referred">Referred back</span></span><span><span class="cell c-hol">Holiday</span></span><span><span class="cell c-off">Weekly off</span></span></div></div>
  <div class="cols">
   <div class="panel"><h2>Work from home request</h2><p class="small muted">If you work a day with no office access hours, you need an approved request for that day. Without it the timesheet will not accept the entry.</p>
    <div class="form"><label class="f">Request type<select id="wfh-type"><option>Short term (1–30 days)</option><option>Long term (90 days)</option><option>Exception to hybrid policy</option></select></label>
    <label class="f">Reason<select id="wfh-reason"><option>Medical reasons</option><option>Parenting</option><option>Self / dependent emergency</option><option>Overlong commute</option><option>Business reason for alternate workplace</option><option>Other</option></select></label>
    <label class="f">Start date<input id="wfh-from" type="date" value="${PP.rel('2026-11-12')}"></label><label class="f">End date<input id="wfh-to" type="date" value="${PP.rel('2026-11-13')}"></label>
    <label class="f wide">Remarks<input id="wfh-rem" placeholder="Short explanation for your manager"></label></div>
    <div><button class="btn pri" data-act="wfh">Submit request</button></div></div>
   <div class="panel"><h2>Other attendance requests</h2>
    <div class="row"><button class="btn" data-act="holreq">Holiday worked entry</button><span class="small muted">Claim pay for working a company holiday</span></div>
    <h3>Your requests</h3>${wr.length ? `<div class="scroll"><table>${wr.map(r => `<tr><td>${esc(r.title)}</td><td>${stPill(r)}${whyOf(r)}</td></tr>`).join('')}</table></div>` : '<p class="muted small">None yet.</p>'}</div>
  </div>`;
};

VIEWS.leave = () => {
    const k = me(), b = S.bal[k], [y, m] = S.calMonth.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate();
    let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span class="h">${d}</span>`).join('') + '<span></span>'.repeat((first.getDay() + 6) % 7);
    for (let d = 1; d <= n; d++) {
        const iso = S.calMonth + '-' + String(d).padStart(2, '0'), l = leaveOn(k, iso), ty = dayType(k, iso);
        const c = S.pick.includes(iso) ? 'sel' : l ? (l.st === 'Approved' ? 'lv' : 'pend') : ty === 'off' ? 'off' : HOLIDAYS[iso] ? 'hol' : '';
        cells += `<button class="${c}${iso === TODAY ? ' today' : ''}" data-act="pick" data-d="${iso}" title="${HOLIDAYS[iso] ? esc(HOLIDAYS[iso].n + ' (' + HOLIDAYS[iso].cal + ')') : ''}">${d}</button>`
    }
    const hist = myReqs(k).filter(r => r.kind === 'leave');
    return `<div class="head"><div><h1>Leave</h1><p>Approver: ${esc((E[E[k].mgr]?.name || 'Assigned manager'))}</p></div></div>
  <div class="bal">${Object.values(b).map(x => `<div><span class="muted small">${x.name}</span><b>${x.avail.toFixed(1)}</b><span class="small muted">available · ${x.used.toFixed(1)} used</span></div>`).join('')}</div>
  <div class="cols">
   <div class="panel"><div class="row" style="justify-content:space-between"><h2>${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}</h2>
     <div class="row"><button class="btn sm" data-act="mon" data-n="-1" aria-label="Previous month">‹</button><button class="btn sm" data-act="mon" data-n="1" aria-label="Next month">›</button></div></div>
     <div class="cal">${cells}</div>
     <div class="legend"><span><span class="cell c-leave">Approved leave</span></span><span><span class="cell c-submitted">Pending</span></span><span><span class="cell c-hol">Holiday</span></span><span><span class="cell c-off">Weekly off</span></span></div></div>
   <div class="panel"><h2>Apply</h2>
    <p>${S.pick.length ? `<b>${S.pick.length} day${S.pick.length > 1 ? 's' : ''}:</b> ${S.pick.slice().sort().map(fmtS).join(', ')}` : '<span class="muted">Pick one or more dates on the calendar.</span>'}</p>
    <div class="form"><label class="f">Leave type<select id="lv-type">${Object.entries(b).map(([c, x]) => `<option value="${c}">${x.name} (${x.avail.toFixed(1)} left)</option>`).join('')}</select></label>
    <label class="f">Duration<select id="lv-half"><option value="1">Full day</option><option value="0.5">Half day</option></select></label>
    <label class="f">Copy to (optional)<input id="lv-cc" placeholder="Name of a senior to keep informed"></label>
    <label class="f">Contact number while away<input id="lv-tel" value="+91 90000 01012"></label>
    <label class="f wide">Reason<textarea id="lv-reason" placeholder="Reason for leave"></textarea></label></div>
    <div><button class="btn pri" data-act="lv-apply">Submit</button></div></div>
  </div>
  <div class="panel"><h2>My leave requests</h2><div class="scroll"><table><tr><th>Request</th><th>Reason</th><th>Status</th></tr>${hist.map(r => `<tr><td>${esc(r.title)}</td><td>${esc(r.detail)}</td><td>${stPill(r)}${whyOf(r)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">No requests yet.</td></tr>'}</table></div>
  <p class="small muted">A restricted holiday counts as a paid day only after your manager approves it.</p></div>`;
};

const KIND = { leave: 'Leave', wfh: 'Work from home', lwp: 'LWP reversal', holiday: 'Holiday worked', profile: 'Profile change', letter: 'Letter request' };
VIEWS.approvals = () => {
    const q = queue(), tq = tsQueue(), tab = S.tab.appr || (S.role === 'mgr' ? 'ts' : 'req');
    const tabs = S.role === 'mgr' ? [['ts', `Timesheets (${tq.length})`], ['req', `Requests (${q.length})`]] : [['req', `Requests (${q.length})`]];
    let body;
    if (tab === 'ts' && S.role === 'mgr') body = tq.length ? `<div class="scroll"><table><tr><th><input type="checkbox" id="ap-all" data-act="all" aria-label="Select all"></th><th>Employee</th><th>Days</th><th class="n">Hours entered</th><th class="n">Office access hrs</th><th>Day detail</th></tr>
    ${tq.map(r => {
        const t = S.ts[r.emp], h = r.days.reduce((a, d) => a + t[d].h, 0), sw = r.days.reduce((a, d) => a + (t[d].sw || 0), 0), flag = !S.shift[r.emp].wfh && sw < h * 0.75;
        return `<tr><td><input type="checkbox" class="apc" value="t:${r.emp}" id="apc-${r.emp}" aria-label="Select ${esc(E[r.emp].name)}"></td><td><b>${esc(E[r.emp].name)}</b><br><span class="small muted">${E[r.emp].id}</span></td><td>${r.days.map(fmtS).join(', ')}</td><td class="n">${hm(h)}</td><td class="n">${S.shift[r.emp].wfh ? 'WFH' : hm(sw)} ${flag ? '<br><span class="chip bad">Short</span>' : ''}</td>
     <td class="small">${r.days.map(d => `${fmtS(d)}: ${S.shift[r.emp].wfh ? 'worked from home' : 'in ' + t[d].in + ', out ' + t[d].out + ' (' + hm(t[d].sw) + ')'}`).join('<br>')}</td></tr>`
    }).join('')}</table></div>` : '<p class="muted">No timesheets waiting. Nice and clear.</p>';
    else body = q.length ? `<div class="scroll"><table><tr><th><input type="checkbox" id="ap-all" data-act="all" aria-label="Select all"></th><th>Type</th><th>Employee</th><th>Request</th><th>Detail</th></tr>
    ${q.map(r => `<tr><td><input type="checkbox" class="apc" value="r:${r.id}" id="apc-${r.id}" aria-label="Select request"></td><td><span class="chip info">${KIND[r.kind]}</span></td><td><b>${esc(E[r.emp].name)}</b></td><td>${esc(r.title)}</td><td>${esc(r.detail)}</td></tr>`).join('')}</table></div>` : '<p class="muted">Nothing waiting on you.</p>';
    const done = S.reqs.filter(r => r.st !== 'Pending' && (S.role === 'hr' ? HRKINDS.includes(r.kind) : !HRKINDS.includes(r.kind))).slice(-6).reverse();
    return `<div class="head"><div><h1>My approvals</h1><p>${S.role === 'mgr' ? 'Leave, attendance and holiday requests from your team of ' + TEAM.length : 'Profile changes and letter requests from all employees'}</p></div></div>
  <div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" aria-selected="${t[0] === tab}" data-act="tab" data-v="appr" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>
  <div class="panel">${body}<div class="row"><button class="btn pri" data-act="approve">Approve selected</button><button class="btn" data-act="refer">Refer back</button></div></div>
  <div class="panel"><h2>Recently decided</h2><div class="scroll"><table>${done.map(r => `<tr><td>${KIND[r.kind]}</td><td>${esc(E[r.emp].name)}</td><td>${esc(r.title)}</td><td>${stPill(r)}${whyOf(r)}</td></tr>`).join('') || '<tr><td class="muted">Nothing yet.</td></tr>'}</table></div></div>`;
};

VIEWS.shifts = () => {
    const wk = PP.week0(), days = week(wk);
    const night = k => days.filter(d => dayType(k, d) === 'work').length;
    return `<div class="head"><div><h1>Shift roster</h1><p>Week of ${fmt(PP.week0())} · times in IST</p></div><div class="row"><button class="btn" data-act="copy-month">Copy to next month</button></div></div>
  <div class="rule">Shifts set here drive each person's timesheet, week offs and any shift allowance. Select a name to change the shift.</div>
  <div class="panel"><div class="scroll"><table class="ts"><tr><th>Employee</th>${days.map(d => `<th>${fmtS(d)}</th>`).join('')}</tr>
   ${TEAM.map(k => `<tr><td><button class="btn sm" data-act="assign" data-e="${k}">${esc(E[k].name)}</button><br><span class="small muted">${E[k].id}</span></td>${days.map(d => {
        const ty = dayType(k, d), l = leaveOn(k, d);
        return `<td>${ty === 'off' ? '<span class="cell c-off">WO</span>' : ty === 'hol' ? '<span class="cell c-hol">CH</span>' : ty === 'leave' ? '<span class="cell c-leave">Leave</span>' : `${S.shift[k].start}–${S.shift[k].end}<br><span class="small muted">${wfhOn(k, d) ? 'WFH' : 'Office'}${l ? ' · leave pending' : ''}</span>`}</td>`
    }).join('')}</tr>`).join('')}</table></div>
   <div class="legend"><span><span class="cell c-off">WO</span> weekly off</span><span><span class="cell c-hol">CH</span> company holiday</span></div></div>
  <div class="panel"><h2>Shift allowance summary</h2><p class="small muted">Counted from the roster. Rates and eligibility come from policy and are not set in this prototype.</p>
   <div class="scroll"><table><tr><th>Employee</th><th>Shift</th><th class="n">Night-shift days this week</th><th class="n">Holidays worked (pending)</th></tr>
   ${TEAM.map(k => `<tr><td>${esc(E[k].name)}</td><td>${S.shift[k].start}–${S.shift[k].end}</td><td class="n">${night(k)}</td><td class="n">${S.reqs.filter(r => r.kind === 'holiday' && r.emp === k && r.st === 'Pending').length}</td></tr>`).join('')}</table></div></div>`;
};

function stageBar(st) { return `<div class="stages">${STAGES.map((s, i) => `<div class="stage ${i < st ? 'done' : i === st ? 'now' : ''}">${s}</div>`).join('')}</div>` }
const avg = g => { const v = g.map(x => +x.sc).filter(Boolean); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length) : 0 };
const payout = s => s >= 9.5 ? 100 : s >= 8 ? 75 : s >= 6 ? 50 : 0;
function perfCard(k, q, mode) { // mode: self | mgr
    const p = S.perf[k][q], st = p.stage; let h = stageBar(st);
    if (!p.goals.length && !(mode === 'mgr' && st === 0)) return h + '<p class="muted">Goals have not been set for this period yet. Your manager sets them at the start of each quarter.</p>';
    h += `<div class="scroll"><table><tr><th>Goal</th><th>Employee remarks</th><th class="n">Self</th><th class="n">Manager</th><th>Manager remarks</th></tr>${p.goals.map((g, i) => {
        const selfEd = mode === 'self' && st === 1, mgrEd = mode === 'mgr' && st === 2;
        return `<tr><td><b>${esc(g.t)}</b><br><span class="small muted">${esc(g.d)}</span></td>
     <td>${selfEd ? `<textarea id="pf-self-${i}" aria-label="Your remarks for goal ${i + 1}" placeholder="What you achieved">${esc(g.self)}</textarea>` : esc(g.self) || '<span class="muted">—</span>'}</td>
     <td class="n">${selfEd ? `<input id="pf-ss-${i}" aria-label="Self score out of 10 for goal ${i + 1}" type="number" min="1" max="10" value="${g.ss}" style="width:60px">` : g.ss || '—'}</td>
     <td class="n">${mgrEd ? `<input id="pf-sc-${i}" aria-label="Manager score out of 10 for goal ${i + 1}" type="number" min="1" max="10" value="${g.sc}" style="width:60px">` : (st > 2 || mode === 'mgr') && g.sc ? g.sc : '—'}</td>
     <td>${mgrEd ? `<textarea id="pf-rm-${i}" aria-label="Manager feedback for goal ${i + 1}" placeholder="Feedback">${esc(g.rm)}</textarea>` : (st > 2 && g.rm ? esc(g.rm) : '<span class="muted">—</span>')}</td></tr>`
    }).join('')}</table></div>`;
    if (mode === 'mgr' && st === 0) h += `<div class="form"><label class="f">Goal<input id="pf-gt" placeholder="e.g. Zero human error per SOP"></label><label class="f wide">How it is measured<input id="pf-gd" placeholder="e.g. 100% adherence in QA sampling"></label></div>
     <div class="row"><button class="btn" data-act="pf-add" data-e="${k}">Add goal</button><button class="btn pri" data-act="pf-next" data-e="${k}" ${p.goals.length ? '' : 'disabled'}>Publish goals to employee</button></div>`;
    if (mode === 'self' && st === 1) h += `<div><button class="btn pri" data-act="pf-next" data-e="${k}">Submit self-assessment</button></div>`;
    if (mode === 'mgr' && st === 2) h += `<div class="row"><button class="btn pri" data-act="pf-next" data-e="${k}">Submit feedback</button><button class="btn" data-act="pf-back" data-e="${k}">Refer back to employee</button></div>`;
    if (mode === 'mgr' && st === 3) h += `<div><button class="btn pri" data-act="pf-next" data-e="${k}">Complete calibration</button></div>`;
    if (mode === 'self' && st === 2) h += `<p class="small muted">Waiting for ${esc((E[E[k].mgr]?.name || 'Assigned manager'))} to review and score.</p>`;
    if (st >= 5) { const s = avg(p.goals); h += `<div class="bal"><div><span class="muted small">Final score</span><b>${s.toFixed(1)} / 10</b></div><div><span class="muted small">Bonus payout</span><b>${payout(s)}%</b><span class="small muted">sample slab</span></div></div>` }
    return h;
}
VIEWS.performance = () => {
    const k = me(), q = S.q, lead = S.role !== 'emp', tab = lead ? (S.tab.perf || 'team') : 'self', open = S.tab.perfEmp;
    const qt = `<div class="row"><label class="f">Review year<select id="pf-year"><option>2026–27</option><option>2025–26</option></select></label><div class="seg">${QS.map(x => `<button data-act="q" data-q="${x}" aria-pressed="${x === q}">${x}</button>`).join('')}</div></div>`;
    let body;
    if (tab === 'self') body = lead ? '<div class="panel"><p class="muted">Your own review sits with your manager in the same way. This prototype shows it from the employee view; switch to Employee at the top.</p></div>' : `<div class="panel"><h2>${q}</h2>${perfCard(k, q, 'self')}</div>`;
    else body = `<div class="panel"><h2>My team · ${q}</h2><div class="scroll"><table><tr><th>Employee</th><th>Role</th><th>Stage</th><th class="n">Score</th><th></th></tr>
    ${TEAM.map(e => {
        const p = S.perf[e][q], s = avg(p.goals); return `<tr><td><b>${esc(E[e].name)}</b><br><span class="small muted">${E[e].id}</span></td><td>${E[e].title}</td><td>${p.stage >= 5 ? chip('Approved').replace('Approved', 'Review completed') : `<span class="chip ${[0, 2, 3].includes(p.stage) ? 'warn' : ''}">${STAGES[p.stage]}</span>`}</td><td class="n">${p.stage >= 5 ? s.toFixed(1) : '—'}</td>
      <td><button class="btn sm" data-act="pf-open" data-e="${e}">${p.stage === 0 ? 'Set goals' : p.stage === 2 ? 'Give feedback' : p.stage === 3 ? 'Calibrate' : 'View'}</button></td></tr>`
    }).join('')}</table></div></div>
    ${open ? `<div class="panel"><h2>${esc(E[open].name)} · ${q}</h2>${perfCard(open, q, 'mgr')}</div>` : ''}`;
    return `<div class="head"><div><h1>Performance</h1><p>Goals are set and reviewed every quarter, then rolled into an annual review</p></div>${qt}</div>
  ${lead ? `<div class="tabs" role="tablist"><button role="tab" aria-selected="${tab === 'team'}" data-act="tab" data-v="perf" data-t="team">My team</button><button role="tab" aria-selected="${tab === 'self'}" data-act="tab" data-v="perf" data-t="self">Self</button></div>` : ''}${body}
  <div class="rule">Five stages each quarter: the manager sets goals, the employee self-assesses, the manager scores each goal out of 10 with remarks, scores are calibrated, and the result is shown to the employee. The final score maps to a bonus slab.</div>`;
};

VIEWS.assets = () => {
    const all = S.role === 'hr', keys = all ? Object.keys(ASSETS) : [me()];
    return `<div class="head"><div><h1>${all ? 'Asset register' : 'Laptop pass'}</h1><p>${all ? 'Every company asset issued, by employee' : 'Company assets issued to you'}</p></div></div>
  <div class="panel"><div class="scroll"><table><tr>${all ? '<th>Employee</th>' : ''}<th>Asset</th><th>Model</th><th>Serial no.</th><th>Asset tag</th><th>Issued</th><th>Warranty until</th><th>Status</th></tr>
  ${keys.map(k => ASSETS[k].map(a => `<tr>${all ? `<td>${esc(E[k].name)}</td>` : ''}<td><b>${a.k}</b></td><td>${a.m}</td><td>${a.sn}</td><td>${a.tag}</td><td>${fmt(a.issued)}</td><td>${fmt(a.war)}</td><td><span class="chip ${a.st.includes('expired') ? 'warn' : 'good'}">${a.st}</span></td></tr>`).join('')).join('')}</table></div></div>
  <div class="rule">One record per item, so there is no separate asset tracker to maintain. The same list feeds the asset confirmation step when someone leaves.</div>`;
};

VIEWS.claims = () => `<div class="head"><div><h1>Claims and reimbursements</h1><p>Submit a bill; your reporting manager approves it</p></div></div>
  <div class="cols"><div class="panel"><h2>Raise a claim</h2>
   <div class="form"><label class="f">Category<select id="cl-cat"><option>Cell phone</option><option>Broadband</option><option>Travel</option><option>Higher education</option><option>Other</option></select></label>
   <label class="f">Amount (₹, incl. GST)<input id="cl-amt" type="number" min="1" placeholder="0"></label>
   <label class="f">Bill from<input id="cl-from" type="date" value="${PP.rel('2026-11-01')}"></label><label class="f">Bill to<input id="cl-to" type="date" value="${PP.rel('2026-11-30')}"></label>
   <label class="f wide">Bill or invoice (required)<input id="cl-file" type="file"></label>
   <label class="f wide">Business justification<textarea id="cl-why"></textarea></label></div>
   <label class="row small"><input type="checkbox" id="cl-ok"> I confirm the bill is in my name and has not been claimed before.</label>
   <div><button class="btn pri" data-act="claim">Submit claim</button></div></div>
  <div class="panel"><h2>My claims</h2><div class="scroll"><table><tr><th>Claim</th><th>Category</th><th class="n">Amount</th><th>Submitted</th><th>Status</th></tr>${S.claims.filter(c => c.emp === me()).map(c => `<tr><td>${c.id}</td><td>${c.cat}</td><td class="n">₹${c.amt.toLocaleString('en-IN')}</td><td>${fmt(c.on)}</td><td>${chip(c.st)}</td></tr>`).join('')}</table></div>
  <p class="small muted">A claim cannot be submitted without the bill attached. Approval goes to the reporting manager.</p></div></div>`;

const EXQ = [['I am aware the employee believed that their work was', ['Meaningful', 'Valued', 'Aligned to organization goals']], ['I am aware the employee could', ['Voice concerns', 'Get mentored or coached', 'Work on self-development']], ['I believe the employee could build good relationships with', ['People with similar interests', 'Team members and other work groups', 'Seniors in the organization']], ['The employee\'s requests on the following were reasonably accommodated', ['Work from home needs', 'Office timings', 'Projects to work on']], ['The employee had regular discussions with their manager about', ['Their goals', 'Their growth opportunities', 'Feedback on their progress']], ['Due importance was given to', ['Their aspirations', 'Recognizing their work', 'Keeping their compensation competitive']], ['While at work the employee felt enthusiastic about', ['Discussing work with the team', 'Sharing views on team projects', 'Volunteering for additional projects']]];
VIEWS.exits = () => {
    const tab = S.tab.exit || 'accept', x = S.exits[0], e = E[x.emp];
    const tabs = [['accept', 'Accept resignation'], ['clear', 'Clearance'], ['asset', 'Asset confirmation'], ['quest', 'Manager exit questionnaire']];
    let body;
    if (tab === 'accept') body = `<div class="scroll"><table><tr><th>Employee</th><th>Resignation date</th><th>Last day per notice period</th><th>Approved last day</th><th>Type</th><th>Initiated by</th><th>Status</th><th></th></tr>
    <tr><td><b>${esc(e.name)}</b><br><span class="small muted">${e.id}</span></td><td>${fmt(x.resigned)}</td><td>${fmt(x.lwdNotice)}</td><td>${x.lwd ? fmt(x.lwd) : `<input id="ex-lwd" type="date" value="${x.lwdNotice}">`}</td><td>${x.type}</td><td>${x.by}</td><td>${chip(x.st)}</td><td>${x.lwd ? '' : '<button class="btn pri sm" data-act="ex-accept">Accept</button>'}</td></tr></table></div>
    <p class="small muted">Notice period shown is a 60-day sample. The real figure comes from the appointment letter.</p>`;
    if (tab === 'clear') body = `<p>Each department signs off before the final settlement.</p>${Object.keys(x.clear).map(d => `<label class="row"><input type="checkbox" id="ex-c-${d}" data-act="ex-clear" data-d="${d}" ${x.clear[d] ? 'checked' : ''}> ${d} clearance ${x.clear[d] ? chip('Approved').replace('Approved', 'Cleared') : chip('Pending')}</label>`).join('')}`;
    if (tab === 'asset') body = `<div class="scroll"><table><tr><th>Asset</th><th>Serial no.</th><th>Asset tag</th><th>Returned</th></tr>${ASSETS[x.emp].map(a => `<tr><td>${a.k} · ${a.m}</td><td>${a.sn}</td><td>${a.tag}</td><td>${x.assets ? chip('Approved').replace('Approved', 'Returned') : chip('Pending')}</td></tr>`).join('')}</table></div>${x.assets ? '' : '<div><button class="btn pri" data-act="ex-asset">Confirm all assets returned</button></div>'}`;
    if (tab === 'quest') body = x.q ? `<p>${chip('Approved').replace('Approved', 'Submitted')} Rehire eligibility recorded as <b>${x.q}</b>.</p>` :
        `<p class="muted">Filled by the reporting manager once the employee exits.</p>${EXQ.map((g, i) => `<h3>${i + 1}. ${g[0]}</h3><div class="yn">${g[1].map((o, j) => `<fieldset><legend>${o}</legend><div class="row"><label><input type="radio" name="q${i}${j}" id="q${i}${j}y" checked> Yes</label><label><input type="radio" name="q${i}${j}" id="q${i}${j}n"> No</label></div></fieldset>`).join('')}</div>`).join('')}
    <label class="f">8. Additional inputs<textarea id="ex-add"></textarea></label>
    <label class="f" style="max-width:320px">Eligible for rehire?<select id="ex-rehire"><option>Yes</option><option>No — do not rehire</option></select></label>
    <div><button class="btn pri" data-act="ex-quest">Submit questionnaire</button></div>`;
    return `<div class="head"><div><h1>Exits</h1><p>Resignations from your reportees, through to final clearance</p></div></div>
  <div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" aria-selected="${t[0] === tab}" data-act="tab" data-v="exit" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="panel">${body}</div>`;
};

VIEWS.scope = () => {
    const rows = [
        ['00:10–06:10', 'Employee self-service', 'Personal, employment and bank details the employee edits; every change needs approval; manager on file approves everything; documents (Form 16, personal information form); letterhead proof letter; HR partner and email on the home page', 'My profile, Home', 'Built'],
        ['02:36', 'Savings / investments section', '"This we don\'t need"', '—', 'Left out'],
        ['03:37', 'Car scheme form', '"That we are not doing"', '—', 'Left out'],
        ['06:10–08:05', 'Attendance', 'Self-entered timesheet; 3-day rule then automatic LWP with email and reversal request; office access hours; work-from-home request with type, dates, reason, remarks', 'Attendance', 'Built'],
        ['08:19–09:37', 'Shift management', 'Supervisor assigns shift start/end, work from home, week off; allowances calculated from the roster; cab pickup/drop "in future"', 'Shift roster', 'Built (cab left for later)'],
        ['09:39–11:42', 'Supervisor approvals', 'One place for everything pending; leave and restricted holiday; timesheets with in/out detail; approve or refer back in bulk; US and India holiday calendars', 'My approvals', 'Built'],
        ['11:42–12:22', 'Holiday worked entry', 'Pick month and holiday type, select the day, submit; paid once approved', 'Attendance, My approvals', 'Built (simplified)'],
        ['12:24–12:52', 'Laptop pass', 'Laptop, serial number, other items, warranty and status so assets are not tracked separately', 'Laptop pass', 'Built'],
        ['12:52–14:32', 'Expense claims', 'Category, amount, bill dates, mandatory bill upload. "Global claim you don\'t use"', 'Claims', 'Built, marked optional'],
        ['14:46–16:14', 'Leave', 'Balances, calendar, leave type, reason, copy a senior, status colours', 'Leave', 'Built'],
        ['16:14', 'Rewards portal', '"You guys don\'t do"', '—', 'Left out'],
        ['16:17–20:27', 'Performance', 'Quarterly goals set by the manager, self-assessment, manager score and remarks, calibration, result; score drives bonus payout slab; year selector; team view', 'Performance', 'Built'],
        ['21:03–22:30', 'Offboarding', 'Accept resignation, clearance, asset confirmation, manager questionnaire, block rehire', 'Exits', 'Built'],
        ['14:40, 20:27', 'Raise a support ticket', 'Mentioned twice, never shown', '—', 'Not built'],
        ['After 22:30', 'Rest of the call', 'The uploaded file ends here', '—', 'Missing']];
    const open = ['Which holiday calendar governs paid holidays for Chennai staff: US, India, or a mix of both', 'Standard hours per day for the timesheet (prototype uses 9:00 for the 8:00 AM–5:00 PM Eastern shift; the system shown on the call used 9:30)', 'Leave types and yearly entitlements, to match the Employee Handbook', 'Whether door-swipe data is available from the Perungudi office to feed office access hours', 'Score-to-bonus slabs, and how they line up with the bonus Levels in the appointment letters', 'Notice period and the clearance departments for exits', 'Whether cab pickup/drop, claims and a help-desk ticket form belong in the first release'];
    return `<div class="head"><div><h1>Scope from the call</h1><p>What Priya showed, where it sits in this prototype, and what was deliberately skipped</p></div></div>
  <div class="panel"><div class="scroll"><table><tr><th>Time in recording</th><th>Topic</th><th>What was described</th><th>In the prototype</th><th>Status</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td><td>${esc(r[2])}</td><td>${r[3]}</td><td><span class="chip ${r[4].startsWith('Built') ? 'good' : r[4] === 'Missing' ? 'bad' : ''}">${r[4]}</span></td></tr>`).join('')}</table></div></div>
  <div class="panel"><h2>Decisions needed before this becomes a live system</h2><ol style="margin:0;padding-left:20px">${open.map(o => `<li>${o}</li>`).join('')}</ol></div>
  <div class="panel"><h2>What the prototype does not do</h2><p>It holds no real employee data, sends no emails, has no logins and forgets everything on reload. The screen designs and names are Medicount's own; the system shown on the call was used only as a reference for which functions to include.</p></div>`;
};

/* ---------- dialogs ---------- */
function dlg(html) {
    const d = $('#dlg');
    d.onclose = () => {
        if (!d.open) {
            d.replaceChildren();
            d.removeAttribute('aria-label');
        }
    };
    d.innerHTML = `<div class="dlg">${html}</div>`;
    d.showModal();
}
function letterHTML(kind) {
    const k = me(), p = E[k];
    if (kind === 'pif') return `<h2>Personal information form</h2><div class="letter"><div class="lh"><b>Medicount Management Private Limited</b><br><span class="small muted">Personal information form · generated ${fmt(TODAY)}</span></div>
    ${PROFILE.personal.map((g, gi) => `<div><b>${g.t}</b><dl class="kv">${g.f.map((f, j) => `<dt>${f[0]}</dt><dd>${esc(((OVR[k + 'personal' + gi] || {})[j] ?? f[1]).replace('{name}', p.name).replace('{first}', p.name.split(' ')[0].toLowerCase()))}</dd>`).join('')}</dl></div>`).join('')}
    <p class="small">Declaration: the information above is true to the best of my knowledge.</p><p class="small muted">Signature of employee ____________ Date ________</p></div><div class="row"><button class="btn" data-act="close">Close</button></div>`;
    const purpose = $('#lt-purpose').value, addr = $('#lt-addr').value === 'c' ? ((OVR[k + 'personal2'] || {})[0] ?? '22 Canal Bank Road, Perungudi, Chennai 600096') : 'Workafella, TVH Agnitio Park, Perungudi, Chennai 600096';
    return `<h2>Letter preview</h2><div class="letter"><div class="lh"><b>Medicount Management Private Limited</b><br><span class="small muted">Cabin 129, 7th Floor, Workafella, TVH Agnitio Park, Perungudi, Chennai 600096</span></div>
    <p>${fmt(TODAY)}</p><p><b>To whomsoever it may concern</b></p>
    <p>This is to certify that ${esc(p.name)} (Employee ID ${p.id}) has been employed with Medicount Management Private Limited as ${esc(p.title)} since ${fmt(p.doj)}.</p>
    <p>As per our records, the ${$('#lt-addr').value === 'c' ? 'residential address' : 'working location'} of the employee is: ${addr}.</p>
    <p>This letter is issued at the employee's request for the purpose of: ${esc(purpose.toLowerCase())}.</p><p>Authorised signatory<br><span class="small muted">Human Resources</span></p></div>
  <div class="row"><button class="btn pri" data-act="letter-send" data-p="${esc(purpose)}">${PP.isSA?.() ? 'Save request' : 'Send to reporting approver'}</button><button class="btn" data-act="close">Cancel</button></div>`
}
function assignHTML(k) {
    const s = S.shift[k]; return `<h2>Assign shift · ${esc(E[k].name)}</h2>
  <div class="form"><label class="f">Shift start (IST)<input id="as-start" type="time" value="${s.start}"></label><label class="f">Shift end (IST)<input id="as-end" type="time" value="${s.end}"></label>
  <label class="f">Valid from<input id="as-from" type="date" value="${PP.rel('2026-11-09')}"></label><label class="f">Valid to<input id="as-to" type="date" value="${PP.rel('2026-11-30')}"></label></div>
  <label class="row"><input type="checkbox" id="as-wfh" ${s.wfh ? 'checked' : ''}> Work from home</label>
  <div><span class="small muted">Weekly off</span><div class="row">${DOW.map((d, i) => `<label><input type="checkbox" class="as-off" id="as-off-${i}" value="${i}" ${s.off.includes(i) ? 'checked' : ''}> ${d}</label>`).join('')}</div></div>
  <div class="row"><button class="btn pri" data-act="as-save" data-e="${k}">Save</button><button class="btn" data-act="as-default" data-e="${k}">Default shift</button><button class="btn" data-act="close">Cancel</button></div>`
}
function editHTML(g) {
    const grp = grpOf(g);
    return `<h2>Edit · ${esc(grp.t)}</h2>
  <div class="form">${grp.f.map((f, j) => {
        const dob = f[0] === 'Date of birth', email = ['Work email', 'Personal email'].includes(f[0]);
        const checked = dob || email;
        const placeholder = dob ? 'MM-dd-yyyy' : email ? 'Enter valid email address' : f[1].startsWith('{') ? 'Enter new value' : '';
        return `<label class="f wide">${esc(f[0])}${checked ? ' <span class="req">*</span>' : ''}
          <input id="ed-${j}" type="${email ? 'email' : 'text'}" value="${esc(profileEditValue(g, f, j))}" placeholder="${esc(placeholder)}"${checked ? ` required data-profile-validation="${dob ? 'dob' : 'email'}" aria-describedby="ed-error-${j}"` : ''}${dob ? ' inputmode="numeric" maxlength="10" autocomplete="bday"' : email ? ' autocomplete="email" maxlength="254"' : ''}>
          ${checked ? `<span id="ed-error-${j}" class="small" style="color:var(--bad, #b91c1c)" role="alert" hidden></span>` : ''}</label>`;
    }).join('')}
  <label class="f wide">Supporting document (if needed)<input id="ed-file" type="file"></label></div>
  <div class="row"><button class="btn pri" data-act="ed-save" data-g="${esc(g)}">${PP.isSA?.() ? 'Save changes' : 'Submit for approval'}</button><button class="btn" data-act="close">Cancel</button></div>`;
}

// Delegated input handling supports dynamically created dialogs and strict CSP.
document.addEventListener('input', e => {
    const input = e.target;
    if (!input.matches('#dlg input[data-profile-validation]')) return;
    if (input.dataset.profileValidation === 'dob') formatDateOfBirth(input);
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    const message = document.getElementById(input.id.replace('ed-', 'ed-error-'));
    if (message) { message.textContent = ''; message.hidden = true; }
});

/* ---------- actions ---------- */
function addReq(kind, title, detail, data) { S.reqs.push({ id: ++rid, kind, emp: me(), title, detail, st: 'Pending', data: data || {} }) }
function decide(ok, why) {
    const sel = [...document.querySelectorAll('.apc:checked')].map(c => c.value);
    if (!sel.length) return toast('Select at least one row first.');
    sel.forEach(v => {
        const [t, id] = v.split(':');
        if (t === 't') { Object.values(S.ts[id]).forEach(d => { if (d.st === 'submitted') { d.st = ok ? 'approved' : 'referred'; d.why = ok ? '' : why } }) }
        else {
            const r = S.reqs.find(x => x.id == id); r.st = ok ? 'Approved' : 'Referred back'; r.why = ok ? '' : why;
            if (ok && r.kind === 'leave') { const b = S.bal[r.emp][r.data.type], n = r.data.dates.length * (r.data.half || 1); b.avail = Math.max(0, b.avail - n); b.used += n }
            if (ok && r.kind === 'lwp') { S.ts[r.emp][r.data.d] = { h: '', st: 'draft', sw: 0 } }
            if (!ok && r.kind === 'lwp') { S.ts[r.emp][r.data.d].st = 'lwp' }
            if (r.kind === 'profile' && r.data.key) { delete EDITS[r.emp + r.data.key]; if (ok && r.data.vals) { const o = OVR[r.emp + r.data.key] = OVR[r.emp + r.data.key] || {}; r.data.vals.forEach((v, j) => { if (v) o[j] = v }) } }
        }
    });
    toast(sel.length + (ok ? ' approved.' : ' referred back.')); render();
}
const ACT = {
    tab: d => { if (d.v === 'people') delete S.tab.editEmployee; S.tab[d.v] = d.t; if (d.v === 'perf') S.tab.perfEmp = null; render() },
    wk: d => { S.tab.week = d.w; render() },
    q: d => { S.q = d.q; S.tab.perfEmp = null; render() },
    close: () => $('#dlg').close(),
    edit: d => dlg(editHTML(d.g)),
    'ed-save': d => {
        const [tab, i] = [d.g.replace(/\d+$/, ''), +d.g.match(/\d+$/)[0]], grp = PROFILE[tab][i]; if (!validateEditProfile(d.g)) return; const vals = grp.f.map((f, j) => { const cur = profileEditValue(d.g, f, j), v = $('#ed-' + j).value.trim(); return v && v !== cur ? v : '' });
        if (!vals.some(Boolean)) return toast('Nothing was changed.');
        const txt = grp.f.map((f, j) => vals[j] ? f[0] + ' → ' + vals[j] : '').filter(Boolean).join('; ');
        if (PP.isSA?.()) {
            const key = me() + d.g, o = OVR[key] = OVR[key] || {};
            vals.forEach((v, j) => { if (v) o[j] = v });
            delete EDITS[key]; $('#dlg').close(); toast('Changes saved immediately.'); render();
        } else {
            EDITS[me() + d.g] = txt; addReq('profile', grp.t, txt, { key: d.g, vals }); $('#dlg').close(); toast(S.role === 'mgr' || S.role === 'hr' ? 'Sent to Super Admin for approval.' : 'Sent to your reporting manager for approval.'); render();
        }
    },
    pif: () => dlg(letterHTML('pif')), letter: () => dlg(letterHTML('letter')),
    'letter-send': d => { addReq('letter', 'Employment / address proof letter', d.p); $('#dlg').close(); toast(S.role === 'mgr' || S.role === 'hr' ? 'Letter request sent to Super Admin.' : 'Letter request sent to your reporting manager.'); render() },
    rr: () => { addReq('letter', 'Roles and responsibilities letter', 'Requested by employee'); toast(S.role === 'mgr' || S.role === 'hr' ? 'Letter request sent to Super Admin.' : 'Letter request sent to your reporting manager.'); render() },
    'ts-save': () => { tsRead('draft'); toast('Timesheet saved.'); render() },
    'ts-submit': () => { const n = tsRead('submitted'); toast(n ? n + ' day' + (n > 1 ? 's' : '') + ' submitted to ' + (E[E[me()].mgr]?.name || 'assigned manager') + '.' : 'Enter hours for at least one day first.'); render() },
    'ts-copy': () => { const k = me(); week(S.tab.week || PP.week0()).forEach(d => { if (d <= TODAY && dayType(k, d) === 'work' && !S.ts[k][d]) S.ts[k][d] = { h: 9, st: 'draft', sw: 0 } }); toast('Copied 9:00 into the open days.'); render() },
    lwp: d => { S.ts[me()][d.d].st = 'lwp-req'; addReq('lwp', 'LWP reversal · ' + fmtS(d.d), 'Missed the 3-day entry window', { d: d.d }); toast('Reversal request sent to your manager.'); render() },
    wfh: () => {
        const f = $('#wfh-from').value, t = $('#wfh-to').value; if (!f || !t || t < f) return toast('Check the start and end dates.');
        addReq('wfh', 'Work from home · ' + $('#wfh-type').value.split(' (')[0] + ' · ' + fmtS(f) + '–' + fmtS(t), $('#wfh-reason').value + ($('#wfh-rem').value ? ' · ' + $('#wfh-rem').value : ''), { from: f, to: t }); toast('Work from home request submitted.'); render()
    },
    holreq: () => { addReq('holiday', 'Holiday worked · Thanksgiving Day, Thu 26 Nov', 'US calendar · Worked full shift', {}); toast('Holiday worked entry submitted.'); render() },
    pick: d => { const k = me(); if (dayType(k, d.d) !== 'work' || leaveOn(k, d.d)) return toast('That day is not a working day or already has leave.'); const i = S.pick.indexOf(d.d); i < 0 ? S.pick.push(d.d) : S.pick.splice(i, 1); render() },
    mon: d => { let [y, m] = S.calMonth.split('-').map(Number); m += +d.n; if (m < 1) { m = 12; y-- } if (m > 12) { m = 1; y++ } S.calMonth = y + '-' + String(m).padStart(2, '0'); render() },
    'lv-apply': () => {
        if (!S.pick.length) return toast('Pick the dates on the calendar first.'); const ty = $('#lv-type').value, half = +$('#lv-half').value, b = S.bal[me()][ty], n = S.pick.length * half;
        if (n > b.avail) return toast('Only ' + b.avail.toFixed(1) + ' day(s) of ' + b.name.toLowerCase() + ' left.'); if (!$('#lv-reason').value.trim()) return toast('Add a reason for your manager.');
        const ds = S.pick.slice().sort(); addReq('leave', b.name + ' · ' + ds.map(fmtS).join(', ') + (half < 1 ? ' (half day)' : ''), $('#lv-reason').value.trim() + ($('#lv-cc').value ? ' · cc ' + $('#lv-cc').value : ''), { type: ty, dates: ds, half }); S.pick = []; toast('Leave request sent for approval.'); render()
    },
    all: (d, el) => document.querySelectorAll('.apc').forEach(c => c.checked = el.checked),
    approve: () => decide(true),
    refer: () => {
        const n = document.querySelectorAll('.apc:checked').length; if (!n) return toast('Select at least one row first.');
        dlg(`<h2>Refer back ${n} item${n > 1 ? 's' : ''}</h2><label class="f">Reason for referring back (required)<textarea id="rf-why" placeholder="Tell the employee what to correct or attach"></textarea></label><p class="small muted">The employee sees this reason next to the request.</p><div class="row"><button class="btn pri" data-act="refer-send">Refer back</button><button class="btn" data-act="close">Cancel</button></div>`); $('#rf-why').focus()
    },
    'refer-send': () => { const w = $('#rf-why').value.trim(); if (!w) return toast('Enter a reason before referring back.'); $('#dlg').close(); decide(false, w) },
    assign: d => dlg(assignHTML(d.e)),
    'as-save': d => { S.shift[d.e] = { start: $('#as-start').value, end: $('#as-end').value, wfh: $('#as-wfh').checked, off: [...document.querySelectorAll('.as-off:checked')].map(c => +c.value) }; $('#dlg').close(); toast('Shift saved for ' + E[d.e].name + '.'); render() },
    'as-default': () => { $('#as-start').value = '18:30'; $('#as-end').value = '03:30' },
    'copy-month': () => toast('This roster will repeat for December 2026.'),
    'pf-open': d => { S.tab.perfEmp = d.e; render() },
    'pf-add': d => { const t = $('#pf-gt').value.trim(); if (!t) return toast('Type the goal first.'); S.perf[d.e][S.q].goals.push(G(t, $('#pf-gd').value.trim())); render() },
    'pf-next': d => {
        const p = S.perf[d.e][S.q];
        if (p.stage === 1) { p.goals.forEach((g, i) => { g.self = $('#pf-self-' + i).value; g.ss = $('#pf-ss-' + i).value }); if (p.goals.some(g => !g.self || !g.ss)) return toast('Add remarks and a score for every goal.') }
        if (p.stage === 2) { p.goals.forEach((g, i) => { g.sc = $('#pf-sc-' + i).value; g.rm = $('#pf-rm-' + i).value }); if (p.goals.some(g => !g.sc || !g.rm)) return toast('Score and remarks are required for every goal.') }
        p.stage = p.stage === 3 ? 5 : p.stage + 1; toast(['', 'Goals published to employee.', 'Self-assessment submitted.', 'Feedback submitted for calibration.', '', 'Review completed. Result is now visible to the employee.'][p.stage]); render()
    },
    'pf-back': d => { S.perf[d.e][S.q].stage = 1; toast('Referred back to the employee.'); render() },
    claim: () => {
        if (!+$('#cl-amt').value) return toast('Enter the claim amount.'); if (!$('#cl-file').files.length) return toast('Attach the bill. A claim cannot be submitted without it.'); if (!$('#cl-ok').checked) return toast('Tick the confirmation first.');
        S.claims.unshift({ id: 'CL-' + (2600 + S.claims.length), cat: $('#cl-cat').value, amt: +$('#cl-amt').value, on: fmt(TODAY), st: 'Pending' }); toast('Claim submitted.'); render()
    },
    'ex-accept': () => { const x = S.exits[0]; x.lwd = $('#ex-lwd').value || x.lwdNotice; x.st = 'Accepted'; toast('Resignation accepted.'); render() },
    'ex-clear': (d, el) => { S.exits[0].clear[d.d] = el.checked; render() },
    'ex-asset': () => { S.exits[0].assets = true; toast('Assets confirmed as returned.'); render() },
    'ex-quest': () => { const x = S.exits[0]; x.q = $('#ex-rehire').value; x.st = 'Exit complete'; toast('Questionnaire submitted.'); render() }
};
function tsRead(st) {
    const k = me(); let n = 0; week(S.tab.week || PP.week0()).forEach(d => {
        const el = $('#ts-' + d); if (!el) return; const h = parseFloat(el.value);
        if (h > 0) { S.ts[k][d] = { h, st, sw: PP.sw(k, d, h), in: PP.pt(k, d, 'in'), out: PP.pt(k, d, 'out') }; n++ }
    }); return n
}

document.addEventListener('click', e => {
    const r = e.target.closest('[data-role]'); if (r) { S.role = r.dataset.role; S.pick = []; S.tab = {}; S.viewEmp = null; go(); return }
    const a = e.target.closest('[data-act]'); if (!a || a.tagName === 'INPUT' && a.type === 'checkbox' && !['all', 'ex-clear'].includes(a.dataset.act)) return;
    const f = ACT[a.dataset.act]; if (f) f(a.dataset, a);
});
document.addEventListener('change', e => { if (e.target.id === 'pf-emp') { S.viewEmp = e.target.value; render() } });
window.addEventListener('hashchange', go);

;

/* ================= full HR suite: data ================= */
const pill = s => { const c = /^(approved|verified|cleared|completed|active|acknowledged|released|resolved|returned|in use|paid|confirmed|issued|closed|disbursed)/i.test(s) ? 'good' : /^(pending|in progress|probation|draft|open|notice|not started|uploaded|awaiting|due)/i.test(s) ? 'warn' : /^(rejected|referred|insufficient|overdue|missing|exited)/i.test(s) ? 'bad' : ''; return `<span class="chip ${c}">${esc(s)}</span>` };
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const tabsH = (v, list, cur) => `<div class="tabs" role="tablist">${list.map(t => `<button role="tab" aria-selected="${t[0] === cur}" data-act="tab" data-v="${v}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>`;
const tblH = (cols, rows, empty) => `<div class="scroll"><table><tr>${cols.map(c => `<th scope="col"${c.endsWith('#') ? ' class="n"' : ''}>${c.replace('#', '')}</th>`).join('')}</tr>${rows.length ? rows.map(r => `<tr>${r.map((v, i) => `<td${cols[i] && cols[i].endsWith('#') ? ' class="n"' : ''}>${v}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="muted inaivo-empty"><img src="graphics/inaivo-empty.svg" alt="" width="112" height="63">${empty || 'Nothing here yet.'}</td></tr>`}</table></div>`;
const tilesH = a => `<div class="tiles">${a.map(([v, l, h]) => `<a class="tile" href="#${h}"><b class="big">${v}</b><span>${l}</span></a>`).join('')}</div>`;
const barsH = a => { const mx = Math.max(1, ...a.map(x => x[1])); return `<div class="bars">${a.map(([l, v, t]) => `<div class="hb"><span>${esc(l)}</span><i style="width:${Math.round(v / mx * 100)}%"></i><b>${t === undefined ? v : t}</b></div>`).join('')}</div>` };
const nm = k => `<b>${esc(E[k].name)}</b><br><span class="small muted">${E[k].id} · ${esc(E[k].title)}</span>`;
const empSel = (id, set, cur, keys) => `<label class="f">Employee<select id="${id}" data-set="${set}">${keys.map(e => `<option value="${e}" ${e === cur ? 'selected' : ''}>${esc(E[e].name)} · ${E[e].id}</option>`).join('')}</select></label>`;

S.cfg = { grace: 3, std: 9, notice: 60, pf: false };
S.sal = { E1: 32000, E2: 30000, E3: 36000, E4: 24000, E5: 24000, M1: 60000, H1: 55000 };
S.runs = { '2026-10': 'Released', '2026-11': 'Draft' };
S.confirmed = {}; S.docs = {}; S.bgv = {}; S.ack = {}; S.log = []; S.tix = []; S.griev = [];
const MON = { '2026-10': { n: 'October 2026', d: 31, lop: { E3: 1 } }, '2026-11': { n: 'November 2026', d: 30 } };
const DOCS = ['Aadhaar card', 'PAN card', 'Passport-size photograph', 'Education certificates', 'Previous employer relieving letter', 'Bank passbook / cancelled cheque', 'Signed appointment letter', 'Background verification consent'];
const CHECKS = ['Identity', 'Current address', 'Education', 'Previous employment', 'Court record', 'Reference check'];
S.pol = [{ id: 'POL-HR-001', n: 'Employee Handbook', ver: 'v1.3', on: '2026-11-05' }, { id: 'POL-IM-001', n: 'Incident Management Policy', ver: 'v1.0', on: '2026-09-10' }, { id: 'POL-HR-004', n: 'Leave Policy', ver: 'v1.2', on: '2026-04-01' }, { id: 'POL-HR-007', n: 'POSH Policy', ver: 'v1.0', on: '2026-04-01' }, { id: 'POL-IT-002', n: 'Acceptable Use and HIPAA Safeguards', ver: 'v1.1', on: '2026-07-15' }];
function seedEmp(k, done) {
    if (!S.shift[k]) S.shift[k] = { start: '18:30', end: '03:30', wfh: false, off: [6, 0] };
    if (!S.bal[k]) S.bal[k] = { AL: { name: 'Annual leave', avail: 3, used: 0 }, CO: { name: 'Compensatory off', avail: 0, used: 0 }, RH: { name: 'Restricted holiday', avail: 1, used: 0 } };
    S.bal[k].NH = { name: 'National holiday (NH)', avail: done ? 2 : 3, used: done ? 2 : 1 };
    if (!S.ts[k]) S.ts[k] = {};
    if (!S.perf[k]) { S.perf[k] = {}; QS.forEach(q => S.perf[k][q] = { stage: 0, goals: [] }) }
    if (!ASSETS[k]) ASSETS[k] = [];
    if (!S.sal[k]) S.sal[k] = 22000;
    S.docs[k] = DOCS.map(n => ({ n, st: done ? 'Verified' : 'Pending', why: '' }));
    S.bgv[k] = {}; CHECKS.forEach(c => S.bgv[k][c] = done ? 'Cleared' : 'Pending');
    S.ack[k] = {}; if (done) S.pol.slice(1).forEach(p => S.ack[k][p.id] = true);
}
Object.keys(E).forEach(k => seedEmp(k, true));
E.E6 = { id: 'MC-1031', name: 'Nikhil Varma', title: 'AR Analyst', mgr: 'M1', doj: PP.week0(-7) }; TEAM.push('E6'); seedEmp('E6', false);
S.docs.E1[4] = { n: DOCS[4], st: 'Rejected', why: 'Scan is unreadable. Upload a clear copy.' };
S.docs.E6[0].st = 'Uploaded'; S.docs.E6[1].st = 'Uploaded'; S.docs.E6[5].st = 'Verified'; S.docs.E5[3].st = 'Uploaded';
S.bgv.E5.Education = 'In progress'; S.bgv.E5['Previous employment'] = 'Insufficient'; S.bgv.E6.Identity = 'In progress';
['E2', 'M1', 'H1'].forEach(k => { S.ack[k][S.pol[0].id] = true });
S.claims[0].emp = 'E1';
Object.keys(HOLIDAYS).forEach(d => HOLIDAYS[d].cal = HOLIDAYS[d].cal === 'India' ? 'NH' : 'CH');
HOLIDAYS['2027-01-14'] = { n: 'Pongal', cal: 'NH' }; HOLIDAYS['2027-01-26'] = { n: 'Republic Day', cal: 'NH' };
S.reqs.forEach(r => { if (r.kind === 'holiday') r.detail = 'NH · Worked full shift for month-end posting' });
S.ann = [{ on: PP.week0(), t: 'Thanksgiving week shift plan published', b: 'Thu 26 and Fri 27 Nov are company holidays (CH). Regular shifts resume Mon 30 Nov.' }];
S.kudos = [{ from: 'M1', to: 'E2', m: 'Cleared the oldest denial queue two days early.', on: '2026-11-06' }];
S.survey = { q: 'How satisfied are you with the night-shift transport arrangement?', r: { E2: 4, E3: 5, E5: 3 } };
S.tix.push({ id: 'HD-1004', emp: 'E3', cat: 'Payroll', txt: 'October payslip shows one LOP day; I was on approved leave.', st: 'Open', reply: '' });
S.log.push({ t: '12 Nov 2026, 6:41 PM', who: 'HR Manager', m: 'Released October 2026 payroll run' }, { t: '11 Nov 2026, 7:02 PM', who: 'Meera Krishnan', m: 'Approved 3 item(s)' });
KIND.claim = 'Claim';
function log(m) { S.log.unshift({ t: fmt(TODAY) + ', ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), who: E[me()].name, m }) }
const _addReq = addReq; addReq = function (kind, title, detail, data) { _addReq(kind, title, detail, data); log('Submitted ' + (KIND[kind] || kind).toLowerCase() + ': ' + title) };
const _decide = decide; decide = function (ok, why) {
    const n = document.querySelectorAll('.apc:checked').length; _decide(ok, why); if (!n) return;
    log((ok ? 'Approved ' : 'Referred back ') + n + ' item(s)' + (why ? ' · ' + why : ''));
    S.reqs.forEach(r => { if (r.kind === 'claim' && r.st !== 'Pending') { const c = S.claims.find(c => c.id === r.data.cid); if (c) c.st = r.st } }); render()
};
dayType = function (k, iso) { if (HOLIDAYS[iso] && HOLIDAYS[iso].cal === 'CH') return 'hol'; if (S.shift[k].off.includes(dow(iso))) return 'off'; const l = leaveOn(k, iso); if (l && l.st === 'Approved') return 'leave'; return 'work' };
const bgvAll = k => { if (S.role === 'mgr' || S.role === 'dir') return 'Restricted'; const v = Object.values(S.bgv[k]); return v.every(x => x === 'Cleared') ? 'Cleared' : v.includes('Insufficient') ? 'Insufficient' : v.every(x => x === 'Pending') ? 'Pending' : 'In progress' };
const empStatus = k => { if (['Inactive', 'Separated', 'On Notice'].includes(E[k]?.employmentStatus)) return E[k].employmentStatus; const x = S.exits.find(x => x.emp === k); return x ? (x.st === 'Exit complete' ? 'Exited' : 'Notice period') : (!S.confirmed[k] && E[k].doj > addD(TODAY, -183)) ? 'Probation' : 'Active' };
function obSteps(k) {
    const d = S.docs[k], v = d.filter(x => x.st === 'Verified').length, pa = S.pol.filter(p => S.ack[k][p.id]).length;
    return [['Joining form submitted', S.pkg[k].st === 'Draft' ? 'Pending' : 'Completed'], ['Documents verified (' + v + ' of ' + d.length + ')', v === d.length ? 'Completed' : (v || d.some(x => x.st === 'Uploaded')) ? 'In progress' : 'Pending'], ['Background verification', bgvAll(k)], ['Laptop and assets issued', ASSETS[k].some(a => !/^Returned/.test(a.st)) ? 'Completed' : 'Pending'], ['Policies acknowledged (' + pa + ' of ' + S.pol.length + ')', pa === S.pol.length ? 'Completed' : pa ? 'In progress' : 'Pending']]
}
function onboardingCard(k) {
    const steps = obSteps(k), done = steps.filter(step => /^(Completed|Cleared)/.test(step[1])).length, next = steps.find(step => !/^(Completed|Cleared)/.test(step[1]));
    return `<div style="display:flex;flex-direction:column;gap:6px"><div class="row" style="justify-content:space-between"><b>${esc(E[k].name)}</b><span class="small muted">${done} of ${steps.length} steps</span></div><div class="pb"><i style="width:${Math.round(done / steps.length * 100)}%"></i></div><span class="small muted">Next: ${next ? esc(next[0]) : 'all done'}</span></div>`;
}
function payOf(k, m) {
    const M = MON[m], g = S.sal[k], joined = E[k].doj.slice(0, 7) <= m, pre = E[k].doj.startsWith(m) ? +E[k].doj.slice(8) - 1 : 0;
    const lop = M.lop ? (M.lop[k] || 0) : Object.keys(S.ts[k]).filter(d => d.startsWith(m) && /^lwp/.test(S.ts[k][d].st)).length;
    const lopAmt = g / M.d * lop, pf = S.cfg.pf && joined ? Math.round(g * .5 * .12) : 0, earned = g / M.d * (M.d - pre);
    return { g, lop, pre, joined, payable: joined ? M.d - pre - lop : 0, lopAmt, pf, earned, net: joined ? Math.max(0, earned - lopAmt - pf) : 0 }
}
const allEmp = () => Object.keys(E);
const scopeEmp = () => (S.role === 'hr' || S.role === 'dir') ? allEmp() : TEAM;

NAV.length = 0; NAV.push(
    ['home', 'Dashboard'], ['approvals', 'Approvals center', 'mgr hr'],
    ['sep', 'Self-service'], ['profile', 'My profile'], ['onboard', 'Onboarding', 'emp'], ['attendance', 'Attendance'], ['wfh', 'WFH / WFO'], ['leave', 'Leave'], ['pay', 'Payslips', 'emp mgr'], ['claims', 'Claims'], ['assets', 'Assets'], ['policies', 'Policies'], ['requests', 'Requests and helpdesk'], ['exits', 'Resignation', 'emp'],
    ['sep', 'People', 'mgr hr'], ['people', 'Employees', 'mgr hr'], ['onboard', 'Onboarding', 'mgr hr'], ['bgv', 'Background verification', 'mgr hr'], ['shifts', 'Shift roster', 'mgr hr'], ['exits', 'Exits', 'mgr hr'],
    ['sep', 'Company', 'mgr hr'], ['pay', 'Payroll', 'hr'], ['reports', 'Reports', 'mgr hr'], ['admin', 'Administration', 'hr'],
    ['sep', 'Review'], ['scope', 'Module map']);

/* ================= views ================= */
VIEWS.home = () => {
    const k = me(), p = E[k], r = S.role, lwp = Object.values(S.ts[k]).some(d => d.st === 'lwp');
    const docs = S.docs[k].filter(d => d.st === 'Pending' || d.st === 'Rejected').length, pol = S.pol.filter(x => !S.ack[k][x.id]).length;
    let top;
    if (r === 'emp') top = tilesH([[S.bal[k].AL.avail.toFixed(1), 'Annual leave left', 'leave'], [myReqs(k).filter(x => x.st === 'Pending').length, 'Requests awaiting approval', 'requests'], [docs, countNoun(docs, 'Document') + ' to upload', 'onboard'], [pol, countNoun(pol, 'Policy') + ' to acknowledge', 'policies']]);
    else if (r === 'mgr') {
        const approvals = queue().length + tsQueue().length, onLeave = TEAM.filter(e => { const l = leaveOn(e, TODAY); return l && l.st === 'Approved' }).length, workingFromHome = TEAM.filter(e => wfhOn(e, TODAY)).length;
        top = tilesH([[approvals, countNoun(approvals, 'Approval') + ' waiting on you', 'approvals'], [TEAM.length, 'People in your team', 'people'], [onLeave, countNoun(onLeave, 'Person', 'People') + ' on leave today', 'leave'], [workingFromHome, countNoun(workingFromHome, 'Person', 'People') + ' working from home today', 'wfh']]);
    }
    else {
        const all = allEmp(), docsToVerify = all.reduce((a, e) => a + S.docs[e].filter(d => d.st === 'Uploaded').length, 0), bgvOpen = all.filter(e => bgvAll(e) !== 'Cleared').length, approvals = queue().length, ticketsOpen = S.tix.filter(t => t.st === 'Open').length;
        top = tilesH([[all.filter(e => empStatus(e) !== 'Exited').length, 'Headcount', 'people'], [all.filter(e => empStatus(e) === 'Probation').length, 'On probation', 'people'], [all.filter(e => empStatus(e) === 'Notice period').length, 'On notice', 'exits'], [docsToVerify, countNoun(docsToVerify, 'Document') + ' to verify', 'onboard'], [bgvOpen, countNoun(bgvOpen, 'Background check') + ' open', 'bgv'], [approvals, countNoun(approvals, 'Approval') + ' waiting on you', 'approvals'], [ticketsOpen, 'Open ' + countNoun(ticketsOpen, 'helpdesk ticket'), 'requests']]);
    }
    return `<div class="hero"><div><span class="editorial-label">[ People workspace ]</span><h1>Welcome, ${esc(p.name.split(' ')[0])}</h1><p>${fmt(TODAY)} · Shift ${S.shift[k].start}–${S.shift[k].end} IST (${easternShiftWindow(S.shift[k].start, S.shift[k].end, TODAY)})</p></div><img class="hero-art" src="graphics/inaivo-dashboard.svg" alt="" width="960" height="540" aria-hidden="true"></div>
  ${lwp ? `<div class="rule warn"><b>Action needed:</b> Fri 6 Nov was marked Leave Without Pay because no time was entered within ${S.cfg.grace} days. <a href="#attendance">Request a reversal</a>.</div>` : ''}
  ${top}
  <div class="cols">
   <div class="panel"><h2>Announcements</h2>${S.ann.slice(0, 3).map(a => `<div class="post"><b>${esc(a.t)}</b><br><span class="small muted">${fmt(a.on)}</span><p>${esc(a.b)}</p></div>`).join('')}</div>
   <div class="panel"><h2>Upcoming holidays</h2>${tblH(['Date', 'Holiday', 'Type'], Object.keys(HOLIDAYS).filter(d => d >= TODAY).sort().slice(0, 5).map(d => [fmt(d), esc(HOLIDAYS[d].n), `<span class="chip info">${HOLIDAYS[d].cal}</span>`]))}
     <p class="small muted">CH = company holiday, office closed. NH = national holiday, taken by applying in Leave.</p></div>
   <div class="panel"><h2>Your HR contact</h2><dl class="kv"><dt>Reporting manager</dt><dd>${esc(E[p.mgr].name)}</dd><dt>HR partner</dt><dd>HR Manager</dd><dt>HR email</dt><dd>hr_ind@medicount.com</dd><dt>Office</dt><dd>Perungudi, Chennai</dd></dl></div>
  </div>`;
};

function peRows() {
    const q = (S.tab.peq || '').toLowerCase(), hr = S.role === 'hr';
    return scopeEmp().filter(e => !q || (E[e].name + E[e].id + E[e].title).toLowerCase().includes(q)).map(e => `<tr><td>${nm(e)}</td><td>${esc((E[E[e].mgr] || E[e]).name)}</td><td>${fmt(E[e].doj)}</td><td>${S.shift[e].wfh ? 'WFH' : 'WFO'}</td><td>${pill(empStatus(e))}</td><td>${pill(bgvAll(e))}</td>${hr ? `<td><button class="btn sm" data-act="pe-open" data-e="${e}">Open profile</button> <button class="btn sm" data-act="pe-edit" data-e="${e}">Edit details</button></td>` : ''}</tr>`).join('') || '<tr><td colspan="7" class="muted">No employee matches that search.</td></tr>'
}
VIEWS.people = () => {
    const hr = S.role === 'hr', tab = S.tab.people || 'dir', tabs = [['dir', 'Directory'], ['prob', 'Probation and confirmation'], ['org', 'Reporting structure']]; if (hr) tabs.push(['add', 'Add employee']);
    let body;
    if (tab === 'dir') body = `<div class="panel"><label class="f" style="max-width:340px">Search by name, ID or designation<input id="pe-q" value="${esc(S.tab.peq || '')}" placeholder="Type to filter"></label>
    <div class="scroll"><table><thead><tr><th>Employee</th><th>Reports to</th><th>Joined</th><th>Work mode</th><th>Status</th><th>BGV</th>${hr ? '<th></th>' : ''}</tr></thead><tbody id="pe-rows">${peRows()}</tbody></table></div></div>`;
    if (tab === 'prob') {
        const l = scopeEmp().filter(e => empStatus(e) === 'Probation'); body = `<div class="panel">${tblH(['Employee', 'Joined', 'Probation ends', 'Onboarding steps done', ''], l.map(e => [nm(e), fmt(E[e].doj), fmt(addD(E[e].doj, 182)), obSteps(e).filter(s => /^(Completed|Cleared)/.test(s[1])).length + ' of 5', hr ? `<button class="btn sm" data-act="pe-confirm" data-e="${e}">Confirm employment</button>` : '']), 'Nobody is on probation.')}
    <p class="small muted">Probation is shown as six months from joining, as a sample. Confirming moves the employee to Active and records it in the audit log.</p></div>`}
    if (tab === 'org') { const mg = [...new Set(allEmp().map(e => E[e].mgr))]; body = `<div class="cols">${mg.map(m => `<div class="panel"><h3>${esc(E[m]?.name || "Assigned manager")}</h3><p class="small muted">${esc(E[m]?.title || "")}</p>${allEmp().filter(e => E[e].mgr === m && e !== m).map(e => `<div>${esc(E[e].name)} <span class="small muted">· ${esc(E[e].title)}</span></div>`).join('')}</div>`).join('')}</div>` }
    if (tab === 'add') { const managers = allEmp(); body = `<div class="panel"><h2>Add employee</h2><p class="muted">Create a validated employee profile first, then create the login in Users and Security. Fields marked * are required.</p><div class="form"><label class="f">Employee ID *<input id="ne-id" maxlength="40" value="${PP.newId('U' + String(Math.max(0, ...allEmp().map(k => +k.slice(1) || 0)) + 1).padStart(4, '0'))}"></label><label class="f">Full name *<input id="ne-name" maxlength="120" autocomplete="name"></label><label class="f">Official email *<input id="ne-email" type="email" maxlength="200" autocomplete="email"></label><label class="f">Country calling code *<input id="ne-country" value="+91" inputmode="tel"></label><label class="f">Phone number *<input id="ne-phone" inputmode="tel"></label><label class="f">Designation *<input id="ne-title" maxlength="120"></label><label class="f">Department *<input id="ne-department" maxlength="120"></label><label class="f">Employee type *<input id="ne-type" list="employee-types" maxlength="120"><datalist id="employee-types">${['Employee', 'Team Lead', 'Manager', 'HR', 'Admin'].map(n => `<option value="${n}">`).join('')}</datalist></label><label class="f">Work location *<input id="ne-location" maxlength="120"></label><label class="f">Employment status *<select id="ne-status">${['Active', 'Inactive', 'On Notice', 'Separated'].map(n => `<option>${n}</option>`).join('')}</select></label><label class="f">Reporting manager *<select id="ne-mgr"><option value="">Choose a manager</option>${managers.map(e => `<option value="${esc(e)}">${esc(E[e].name)}</option>`).join('')}</select></label><label class="f">Date of joining *<span class="date-entry" style="display:flex;align-items:center;gap:8px;position:relative"><input id="ne-doj" type="text" inputmode="numeric" maxlength="10" pattern="\\d{2}-\\d{2}-\\d{4}" placeholder="MM-dd-yyyy" value="${fmt(TODAY)}" aria-describedby="ne-doj-format" style="flex:1;min-width:0"><button id="ne-doj-calendar" class="btn" type="button" aria-label="Choose date of joining from calendar">Calendar</button><input id="ne-doj-picker" type="date" value="${TODAY}" tabindex="-1" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none"></span></label><span id="ne-doj-format" class="small muted">Type 8 digits (MMDDYYYY), enter MM-dd-yyyy, or choose a date from the calendar.</span></div><div><button class="btn pri" data-act="pe-add">Create employee record</button></div></div>`; }
    return `<div class="head"><div><h1>Employees</h1><p>${hr ? 'Everyone in the Chennai entity' : 'Your team'}</p></div></div>${tabsH('people', tabs, tab)}${body}`;
};

VIEWS.onboard = () => {
    if (S.role === 'emp') {
        const k = me(); return `<div class="head"><div><h1>Onboarding</h1><p>Your joining documents, verification and first-month checklist</p></div></div>
   <div class="panel"><h2>My documents</h2>${tblH(['Document', 'Status', 'Upload'], S.docs[k].map((d, i) => [esc(d.n), pill(d.st) + (d.why ? `<br><span class="small muted">Reason: ${esc(d.why)}</span>` : ''), (d.st === 'Pending' || d.st === 'Rejected') ? `<input type="file" class="doc-up" id="doc-up-${i}" data-doc="${i}" aria-label="Upload ${esc(d.n)}">` : '<span class="muted">—</span>']))}
    <p class="small muted">HR checks each upload and either verifies it or sends it back with a reason.</p></div>
   <div class="cols"><div class="panel"><h2>Onboarding checklist</h2>${tblH(['Step', 'Status'], obSteps(k).map(s => [s[0], pill(s[1])]))}</div>
   <div class="panel"><h2>Background verification</h2>${tblH(['Check', 'Status'], CHECKS.map(c => [c, pill(S.bgv[k][c])]))}<p class="small muted">You will be asked here if any check needs more information.</p></div></div>`
    }
    const hr = S.role === 'hr', tab = hr ? (S.tab.onboard || 'track') : 'track', ks = scopeEmp(), cur = S.tab.obEmp || PP.firstEmp();
    let body;
    if (tab === 'track') body = `<div class="panel">${tblH(['Employee', 'Joined', 'Documents verified', 'BGV', 'Assets', 'Steps done'], ks.map(e => { const s = obSteps(e); return [nm(e), fmt(E[e].doj), S.docs[e].filter(d => d.st === 'Verified').length + ' of ' + DOCS.length, pill(bgvAll(e)), pill(s[3][1]), s.filter(x => /^(Completed|Cleared)/.test(x[1])).length + ' of 5'] }))}</div>`;
    else body = `<div class="panel">${empSel('ob-emp', 'obEmp', cur, allEmp())}${tblH(['Document', 'Status', 'Decision'], S.docs[cur].map((d, i) => [esc(d.n), pill(d.st) + (d.why ? `<br><span class="small muted">Reason: ${esc(d.why)}</span>` : ''), d.st === 'Uploaded' ? `<button class="btn pri sm" data-act="doc-ok" data-i="${i}">Verify</button> <button class="btn sm" data-act="doc-rej" data-i="${i}">Reject</button>` : '']))}</div>`;
    return `<div class="head"><div><h1>Onboarding</h1><p>New joiner progress from offer to fully set up</p></div></div>${hr ? tabsH('onboard', [['track', 'New joiner tracker'], ['verify', 'Document verification']], tab) : ''}${body}`;
};

VIEWS.bgv = () => {
    const hr = S.role === 'hr', tab = hr ? (S.tab.bgv || 'status') : 'status', cur = S.tab.bgEmp || PP.firstEmp();
    let body;
    if (tab === 'status') body = `<div class="panel">${hr ? tblH(['Employee', ...CHECKS, 'Overall'], allEmp().map(e => [nm(e), ...CHECKS.map(c => pill(S.bgv[e][c])), pill(bgvAll(e))])) : tblH(['Employee', 'Joined', 'Overall status'], TEAM.map(e => [nm(e), fmt(E[e].doj), pill(bgvAll(e))]))}
    ${hr ? '' : '<p class="small muted">Supervisors see the overall result only. Check-level detail is limited to HR.</p>'}</div>`;
    else body = `<div class="panel">${empSel('bg-emp', 'bgEmp', cur, allEmp())}${tblH(['Check', 'Status', 'Set status'], CHECKS.map(c => [c, pill(S.bgv[cur][c]), `<select class="bg-sel" id="bg-${c.replace(/\W/g, '')}" data-c="${c}" aria-label="${c}">${['Pending', 'In progress', 'Cleared', 'Insufficient'].map(o => `<option ${o === S.bgv[cur][c] ? 'selected' : ''}>${o}</option>`).join('')}</select>`]))}
    <p class="small muted">"Insufficient" tells the employee more information is needed. Overall status: ${pill(bgvAll(cur))}</p></div>`;
    return `<div class="head"><div><h1>Background verification</h1><p>Six checks per employee, tracked to a final result</p></div></div>${hr ? tabsH('bgv', [['status', 'Status board'], ['update', 'Update checks']], tab) : ''}${body}`;
};

VIEWS.wfh = () => {
    const k = me(), mine = myReqs(k).filter(r => r.kind === 'wfh'), lead = S.role !== 'emp';
    return `<div class="head"><div><h1>WFH / WFO</h1><p>Default mode: ${S.shift[k].wfh ? 'Work from home' : 'Work from office'}</p></div></div>
  <div class="cols"><div class="panel"><h2>Request work from home</h2>
    <div class="form"><label class="f">Request type<select id="wfh-type"><option>Short term (1–30 days)</option><option>Long term (90 days)</option><option>Exception to hybrid policy</option></select></label>
    <label class="f">Reason<select id="wfh-reason"><option>Medical reasons</option><option>Parenting</option><option>Self / dependent emergency</option><option>Overlong commute</option><option>Business reason for alternate workplace</option><option>Other</option></select></label>
    <label class="f">Start date<input id="wfh-from" type="date" value="${PP.rel('2026-11-16')}"></label><label class="f">End date<input id="wfh-to" type="date" value="${PP.rel('2026-11-17')}"></label>
    <label class="f wide">Remarks<input id="wfh-rem" placeholder="Short explanation for your manager"></label></div>
    <div><button class="btn pri" data-act="wfh">Submit request</button></div></div>
   <div class="panel"><h2>My requests</h2>${tblH(['Request', 'Reason', 'Status'], mine.map(r => [esc(r.title), esc(r.detail), stPill(r) + whyOf(r)]), 'No work-from-home requests yet.')}
    <h3>Conditions</h3><ul style="margin:0;padding-left:20px" class="small"><li>Company laptop only; no personal devices.</li><li>A private workspace where patient information cannot be seen or overheard.</li><li>An approved request is needed for any day without office access hours.</li></ul></div></div>
  ${lead ? `<div class="panel"><h2>Team work mode</h2>${tblH(['Employee', 'Default mode', 'Today', 'Approved WFH requests#'], scopeEmp().map(e => [nm(e), S.shift[e].wfh ? 'WFH' : 'WFO', wfhOn(e, TODAY) ? pill('WFH') : 'Office', S.reqs.filter(r => r.kind === 'wfh' && r.emp === e && r.st === 'Approved').length]))}<p class="small muted">Change someone's default mode in Shift roster.</p></div>` : ''}`;
};

function slipH(k, m) {
    const p = payOf(k, m), M = MON[m]; if (S.runs[m] !== 'Released') return `<p class="muted">The ${M.n} payslip appears here once HR releases the payroll run.</p>`;
    const b = p.earned * .5, h = p.earned * .2;
    return `<div class="letter"><div class="lh"><b>Medicount Management Private Limited</b><br><span class="small muted">Payslip · ${M.n} · ${esc(E[k].name)} (${E[k].id}) · ${esc(E[k].title)}</span></div>
  ${tblH(['Earnings', 'Amount#'], [['Basic', inr(b)], ['House rent allowance', inr(h)], ['Special allowance', inr(p.earned - b - h)], ['<b>Gross earned</b>', '<b>' + inr(p.earned) + '</b>']])}
  ${tblH(['Deductions', 'Amount#'], [['Loss of pay (' + p.lop + ' day' + (p.lop === 1 ? '' : 's') + ')', inr(p.lopAmt)], ['Provident Fund', p.pf ? inr(p.pf) : 'Not applicable'], ['<b>Net pay</b>', '<b>' + inr(p.net) + '</b>']])}
  <p class="small muted">Payable days ${p.payable} of ${M.d}. Loss-of-pay days come straight from the attendance record.</p></div>`
}
VIEWS.pay = () => {
    const k = me(), hr = S.role === 'hr', m = S.tab.payMon || (hr ? PP.month(0) : PP.month(-1)), tab = hr ? (S.tab.pay || 'run') : 'slip';
    const monSel = `<label class="f">Month<select id="pay-mon" data-set="payMon">${Object.keys(MON).reverse().map(x => `<option value="${x}" ${x === m ? 'selected' : ''}>${MON[x].n}</option>`).join('')}</select></label>`;
    let body;
    if (tab === 'slip') body = `<div class="panel">${slipH(k, m)}</div>`;
    if (tab === 'run') {
        const ks = allEmp().filter(e => payOf(e, m).joined), tot = ks.reduce((a, e) => a + payOf(e, m).net, 0), lop = ks.reduce((a, e) => a + payOf(e, m).lop, 0);
        body = `<div class="tiles"><div class="tile"><b class="big">${inr(tot)}</b><span>Net payout</span></div><div class="tile"><b class="big">${ks.length}</b><span>Employees in run</span></div><div class="tile"><b class="big">${lop}</b><span>Loss-of-pay days</span></div><div class="tile"><b class="big">${S.runs[m]}</b><span>Run status</span></div></div>
    <div class="panel">${tblH(['Employee', 'Monthly gross#', 'Payable days#', 'LOP days#', 'LOP deduction#', 'PF#', 'Net pay#'], ks.map(e => { const p = payOf(e, m); return [nm(e), inr(p.g), p.payable + ' / ' + MON[m].d, p.lop, inr(p.lopAmt), p.pf ? inr(p.pf) : '—', inr(p.net)] }))}
    <div class="row">${S.runs[m] === 'Draft' ? '<button class="btn pri" data-act="pay-final">Finalize and release payslips</button>' : pill('Released') + ' Payslips are visible to employees.'}</div>
    <p class="small muted">Net pay = monthly gross ÷ days in month × payable days, less deductions. New joiners are paid from their joining date. A day stays loss-of-pay until its reversal is approved in Approvals, so this table changes as attendance is corrected.</p></div>`}
    if (tab === 'struct') body = `<div class="panel">${tblH(['Component', 'Type', 'Basis'], [['Basic', 'Earning', '50% of gross'], ['House rent allowance', 'Earning', '20% of gross'], ['Special allowance', 'Earning', 'Balance of gross'], ['Loss of pay', 'Deduction', 'From attendance'], ['Provident Fund', 'Deduction', S.cfg.pf ? '12% of basic' : 'Switched off in Administration'], ['Income tax (TDS)', 'Deduction', 'From yearly declaration; not calculated in this prototype']])}<p class="small muted">Sample structure. The real split comes from Annexure A of each appointment letter.</p></div>`;
    return `<div class="head"><div><h1>${hr ? 'Payroll' : 'Payslips'}</h1><p>${hr ? 'Monthly run built from attendance' : 'Released payslips'}</p></div>${tab === 'struct' ? '' : monSel}</div>${hr ? tabsH('pay', [['run', 'Payroll run'], ['struct', 'Salary structure'], ['slip', 'My payslip']], tab) : ''}${body}`;
};

VIEWS.policies = () => {
    const k = me(), hr = S.role === 'hr', tab = hr ? (S.tab.policies || 'lib') : 'lib';
    let body;
    if (tab === 'lib') body = `<div class="panel">${tblH(['Ref', 'Document', 'Version', 'Updated', 'My status', ''], S.pol.map(p => [p.id, '<b>' + esc(p.n) + '</b>', p.ver, fmt(p.on), pill(S.ack[k][p.id] ? 'Acknowledged' : 'Pending'), S.ack[k][p.id] ? '' : `<button class="btn sm pri" data-act="pol-ack" data-id="${p.id}">I have read and acknowledge</button>`]))}<p class="small muted">A new version of a policy resets everyone's acknowledgement.</p></div>`;
    if (tab === 'track') body = `<div class="panel">${tblH(['Document', 'Acknowledged#', 'Pending#', 'Still pending'], S.pol.map(p => { const pen = allEmp().filter(e => !S.ack[e][p.id]); return [esc(p.n) + ' ' + p.ver, allEmp().length - pen.length, pen.length, pen.map(e => esc(E[e].name)).join(', ') || '<span class="muted">—</span>'] }))}</div>`;
    if (tab === 'pub') body = `<div class="panel"><h2>Publish a policy or new version</h2><div class="form"><label class="f wide">Document name<input id="po-n" placeholder="Existing name publishes a new version"></label><label class="f">Version<input id="po-v" placeholder="v1.0"></label><label class="f wide">File<input id="po-f" type="file"></label></div><div><button class="btn pri" data-act="pol-add">Publish to all staff</button></div></div>`;
    return `<div class="head"><div><h1>Policies and documents</h1><p>Current versions, with a record of who has acknowledged each one</p></div></div>${hr ? tabsH('policies', [['lib', 'Policy library'], ['track', 'Acknowledgement tracker'], ['pub', 'Publish']], tab) : ''}${body}`;
};

VIEWS.requests = () => {
    const k = me(), hr = S.role === 'hr', tab = S.tab.requests || (hr ? 'inbox' : 'mine');
    const tabs = [['mine', 'My requests'], ['help', 'HR helpdesk']]; if (hr) tabs.unshift(['inbox', 'Helpdesk inbox']);
    let body;
    if (tab === 'mine') body = `<div class="panel">${tblH(['Type', 'Request', 'Detail', 'Status'], myReqs(k).slice().reverse().map(r => [`<span class="chip info">${KIND[r.kind]}</span>`, esc(r.title), esc(r.detail), stPill(r) + whyOf(r)]), 'You have not raised any requests.')}</div>`;
    if (tab === 'help') body = `<div class="cols"><div class="panel"><h2>Ask HR</h2><div class="form"><label class="f">Category<select id="hd-cat"><option>Payroll</option><option>Leave</option><option>Letters</option><option>IT access</option><option>Other</option></select></label><label class="f wide">Your question<textarea id="hd-txt"></textarea></label></div><div><button class="btn pri" data-act="hd-add">Raise ticket</button></div><p class="small muted">You can also write to hr_ind@medicount.com.</p></div>
    <div class="panel"><h2>My tickets</h2>${tblH(['Ticket', 'Category', 'Question', 'Status'], S.tix.filter(t => t.emp === k).map(t => [t.id, esc(t.cat), esc(t.txt), pill(t.st) + (t.emailStatus ? `<br><span class="small muted">HR email: ${esc(t.emailStatus)}</span>` : '') + (t.reply ? `<br><span class="small muted">HR: ${esc(t.reply)}</span>` : '')]), 'No tickets yet.')}</div></div>`;
    if (tab === 'inbox') body = `<div class="panel">${tblH(['Ticket', 'From', 'Category', 'Question', 'Status', ''], S.tix.map((t, i) => [t.id, esc(E[t.emp].name), esc(t.cat), esc(t.txt), pill(t.st) + (t.emailStatus ? `<br><span class="small muted">HR email: ${esc(t.emailStatus)}</span>` : '') + (t.reply ? `<br><span class="small muted">Reply: ${esc(t.reply)}</span>` : ''), t.st === 'Open' ? `<button class="btn sm pri" data-act="hd-reply" data-i="${i}">Reply and resolve</button>` : '']), 'No tickets.')}</div>`;
    return `<div class="head"><div><h1>Requests and helpdesk</h1><p>Everything you have raised, in one place</p></div></div>${tabsH('requests', tabs, tab)}${body}`;
};

VIEWS.assets = () => {
    const hr = S.role === 'hr', keys = hr ? allEmp() : [me()];
    const rows = []; keys.forEach(k => ASSETS[k].forEach((a, i) => rows.push([...(hr ? [esc(E[k].name)] : []), '<b>' + esc(a.k) + '</b>', esc(a.m), esc(a.sn), a.tag, fmt(a.issued), fmt(a.war), `<span class="chip ${/expired|Returned/.test(a.st) ? 'warn' : 'good'}">${a.st}</span>`,  ...(hr ? [/^Returned/.test(a.st) ? '' : `<button class="btn sm" data-act="asset-ret" data-e="${k}" data-i="${i}">Mark returned</button>`] : [])])));
    return `<div class="head"><div><h1>${hr ? 'Asset register' : 'My assets'}</h1><p>${hr ? 'Every company asset issued, by employee' : 'Laptop pass and other company items issued to you'}</p></div></div>
  <div class="panel">${tblH([...(hr ? ['Employee'] : []), 'Asset', 'Model', 'Serial no.', 'Asset tag', 'Issued', 'Warranty until', 'Status', ...(hr ? [''] : [])], rows, 'No assets issued yet.')}${hr ? '' : '<div><button class="btn" data-act="asset-report">Report damage or loss</button></div>'}</div>
  ${hr ? `<div class="panel"><h2>Issue an asset</h2><div class="form">${empSel('ai-emp', '', PP.firstEmp(), allEmp())}<label class="f">Item<select id="ai-item"><option>Laptop</option><option>Headset</option><option>Monitor</option><option>Access card</option></select></label><label class="f">Model<input id="ai-model" placeholder="Make and model"></label><label class="f">Serial no.<input id="ai-sn"></label><label class="f">Warranty until<input id="ai-war" type="date" value="${PP.rel('2029-11-12')}"></label></div><div><button class="btn pri" data-act="asset-issue">Issue asset</button></div></div>` : ''}
  <div class="rule">One record per item, so there is no separate asset tracker. The same list feeds onboarding and the asset confirmation step when someone leaves.</div>`;
};

const exCur = () => S.exits[Math.min(S.tab.exIdx || 0, S.exits.length - 1)];
VIEWS.exits = () => {
    if (S.role === 'emp') {
        const k = me(), x = S.exits.find(x => x.emp === k);
        return `<div class="head"><div><h1>Resignation</h1><p>Notice period: ${S.cfg.notice} days</p></div></div>${x ? `<div class="panel"><h2>Your resignation</h2><dl class="kv"><dt>Submitted</dt><dd>${fmt(x.resigned)}</dd><dt>Last day per notice period</dt><dd>${fmt(x.lwdNotice)}</dd><dt>Approved last day</dt><dd>${x.lwd ? fmt(x.lwd) : 'Awaiting your manager'}</dd><dt>Status</dt><dd>${chip(x.st)}</dd></dl>
      ${tblH(['Clearance', 'Status'], Object.keys(x.clear).map(d => [d, pill(x.clear[d] ? 'Cleared' : 'Pending')]).concat([['Assets returned', pill(x.assets ? 'Returned' : 'Pending')]]))}${x.st === 'Pending acceptance' ? '<div><button class="btn" data-act="ex-withdraw">Withdraw resignation</button></div>' : ''}</div>` :
            `<div class="panel"><h2>Submit resignation</h2><div class="form"><label class="f">Requested last working day<input id="rs-lwd" type="date" value="${addD(TODAY, S.cfg.notice)}"></label><label class="f">Reason for leaving<select id="rs-why"><option>Better opportunity</option><option>Higher studies</option><option>Relocation</option><option>Personal</option><option>Other</option></select></label><label class="f wide">Comments<textarea id="rs-note"></textarea></label></div><div><button class="btn pri" data-act="ex-resign">Submit resignation</button></div><p class="small muted">This goes to your reporting manager and HR, and opens the clearance checklist.</p></div>`}`
    }
    const eligible = scopeEmp().filter(k => E[k] && !S.exits.some(x => x.emp === k) && !['inactive', 'separated'].includes(String(E[k].employmentStatus || '').toLowerCase()));
    const initiate = `<div class="panel"><h2>Start an employee exit</h2>${eligible.length ? `<div class="form"><label class="f">Employee<select id="ex-start-emp">${eligible.map(k => `<option value="${esc(k)}">${esc(nm(k))}</option>`).join('')}</select></label><label class="f">Exit type<select id="ex-start-type"><option>Involuntary</option><option>Voluntary</option></select></label><label class="f wide">Reason<textarea id="ex-start-why" required></textarea></label></div><div><button class="btn pri" data-act="ex-start">Start exit</button></div>` : '<p class="muted">There are no eligible employees in your scope without an existing exit record.</p>'}<p class="small muted">Employees can also submit a resignation from Self-service. New exits are saved as pending acceptance and appear in this board.</p></div>`;
    const tab = S.tab.exit || 'accept', x = exCur(), tabs = [['accept', 'Resignations'], ['clear', 'Clearance'], ['asset', 'Asset confirmation'], ['quest', 'Manager exit questionnaire']];
    if (!x) return `<div class="head"><div><h1>Exits</h1></div></div>${initiate}<div class="panel"><p class="muted">No exits are on record yet.</p></div>`;
    const e = E[x.emp]; let body;
    if (tab === 'accept') body = tblH(['Employee', 'Resigned', 'Last day per notice', 'Approved last day', 'Initiated by', 'Status', ''], S.exits.map((y, i) => [nm(y.emp), fmt(y.resigned), fmt(y.lwdNotice), y.lwd ? fmt(y.lwd) : `<input id="ex-lwd-${i}" type="date" value="${y.lwdNotice}" aria-label="Approved last day">`, y.by, chip(y.st), (y.lwd ? '' : `<button class="btn pri sm" data-act="ex-accept" data-i="${i}">Accept</button> `) + `<button class="btn sm" data-act="ex-sel" data-i="${i}">${S.exits.indexOf(x) === i ? 'Selected' : 'Select'}</button>`])) + `<p class="small muted">Select a row, then use the other tabs to complete that exit.</p>`;
    if (tab === 'clear') body = `<p>Each department signs off before the final settlement.</p>${Object.keys(x.clear).map(d => `<label class="row"><input type="checkbox" id="ex-c-${d}" data-act="ex-clear" data-d="${d}" ${x.clear[d] ? 'checked' : ''}> ${d} clearance ${pill(x.clear[d] ? 'Cleared' : 'Pending')}</label>`).join('')}`;
    if (tab === 'asset') body = tblH(['Asset', 'Serial no.', 'Asset tag', 'Returned'], ASSETS[x.emp].map(a => [esc(a.k + ' · ' + a.m), esc(a.sn), a.tag, pill(x.assets ? 'Returned' : 'Pending')]), 'No assets were issued.') + (x.assets ? '' : '<div><button class="btn pri" data-act="ex-asset">Confirm all assets returned</button></div>');
    if (tab === 'quest') body = x.q ? `<p>${pill('Completed')} Rehire eligibility recorded as <b>${esc(x.q)}</b>.</p>` :
        `<p class="muted">Filled by the reporting manager once the employee exits.</p>${EXQ.map((g, i) => `<h3>${i + 1}. ${g[0]}</h3><div class="yn">${g[1].map((o, j) => `<fieldset><legend>${o}</legend><div class="row"><label><input type="radio" name="q${i}${j}" id="q${i}${j}y" checked> Yes</label><label><input type="radio" name="q${i}${j}" id="q${i}${j}n"> No</label></div></fieldset>`).join('')}</div>`).join('')}
    <label class="f">8. Additional inputs<textarea id="ex-add"></textarea></label><label class="f" style="max-width:320px">Eligible for rehire?<select id="ex-rehire"><option>Yes</option><option>No, do not rehire</option></select></label><div><button class="btn pri" data-act="ex-quest">Submit questionnaire</button></div>`;
    return `<div class="head"><div><h1>Exits</h1><p>Working on: ${esc(e.name)} (${e.id}) · ${chip(x.st)}</p></div></div>${initiate}${tabsH('exit', tabs, tab)}<div class="panel">${body}</div>`;
};

VIEWS.reports = () => {
    const hr = S.role === 'hr', ks = scopeEmp(), tab = S.tab.reports === 'train' ? 'people' : (S.tab.reports || 'people'), tabs = [['people', 'Headcount'], ['att', 'Attendance'], ['leave', 'Leave'], ['perf', 'Performance']]; if (hr) tabs.push(['cost', 'Payroll cost']);
    const cnt = (arr, f) => { const o = {}; arr.forEach(x => { const v = f(x); o[v] = (o[v] || 0) + 1 }); return Object.entries(o) };
    let body;
    if (tab === 'people') body = `<div class="cols"><div class="panel"><h2>By status</h2>${barsH(cnt(ks, empStatus))}</div><div class="panel"><h2>By designation</h2>${barsH(cnt(ks, e => E[e].title))}</div><div class="panel"><h2>By work mode</h2>${barsH(cnt(ks, e => S.shift[e].wfh ? 'Work from home' : 'Work from office'))}</div></div>`;
    if (tab === 'att') {
        const currentMonth = TODAY.slice(0, 7);
        const requestedMonth = /^\d{4}-\d{2}$/.test(S.tab.attMonth || '') ? S.tab.attMonth : currentMonth;
        const reportMonth = requestedMonth > currentMonth ? currentMonth : requestedMonth;
        const [year, month] = reportMonth.split('-').map(Number);
        const periodStart = reportMonth + '-01';
        const periodEnd = reportMonth === TODAY.slice(0, 7) ? TODAY : `${reportMonth}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
        const rows = ks.map(e => {
            const v = Object.entries(S.ts[e]).filter(([date]) => date >= periodStart && date <= periodEnd).map(([, day]) => day);
            const entered = v.filter(day => Number(day.h) > 0), office = entered.filter(day => Number(day.sw) > 0);
            return [nm(e), entered.length, v.filter(day => day.st === 'approved').length, v.filter(day => day.st === 'submitted').length, v.filter(day => /^lwp/.test(day.st)).length, office.length ? hm(office.reduce((sum, day) => sum + Number(day.sw), 0) / office.length) : '—'];
        });
        body = `<div class="panel"><div class="head"><div><h2>Attendance report</h2><p>Period: ${fmt(periodStart)} – ${fmt(periodEnd)}</p></div><label class="f">Report month<input id="report-att-month" type="month" value="${reportMonth}" max="${TODAY.slice(0, 7)}"></label></div>${tblH(['Employee', 'Days entered#', 'Approved#', 'Awaiting approval#', 'LWP days#', 'Avg office hours#'], rows)}</div>`;
    }
    if (tab === 'leave') body = `<div class="cols"><div class="panel"><h2>Days used this year, by type</h2>${barsH(['AL', 'CO', 'RH', 'NH'].map(t => [S.bal[allEmp()[0]][t].name, ks.reduce((a, e) => a + S.bal[e][t].used, 0)]))}</div><div class="panel"><h2>Balances</h2>${tblH(['Employee', 'Annual#', 'Comp-off#', 'RH#', 'NH#'], ks.map(e => [esc(E[e].name), ...['AL', 'CO', 'RH', 'NH'].map(t => S.bal[e][t].avail.toFixed(1))]))}</div></div>`;
    if (tab === 'perf') body = `<div class="panel"><h2>Average final score by quarter</h2>${barsH(QS.map(q => { const d = TEAM.filter(e => S.perf[e][q].stage >= 5), s = d.length ? d.reduce((a, e) => a + avg(S.perf[e][q].goals), 0) / d.length : 0; return [q + ' (' + d.length + ' reviews completed)', s, s ? s.toFixed(1) : '—'] }))}</div>`;
    if (tab === 'cost') body = `<div class="panel"><h2>Net payout by month</h2>${barsH(Object.keys(MON).map(m => { const t = allEmp().reduce((a, e) => a + payOf(e, m).net, 0); return [MON[m].n + ' · ' + (S.runs[m] || 'Not run'), t, inr(t)] }))}<p class="small muted">Visible to HR only.</p></div>`;
    return `<div class="head"><div><h1>Reports</h1><p>${hr ? 'All employees' : 'Your team'} · every figure is calculated from the records in this prototype</p></div></div>${tabsH('reports', tabs, tab)}${body}`;
};

VIEWS.admin = () => {
    const tab = S.tab.admin || 'rules', c = S.cfg;
    let body;
    if (tab === 'rules') body = `<div class="panel"><h2>Company and rules</h2><dl class="kv"><dt>Company</dt><dd>Medicount Management Private Limited</dd><dt>Office</dt><dd>Workafella, TVH Agnitio Park, Perungudi, Chennai 600096</dd><dt>Work week</dt><dd>Monday to Friday</dd><dt>Shift window</dt><dd>${S.shift[me()].start}–${S.shift[me()].end} IST (${easternShiftWindow(S.shift[me()].start, S.shift[me()].end, TODAY)})</dd></dl>
    <div class="form"><label class="f">Days allowed to enter attendance before LWP<input id="cf-grace" type="number" min="1" max="10" value="${c.grace}"></label><label class="f">Standard hours per day<input id="cf-std" type="number" min="1" max="12" step="0.5" value="${c.std}"></label><label class="f">Notice period (days)<input id="cf-notice" type="number" min="0" value="${c.notice}"></label></div>
    <label class="row"><input type="checkbox" id="cf-pf" ${c.pf ? 'checked' : ''}> Deduct Provident Fund (12% of basic). Leave off until the company registers for PF.</label>
    <div><button class="btn pri" data-act="cf-save">Save rules</button></div></div>`;
    if (tab === 'hol') body = `<div class="panel"><h2>Holiday calendar</h2>${tblH(['Date', 'Holiday', 'Type', ''], Object.keys(HOLIDAYS).sort().map(d => [fmt(d), esc(HOLIDAYS[d].n), `<span class="chip info">${HOLIDAYS[d].cal}</span>`, `<button class="btn sm" data-act="hol-del" data-d="${d}">Remove</button>`]))}
    <div class="form"><label class="f">Date<input id="ho-d" type="date" value="${PP.rel('2027-04-14')}"></label><label class="f">Holiday name<input id="ho-n" placeholder="e.g. Tamil New Year"></label><label class="f">Type<select id="ho-t"><option value="CH">CH · company holiday (office closed)</option><option value="NH">NH · national holiday (apply to take)</option></select></label></div><div><button class="btn pri" data-act="hol-add">Add holiday</button></div></div>`;
    if (tab === 'roles') body = `<div class="panel">${tblH(['Role', 'Scope'], [['Super Admin', 'Entire system'], ['HR Admin / HR Manager', 'HR lifecycle; payroll only with explicit permission'], ['Department Manager', 'Reporting hierarchy'], ['Team Lead / Supervisor', 'Assigned team; input and recommendations'], ['Employee', 'Self-service']])}</div>`;
    if (tab === 'log') body = `<div class="panel">${tblH(['When', 'Who', 'Action'], S.log.map(l => [l.t, esc(l.who), esc(l.m)]))}<p class="small muted">Every submission, approval and configuration change in this session is recorded here.</p></div>`;
    return `<div class="head"><div><h1>Administration</h1><p>Rules that drive the rest of the portal</p></div></div>${tabsH('admin', [['rules', 'Company and rules'], ['hol', 'Holiday calendar'], ['roles', 'Roles and access'], ['log', 'Audit log']], tab)}${body}`;
};

VIEWS.scope = () => {
    const rows = [['Dashboard', 'Dashboard', 'Role-specific counts that link straight to the work; announcements; CH/NH holidays'], ['Employee Management', 'Employees', 'Searchable directory, open any profile (HR), probation confirmation, reporting structure, add employee'], ['Employee Onboarding', 'Onboarding', 'Employee uploads documents; HR verifies or rejects with a reason; five-step tracker per joiner'], ['Background Verification', 'Background verification, Onboarding', 'Six checks per person; HR updates each; employee and supervisor see status'], ['Attendance Management', 'Attendance', 'Weekly timesheet, grace-day rule, automatic LWP, reversal request, office access hours'], ['WFH / WFO Management', 'WFH / WFO', 'Request with type, dates and reason; team work-mode view'], ['Leave Management', 'Leave', 'Balances, calendar, apply including NH, half day, approval updates balance'], ['Shift & Roster Management', 'Shift roster', 'Assign shift, week offs and work mode per person; allowance counts'], ['Payroll Management', 'Payroll, Payslips', 'Run calculated from attendance (LOP), joining-date proration, PF switch, finalize and release payslips'], ['Performance Management', 'Performance', 'Manager sets goals; self-assessment; scoring; calibration; bonus slab'], ['Employee Engagement', 'Engagement', 'Announcements, pulse survey with results, recognition wall, private grievance line'], ['Claims & Reimbursements', 'Claims', 'Bill required; goes to the manager\'s approval queue; status returns to the employee'], ['Asset Management', 'Assets', 'Laptop pass; HR issues and takes back assets; feeds onboarding and exits'], ['Approvals Center', 'Approvals center', 'Timesheets and requests; bulk approve; refer back with a required reason'], ['Policies & Documents', 'Policies', 'Library, employee acknowledgement, HR tracker, publish new version'], ['Exit & Offboarding', 'Resignation, Exits', 'Employee resigns; accept; clearance; asset confirmation; exit questionnaire; rehire flag'], ['Reports & Analytics', 'Reports', 'Headcount, attendance, leave, performance, payroll cost, all calculated live'], ['Employee Self-Service', 'My profile, Requests and helpdesk', 'Edit details with HR approval, letters, all own requests, helpdesk tickets'], ['Administration & Configuration', 'Administration', 'Attendance and notice rules, PF switch, holiday calendar, roles, audit log']];
    const open = ['Leave types and yearly entitlements, including how many NH days each person may take, to match the Employee Handbook', 'Whether company holidays (CH) follow the US calendar, and which Indian holidays count as NH', 'Standard hours per day and the number of days allowed before LWP (both editable in Administration)', 'Salary components, to match Annexure A of the appointment letters; income tax is not calculated here', 'Whether door-swipe data is available from the Perungudi office to feed office access hours', 'Score-to-bonus slabs and how they line up with the bonus Levels', 'Notice period, probation length and clearance departments', 'Whether to connect this to the Supabase joining form when it becomes a live system'];
    return `<div class="head"><div><h1>Module map</h1><p>Your 20 modules, where each one lives, and what works in this prototype</p></div></div>
  <div class="panel">${tblH(['#', 'Module', 'Where in the portal', 'What works now'], rows.map((r, i) => [i + 1, '<b>' + r[0] + '</b>', r[1], esc(r[2])]))}</div>
  <div class="panel"><h2>Decisions needed before this becomes a live system</h2><ol style="margin:0;padding-left:20px">${open.map(o => `<li>${o}</li>`).join('')}</ol></div>
  <div class="panel"><h2>What the prototype does not do</h2><p>It holds no real employee data, sends no emails, has no logins and forgets everything on reload. Personal details on profiles are one shared sample. Figures such as salaries, balances and holiday dates are placeholders.</p></div>`;
};

/* ================= actions ================= */
Object.assign(ACT, {
    'pe-open': d => { S.viewEmp = d.e; S.tab.profile = 'personal'; location.hash = 'profile' },
    'pe-confirm': d => { S.confirmed[d.e] = true; log('Confirmed employment of ' + E[d.e].name); toast(E[d.e].name + ' confirmed. Status is now Active.'); render() },
    'pe-edit': d =>
    {
        S.tab.people = 'add';
        S.tab.editEmployee = d.e; render();
        const profile = E[d.e], fields = { id: 'id', name: 'name', email: 'email', countryCode: 'country', phone: 'phone', title: 'title', department: 'department', employeeType: 'type', workLocation: 'location', employmentStatus: 'status', mgr: 'mgr', doj: 'doj' };
        for (const [k, f] of Object.entries(fields))
        {
            if (profile[k]) $('#ne-' + f).value = profile[k];
        }
        $('#ne-doj').value = fmt(profile.doj);
        $('#ne-doj-picker').value = profile.doj;
        const b = document.querySelector('[data-act=pe-add]');
        if (b) b.textContent = 'Save employee details';
    },
    'pe-add': () => {
        const fields = { id: 'id', name: 'name', email: 'email', countryCode: 'country', phone: 'phone', title: 'title', department: 'department', employeeType: 'type', workLocation: 'location', employmentStatus: 'status', mgr: 'mgr', doj: 'doj' },
            profile = {};
        for (const [k, f] of Object.entries(fields))
        {
            profile[k] = $('#ne-' + f).value.trim();
            if (!profile[k]) return PP.toast('Complete all required employee fields.');
        }
        const joiningDate = parseUsDate(profile.doj);
        if (!joiningDate) return PP.toast('Enter a valid Date of Joining in MM-dd-yyyy format.');
        profile.doj = joiningDate;
        if (profile.name.split(/\s+/).length < 2 || !$('#ne-email').checkValidity() || !/^\+[1-9][0-9]{0,3}$/.test(profile.countryCode) || !/^\d{6,14}$/.test(profile.phone)) return PP.toast('Check full name, email and phone number.');
        if (allEmp().some(k => k !== S.tab.editEmployee && (E[k].id.toLowerCase() === profile.id.toLowerCase() || E[k].email?.toLowerCase() === profile.email.toLowerCase()))) return PP.toast('Employee ID or email already exists.');
        const editing = S.tab.editEmployee, k = editing || PP.newKey(); E[k] = editing ? { ...E[k], ...profile } : profile; if (!editing) { seedEmp(k, false); S.sal[k] = 0; } delete S.tab.editEmployee; S.tab.people = 'dir'; render(); PP.toast('Saving employee profile…');
    },
    'doc-ok': d => { const k = S.tab.obEmp || PP.firstEmp(), x = S.docs[k][+d.i]; x.st = 'Verified'; x.why = ''; log('Verified ' + x.n + ' for ' + E[k].name); toast(x.n + ' approved.'); render() },
    'doc-rej': d => { dlg(`<h2>Reject document</h2><label class="f">Reason (required)<textarea id="dr-why" placeholder="Tell the employee what to upload again"></textarea></label><div class="row"><button class="btn pri" data-act="doc-rej-send" data-i="${d.i}">Reject</button><button class="btn" data-act="close">Cancel</button></div>`) },
    'doc-rej-send': d => { const w = $('#dr-why').value.trim(); if (!w) return toast('Enter a reason before rejecting.'); const k = S.tab.obEmp || PP.firstEmp(), x = S.docs[k][+d.i]; x.st = 'Rejected'; x.why = w; $('#dlg').close(); log('Rejected ' + x.n + ' for ' + E[k].name + ' · ' + w); toast('Sent back to the employee.'); render() },
    'pay-final': () => { const m = S.tab.payMon || '2026-11'; S.runs[m] = 'Released'; log('Finalized and released ' + MON[m].n + ' payroll run'); toast(MON[m].n + ' payslips released to employees.'); render() },
    'an-add': () => { const t = $('#an-t').value.trim(), b = $('#an-b').value.trim(); if (!t || !b) return toast('Enter a title and a message.'); S.ann.unshift({ on: TODAY, t, b }); log('Posted announcement: ' + t); toast('Announcement posted.'); render() },
    'sv-send': () => { S.survey.r[me()] = +$('#sv-val').value; toast('Thank you. Your answer is recorded.'); render() },
    'ku-add': () => { const m = $('#ku-m').value.trim(); if (!m) return toast('Say what they did.'); S.kudos.unshift({ from: me(), to: $('#ku-to').value, m, on: TODAY }); toast('Recognition posted.'); render() },
    'gr-add': () => { const t = $('#gr-txt').value.trim(); if (!t) return toast('Enter the details.'); S.griev.unshift({ emp: me(), type: $('#gr-type').value.split(' (')[0], txt: t, st: 'Open' }); toast('Sent to HR. Only HR can see it.'); render() },
    'gr-close': d => { S.griev[+d.i].st = 'Resolved'; log('Resolved a grievance item'); toast('Marked resolved.'); render() },
    'pol-ack': d => { S.ack[me()][d.id] = true; const p = S.pol.find(p => p.id === d.id); log('Acknowledged ' + p.n + ' ' + p.ver); toast('Acknowledgement recorded.'); render() },
    'pol-add': () => {
        const n = $('#po-n').value.trim(), v = $('#po-v').value.trim(); if (!n || !v) return toast('Enter the document name and version.'); let p = S.pol.find(p => p.n.toLowerCase() === n.toLowerCase());
        if (p) { p.ver = v; p.on = TODAY } else { p = { id: 'POL-HR-0' + (10 + S.pol.length), n, ver: v, on: TODAY }; S.pol.unshift(p) } allEmp().forEach(e => delete S.ack[e][p.id]); log('Published ' + p.n + ' ' + v); toast('Published. Everyone must acknowledge the new version.'); S.tab.policies = 'track'; render()
    },
    'hd-add': () => { const t = $('#hd-txt').value.trim(); if (!t) return toast('Type your question.'); S.tix.unshift({ id: 'HD-' + (1005 + S.tix.length), emp: me(), cat: $('#hd-cat').value, txt: t, st: 'Open', reply: '' }); log('Raised helpdesk ticket'); toast('Ticket raised with HR.'); render() },
    'hd-reply': d => dlg(`<h2>Reply to ${S.tix[+d.i].id}</h2><p class="small muted">${esc(S.tix[+d.i].txt)}</p><label class="f">Reply (required)<textarea id="hr-rep"></textarea></label><div class="row"><button class="btn pri" data-act="hd-reply-send" data-i="${d.i}">Send and resolve</button><button class="btn" data-act="close">Cancel</button></div>`),
    'hd-reply-send': d => { const w = $('#hr-rep').value.trim(); if (!w) return toast('Type a reply first.'); const t = S.tix[+d.i]; t.reply = w; t.st = 'Resolved'; $('#dlg').close(); log('Resolved helpdesk ticket ' + t.id); toast('Reply sent.'); render() },
    'asset-issue': () => {
        const k = $('#ai-emp').value, m = $('#ai-model').value.trim(), sn = $('#ai-sn').value.trim(); if (!m || !sn) return toast('Enter the model and serial number.');
        const n = Object.values(ASSETS).reduce((a, l) => a + l.length, 0); ASSETS[k].push({ k: $('#ai-item').value, m, sn, tag: 'MC-AS-0' + (101 + n), issued: fmt(TODAY), war: $('#ai-war').value ? fmt($('#ai-war').value) : '—', st: 'In use' }); log('Issued ' + $('#ai-item').value + ' ' + sn + ' to ' + E[k].name); toast('Asset issued to ' + E[k].name + '.'); render()
    },
    'asset-ret': d => { const a = ASSETS[d.e][+d.i]; a.st = 'Returned · in stock'; log('Took back ' + a.k + ' ' + a.sn + ' from ' + E[d.e].name); toast('Marked returned.'); render() },
    'asset-report': () => { S.tix.unshift({ id: 'HD-' + (1005 + S.tix.length), emp: me(), cat: 'Asset damage or loss', txt: 'Reported from My assets. HR to follow up.', st: 'Open', reply: '' }); log('Reported asset damage or loss'); toast('Reported to HR. See Requests and helpdesk.'); render() },
    claim: () => {
        if (!+$('#cl-amt').value) return toast('Enter the claim amount.'); if (!$('#cl-file').files.length) return toast('Attach the bill. A claim cannot be submitted without it.'); if (!$('#cl-ok').checked) return toast('Tick the confirmation first.');
        const id = 'CL-' + (2600 + S.claims.length), cat = $('#cl-cat').value, amt = +$('#cl-amt').value; S.claims.unshift({ id, emp: me(), cat, amt, on: fmt(TODAY), st: 'Pending' }); addReq('claim', cat + ' · ' + inr(amt), $('#cl-why').value.trim() || 'Bill attached', { cid: id }); toast('Claim sent to your manager.'); render()
    },
    holreq: () => { addReq('holiday', 'Holiday worked · Thanksgiving Day, Thu 26 Nov', 'CH · Worked full shift', {}); toast('Holiday worked entry submitted.'); render() },
    'cf-save': () => { S.cfg = { grace: +$('#cf-grace').value || 3, std: +$('#cf-std').value || 9, notice: +$('#cf-notice').value || 0, pf: $('#cf-pf').checked }; log('Updated rules: ' + S.cfg.grace + ' grace days, ' + S.cfg.std + ' hours, notice ' + S.cfg.notice + ' days, PF ' + (S.cfg.pf ? 'on' : 'off')); toast('Rules saved.'); render() },
    'hol-add': () => { const d = $('#ho-d').value, n = $('#ho-n').value.trim(); if (!d || !n) return toast('Enter the date and holiday name.'); HOLIDAYS[d] = { n, cal: $('#ho-t').value }; log('Added holiday: ' + n); toast('Holiday added.'); render() },
    'hol-del': d => { log('Removed holiday: ' + HOLIDAYS[d.d].n); delete HOLIDAYS[d.d]; render() },
    'ex-resign': () => { const k = me(); S.exits.push({ emp: k, resigned: TODAY, lwdNotice: addD(TODAY, S.cfg.notice), lwd: '', type: 'Voluntary', by: 'Employee', st: 'Pending acceptance', clear: { IT: false, Finance: false, HR: false, Admin: false }, assets: false, q: null, why: $('#rs-why').value }); log('Submitted resignation'); toast('Resignation sent to your manager and HR.'); render() },
    'ex-start': () => { const k = $('#ex-start-emp').value, e = E[k], why = $('#ex-start-why').value.trim(); if (!e || !scopeEmp().includes(k) || S.exits.some(x => x.emp === k) || ['inactive', 'separated'].includes(String(e.employmentStatus || '').toLowerCase())) return toast('Select an eligible employee in your scope.'); if (!why) return toast('Enter a reason for the exit.'); S.exits.push({ emp: k, resigned: TODAY, lwdNotice: addD(TODAY, S.cfg.notice), lwd: '', type: $('#ex-start-type').value, by: S.role === 'hr' ? 'HR' : 'Manager', st: 'Pending acceptance', clear: { IT: false, Finance: false, HR: false, Admin: false }, assets: false, q: null, why }); log('Initiated exit for ' + e.name); toast('Exit started and added to the board.'); render() },
    'ex-withdraw': () => { S.exits = S.exits.filter(x => x.emp !== me()); log('Withdrew resignation'); toast('Resignation withdrawn.'); render() },
    'ex-sel': d => { S.tab.exIdx = +d.i; render() },
    'ex-accept': d => { const x = S.exits[+d.i]; x.lwd = $('#ex-lwd-' + d.i).value || x.lwdNotice; x.st = 'Accepted'; S.tab.exIdx = +d.i; log('Accepted resignation of ' + E[x.emp].name); toast('Resignation accepted.'); render() },
    'ex-clear': (d, el) => { exCur().clear[d.d] = el.checked; log((el.checked ? 'Cleared ' : 'Reopened ') + d.d + ' clearance for ' + E[exCur().emp].name); render() },
    'ex-asset': () => { exCur().assets = true; log('Confirmed assets returned by ' + E[exCur().emp].name); toast('Assets confirmed as returned.'); render() },
    'ex-quest': () => { const x = exCur(); x.q = $('#ex-rehire').value; x.st = 'Exit complete'; log('Completed exit questionnaire for ' + E[x.emp].name); toast('Questionnaire submitted.'); render() }
});
document.addEventListener('click', e => {
    if (e.target.closest('#ne-doj-calendar')) {
        const picker = $('#ne-doj-picker');
        if (typeof picker.showPicker === 'function') picker.showPicker();
        else picker.click();
    }
});
document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'ne-doj-picker' && t.value) { $('#ne-doj').value = fmt(t.value); return }
    if (t.id === 'report-att-month') { S.tab.attMonth = t.value; render(); return }
    if (t.classList.contains('doc-up') && t.files.length) { const d = S.docs[me()][+t.dataset.doc]; d.st = 'Uploaded'; d.why = ''; log('Uploaded document: ' + d.n); toast(d.n + ' uploaded. HR will verify it.'); render(); return }
    if (t.classList.contains('bg-sel')) { const k = S.tab.bgEmp || PP.firstEmp(); S.bgv[k][t.dataset.c] = t.value; log('BGV ' + t.dataset.c + ' for ' + E[k].name + ' set to ' + t.value); render(); return }
    if (t.dataset.set) { S.tab[t.dataset.set] = t.value; render() }
});
document.addEventListener('input', e => {
    const target = e.target;
    if (target.id === 'ne-doj') {
        const digitPosition = target.value.slice(0, target.selectionStart).replace(/\D/g, '').length;
        target.value = formatUsDateInput(target.value);
        let position = 0, digits = 0;
        while (position < target.value.length && digits < digitPosition) { if (/\d/.test(target.value[position])) digits++; position++; }
        if (target.value[position] === '-') position++;
        target.setSelectionRange(position, position);
        return;
    }
    if (target.id === 'pe-q') { S.tab.peq = target.value; $('#pe-rows').innerHTML = peRows() }
});

;

/* ================= design-canvas screens with live data ================= */
const IC = { home: '<path d="M3 3h6v7H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 12h6v5H3z"/>', approvals: '<path d="M4 10l4 4 8-9"/>', profile: '<circle cx="10" cy="7" r="3"/><path d="M4 17c0-3 3-5 6-5s6 2 6 5"/>', people: '<circle cx="7" cy="7" r="2.5"/><circle cx="14" cy="8" r="2"/><path d="M2 17c0-3 2-5 5-5s5 2 5 5M13 12c3 0 5 2 5 5"/>', onboard: '<path d="M4 3h9l3 3v11H4zM7 9h6M7 13h6"/>', bgv: '<path d="M10 2l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V5z"/>', attendance: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/>', wfh: '<path d="M3 10l7-6 7 6v7H3z"/>', office: '<path d="M4 17V4h12v13M2 17h16M7 7h2M11 7h2M7 10h2M11 10h2M8 17v-3h4v3"/>', leave: '<rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2v4M13 2v4"/>', shifts: '<rect x="3" y="4" width="14" height="13" rx="2"/><path d="M7 9h2M11 9h2M7 13h2"/>', pay: '<rect x="2" y="5" width="16" height="11" rx="2"/><circle cx="10" cy="10.5" r="2"/>', performance: '<path d="M3 17V9M8 17V4M13 17v-6M18 17V7"/>', learn: '<path d="M2 7l8-4 8 4-8 4zM5 9v4c2 2 8 2 10 0V9"/>', claims: '<path d="M5 2h10v16l-2.5-2-2.5 2-2.5-2L5 18zM8 7h4M8 11h4"/>', assets: '<rect x="3" y="4" width="14" height="9" rx="1"/><path d="M1 16h18"/>', policies: '<path d="M4 3h10a2 2 0 012 2v12H6a2 2 0 01-2-2zM8 7h5"/>', engage: '<path d="M3 4h14v10H9l-4 3v-3H3z"/>', requests: '<path d="M3 11l2-7h10l2 7v5H3zM3 11h4l1 2h4l1-2h4"/>', exits: '<path d="M8 3H4v14h4M12 6l4 4-4 4M16 10H8"/>', reports: '<circle cx="10" cy="10" r="7"/><path d="M10 3v7h7"/>', admin: '<circle cx="10" cy="10" r="3"/><path d="M10 2v3M10 15v3M2 10h3M15 10h3"/>', scope: '<path d="M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z"/>', search: '<circle cx="9" cy="9" r="6"/><path d="M14 14l4 4"/>' };
const ico = (k, s) => `<svg width="${s || 18}" height="${s || 18}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${IC[k] || ''}</svg>`;
const AVC = ['#e5a2ad', '#96c93d', '#dbe245', '#5bc1a5', '#b91c36'];
const av = k => `<span class="av" style="background:${AVC[Object.keys(E).indexOf(k) % 5]}">${esc(E[k].name.split(' ').map(w => w[0]).slice(0, 2).join(''))}</span>`;
const ring = (pct, s, label) => `<svg width="${s}" height="${s}" viewBox="0 0 52 52" fill="none" stroke-width="7" role="img" aria-label="${label}"><circle cx="26" cy="26" r="20" stroke="#e6eaed"/>${pct > 0 ? `<circle cx="26" cy="26" r="20" stroke="#b91c36" stroke-linecap="round" stroke-dasharray="${(Math.min(100, pct) / 100 * 125.7).toFixed(1)} 125.7" transform="rotate(-90 26 26)"/>` : ''}</svg>`;
const CHEV = '<img class="hero-art" src="graphics/inaivo-dashboard.svg" alt="" width="960" height="540" aria-hidden="true">';
const kpi = (icon, color, val, label, href, extra) => `<a class="kpi" href="#${href}"><span class="ic" style="background:${color}">${ico(icon, 20)}</span><span class="rw"><b>${val}</b>${extra || ''}</span><span class="l">${label}</span></a>`;
const weekHrs = k => week(PP.week0()).reduce((a, d) => { const x = S.ts[k][d]; return a + (x && !/^lwp/.test(x.st) && +x.h ? +x.h : 0) }, 0);
function lastDays() { const out = []; let d = TODAY; while (out.length < 5) { if (![0, 6].includes(dow(d)) && !(HOLIDAYS[d] && HOLIDAYS[d].cal === 'CH')) out.unshift(d); d = addD(d, -1) } return out }
function donut(groups, total) {
    let off = 0; const C = 251.33, cols = ['#99182c', '#96c93d', '#dbe245', '#5d6770', '#e5a2ad', '#5bc1a5'];
    return `<div class="donut"><svg width="120" height="120" viewBox="0 0 120 120" fill="none" stroke-width="18" role="img" aria-label="${total} people: ${groups.map(g => g[1] + ' ' + esc(g[0])).join(', ')}">${groups.map(([l, n], i) => { const len = n / total * C, s = `<circle cx="60" cy="60" r="40" stroke="${cols[i % 6]}" stroke-dasharray="${Math.max(0, len - 2).toFixed(1)} ${C}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 60 60)"/>`; off += len; return s }).join('')}<text x="60" y="68" text-anchor="middle" fill="#2a3238" font-family="Nunito, sans-serif" font-weight="800" font-size="26">${total}</text></svg>
  <div class="lg">${groups.map(([l, n], i) => `<span><i style="background:${cols[i % 6]}"></i>${esc(l)} · ${n}</span>`).join('')}</div></div>`
}
const holRows = n => Object.keys(HOLIDAYS).filter(d => d >= TODAY).sort().slice(0, n).map(d => { const [month, day] = fmt(d).split('-'); return `<div class="hrow"><div class="dt"><small>${month}</small><b>${day}</b></div><span style="flex:1">${esc(HOLIDAYS[d].n)}</span>${pill(HOLIDAYS[d].cal === 'CH' ? 'Approved' : 'Pending').replace(/>[^<]+</, '>' + HOLIDAYS[d].cal + '<')}</div>` }).join('');
const annCard = () => { const a = S.ann[0]; if (!a) return ''; return `<div class="ann"><span class="small" style="letter-spacing:.1em;text-transform:uppercase">Announcement</span><h2>${esc(a.t)}</h2><p>${esc(a.b)}</p><a href="#engage">Read all announcements</a></div>` };

renderNav = function () {
    const n = queue().length + tsQueue().length;
    $('#nav').innerHTML = NAV.filter(x => !x[2] || x[2].includes(S.role)).map(([k, l]) => k === 'sep' ? `<div class="sep">${l}</div>` : `<a href="#${k}" ${S.view === k ? 'aria-current="page"' : ''}><span class="nl">${ico(k)}${l}</span>${k === 'approvals' && n ? `<span class="count">${n}</span>` : ''}</a>`).join('');
    document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === S.role));
    const p = E[me()];
    $('#who').innerHTML = `<b>${esc(p.name)}</b>${esc(p.title)}`;
};
(function () {
    const s = document.createElement('label'); s.className = 'search'; s.innerHTML = ico('search') + '<input id="gsearch" type="search" placeholder="Search the portal" aria-label="Search modules and employees">';
    const bar = document.querySelector('.top-in'); bar.insertBefore(s, bar.querySelector('.grow'));
    s.querySelector('input').addEventListener('keydown', e => {
        if (e.key !== 'Enter') return; const q = e.target.value.trim().toLowerCase(); if (!q) return;
        const m = NAV.find(x => x[0] !== 'sep' && (!x[2] || x[2].includes(S.role)) && x[1].toLowerCase().includes(q));
        if (m) { e.target.value = ''; location.hash = m[0]; return }
        if (S.role !== 'emp' && scopeEmp().some(k => (E[k].name + E[k].id + E[k].title).toLowerCase().includes(q))) { S.tab.people = 'dir'; S.tab.peq = e.target.value.trim(); e.target.value = ''; if (S.view === 'people') render(); else location.hash = 'people'; return }
        toast('Nothing matches "' + e.target.value.trim() + '".')
    })
})();

VIEWS.home = () => {
    const k = me(), p = E[k], r = S.role, lead = r !== 'emp', ks = scopeEmp(), lwp = Object.values(S.ts[k]).some(d => d.st === 'lwp');
    const q = queue(), tq = tsQueue(), docsUp = r === 'hr' ? allEmp().reduce((a, e) => a + S.docs[e].filter(d => d.st === 'Uploaded').length, 0) : 0;
    const need = lead ? q.length + tq.length + docsUp : myReqs(k).filter(x => x.st === 'Referred back').length + (lwp ? 1 : 0);
    const hrs = weekHrs(k), std = S.cfg.std * 5;
    let stats, kp;
    if (r === 'hr') {
        const all = allEmp();
        stats = [[all.filter(e => empStatus(e) !== 'Exited').length, 'Headcount'], [all.filter(e => empStatus(e) === 'Probation').length, 'On probation'], [all.filter(e => empStatus(e) === 'Notice period').length, 'On notice']];
        const bgvOpen = all.filter(e => bgvAll(e) !== 'Cleared').length, ticketsOpen = S.tix.filter(t => t.st === 'Open').length;
        kp = kpi('approvals', '#b91c36', q.length, countNoun(q.length, 'Approval') + ' waiting on you', 'approvals') + kpi('onboard', '#96c93d', docsUp, countNoun(docsUp, 'Document') + ' to verify', 'onboard') + kpi('bgv', '#e5a2ad', bgvOpen, countNoun(bgvOpen, 'Background check') + ' open', 'bgv') + kpi('requests', '#5bc1a5', ticketsOpen, 'Open ' + countNoun(ticketsOpen, 'helpdesk ticket'), 'requests')
    }
    else if (r === 'mgr') {
        stats = [[TEAM.length, 'In your team'], [TEAM.filter(e => { const l = leaveOn(e, TODAY); return l && l.st === 'Approved' }).length, 'On leave today'], [TEAM.filter(e => wfhOn(e, TODAY)).length, 'Working from home']];
        kp = kpi('approvals', '#b91c36', q.length, countNoun(q.length, 'Request') + ' waiting on you', 'approvals') + kpi('attendance', '#96c93d', tq.length, countNoun(tq.length, 'Timesheet') + ' to approve', 'approvals')
    }
    else {
        const docsNeeded = S.docs[k].filter(d => d.st === 'Pending' || d.st === 'Rejected').length, policiesNeeded = S.pol.filter(x => !S.ack[k][x.id]).length;
        stats = [[S.bal[k].AL.avail.toFixed(1), 'Annual leave left'], [hm(hrs), 'Hours this week'], [myReqs(k).filter(x => x.st === 'Pending').length, 'Requests pending']];
        kp = kpi('attendance', '#b91c36', hm(hrs), 'Entered of ' + hm(std) + ' this week', 'attendance', ring(hrs / std * 100, 52, hm(hrs) + ' of ' + hm(std) + ' hours')) + kpi('onboard', '#e5a2ad', docsNeeded, countNoun(docsNeeded, 'Document') + ' to upload', 'onboard') + kpi('policies', '#dbe245', policiesNeeded, countNoun(policiesNeeded, 'Policy') + ' to acknowledge', 'policies')
    }
    let row2, row3;
    if (lead) {
        const days = lastDays();
        row2 = `<div class="panel"><div class="row" style="justify-content:space-between"><h2>Attendance, last 5 shifts</h2><div class="lg"><span>${ico('office')}<i style="background:#99182c"></i>In office</span><span>${ico('wfh')}<i style="background:#96c93d"></i>Working from home</span></div></div>
      <div class="chart" role="img" aria-label="Attendance for the last five shifts: ${days.map(d => { const ent = ks.filter(e => S.ts[e][d] && +S.ts[e][d].h > 0), wf = ent.filter(e => wfhOn(e, d)).length; return fmtS(d) + ' ' + (ent.length - wf) + ' in office and ' + wf + ' from home' }).join('; ')}">${days.map(d => { const ent = ks.filter(e => S.ts[e][d] && +S.ts[e][d].h > 0), wf = ent.filter(e => wfhOn(e, d)).length, of = ent.length - wf, u = 150 / Math.max(1, ks.length); return `<div class="col" title="${of} in office, ${wf} from home"><i style="height:${Math.round(wf * u)}px;background:#96c93d;border-radius:8px 8px ${of ? '0 0' : '8px 8px'}"></i><i style="height:${Math.round(of * u)}px;background:#99182c;border-radius:${wf ? '0 0' : '8px 8px'} 8px 8px"></i><span${d === TODAY ? ' style="color:var(--ink);font-weight:700"' : ''}>${d === TODAY ? 'Today' : fmtS(d)}</span></div>` }).join('')}</div>
      <p class="small muted">People with time entered, of ${ks.length} on the roster.</p></div>
    <div class="panel"><div class="row" style="justify-content:space-between"><h2>Waiting on you</h2><a href="#approvals"><b>Open approvals</b></a></div>
      ${q.slice(0, 3).map(x => `<div class="rowc">${av(x.emp)}<div class="tx"><b>${esc(E[x.emp].name)} · ${KIND[x.kind]}</b><span>${esc(x.title)}</span></div><span class="nowrap"><button class="btn pri" data-act="dash-ok" data-id="${x.id}">Approve</button><button class="btn" data-act="dash-refer" data-id="${x.id}">Return</button></span></div>`).join('') || '<p class="muted">No requests are waiting on you.</p>'}
      ${tq.length ? `<p class="small muted">${tq.length} timesheet${tq.length > 1 ? 's' : ''} also waiting. <a href="#approvals">Review them</a>.</p>` : ''}</div>`;
        const cnt = {}; ks.forEach(e => cnt[E[e].title] = (cnt[E[e].title] || 0) + 1); const ob = ks.filter(e => empStatus(e) === 'Probation').slice(-3).reverse();
        row3 = `<div class="panel"><h2>Team by role</h2>${donut(Object.entries(cnt).sort((a, b) => b[1] - a[1]), ks.length)}</div>
    <div class="panel"><h2>Onboarding in progress</h2>${ob.map(onboardingCard).join('') || '<p class="muted">Nobody is onboarding right now.</p>'}<a href="#onboard"><b>Open onboarding</b></a></div>
    <div class="panel"><h2>Upcoming holidays</h2>${holRows(3)}</div>`
    }
    else {
        const days = week(PP.week0()), t = S.ts[k], mine = myReqs(k).slice(-4).reverse();
        row2 = `<div class="panel"><div class="row" style="justify-content:space-between"><h2>My week</h2><a href="#attendance"><b>Enter time</b></a></div><div class="scroll"><div class="days" style="min-width:560px;grid-template-columns:repeat(5,minmax(96px,1fr))">${days.slice(0, 5).map(d => dayCard(k, d, true)).join('')}</div></div></div>
    <div class="panel"><div class="row" style="justify-content:space-between"><h2>My requests</h2><a href="#requests"><b>See all</b></a></div>${mine.map(x => `<div class="rowc"><div class="tx"><b>${esc(x.title)}</b><span>${x.why ? 'Reason: ' + esc(x.why) : esc(x.detail)}</span></div>${stPill(x)}</div>`).join('') || '<p class="muted">You have not raised any requests.</p>'}</div>`;
        const b = S.bal[k], tc = [['var(--gray)', '#fff'], ['var(--green)', 'var(--ink)'], ['var(--good-soft)', 'var(--good)'], ['var(--warn-soft)', 'var(--warn)']];
        row3 = `<div class="panel"><div class="row" style="justify-content:space-between"><h2>Leave balance</h2><a href="#leave"><b>Apply for leave</b></a></div><div class="ltiles">${['AL', 'NH', 'CO', 'RH'].map((c, i) => `<div class="ltile" style="background:${tc[i][0]};color:${tc[i][1]}"><span class="small">${b[c].name}</span><b style="color:${i < 2 ? tc[i][1] : 'var(--ink)'}">${b[c].avail.toFixed(1)}</b><span class="small">${b[c].used.toFixed(1)} used</span></div>`).join('')}</div></div>
    <div class="panel"><h2>Upcoming holidays</h2>${holRows(3)}<p class="small muted">CH = company holiday. NH = national holiday, taken by applying in Leave.</p></div>`
    }
    return `<div class="hero"><div><span class="editorial-label">[ People workspace ]</span><h1>Welcome, ${esc(p.name.split(' ')[0])}</h1><p>${fmt(TODAY)} · Shift ${S.shift[k].start}–${S.shift[k].end} IST (${easternShiftWindow(S.shift[k].start, S.shift[k].end, TODAY)})${need ? ' · ' + need + ' item' + (need > 1 ? 's' : '') + ' need you' : ''}</p></div>${CHEV}<div class="hstats">${stats.map(s => `<div><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div></div>
  ${lwp ? `<div class="rule warn"><b>Action needed:</b> Fri 6 Nov was marked Leave Without Pay because no time was entered within ${S.cfg.grace} days. <a href="#attendance">Request a reversal</a>.</div>` : ''}
  <div class="kpis">${kp}</div><div class="cols">${row2}</div><div class="cols c4">${row3}</div>`;
};

function dayCard(k, d, ro) {
    const t = S.ts[k], ty = dayType(k, d), x = t[d], hd = `<small>${fmtS(d)}${d === TODAY ? ' · today' : ''}</small>`, td = d === TODAY ? ' today' : '';
    if (ty === 'off') return `<div class="day off">${hd}<span><b style="font-size:1rem">Weekly off</b></span></div>`;
    if (ty === 'hol') return `<div class="day hol">${hd}<span><b style="font-size:1rem">${esc(HOLIDAYS[d].n)}</b></span><small>Company holiday</small></div>`;
    if (ty === 'leave') return `<div class="day ok">${hd}<b>Leave</b><small>Approved</small></div>`;
    if (x && x.st === 'lwp') return `<div class="day bad">${hd}<b>LWP</b><small>Not entered in time</small>${ro ? '' : `<button class="btn sm" data-act="lwp" data-d="${d}">Request reversal</button>`}</div>`;
    if (x && x.st === 'lwp-req') return `<div class="day pend">${hd}<b>LWP</b><small>Reversal requested</small></div>`;
    if (x && (x.st === 'approved' || x.st === 'submitted')) return `<div class="day ${x.st === 'approved' ? 'ok' : 'pend'}${td}">${hd}<b>${hm(x.h)}</b><small><b style="font-size:.8rem;color:inherit;font-family:inherit">${x.st === 'approved' ? 'Approved' : 'Submitted'}</b></small><small>${wfhOn(k, d) ? 'Worked from home' : 'Office ' + hm(x.sw || 0)}</small></div>`;
    if (d > TODAY) return `<div class="day">${hd}<b style="color:var(--muted)">–</b><small>Not yet due</small></div>`;
    if (ro) return `<div class="day${td}">${hd}<b style="color:var(--muted)">${x && x.h ? hm(+x.h) : '–'}</b><small>${x && x.st === 'referred' ? 'Referred back' : x && x.h ? 'Saved, not submitted' : 'Not entered'}</small></div>`;
    return `<div class="day${td}${x && x.st === 'referred' ? ' bad' : ''}">${hd}<input id="ts-${d}" type="number" min="0" max="16" step="0.5" value="${x ? x.h : ''}" placeholder="${S.cfg.std}" aria-label="Hours ${fmtS(d)}">${x && x.st === 'referred' ? `<small><b style="font-size:.8rem;color:inherit;font-family:inherit">Referred back</b>${x.why ? ': ' + esc(x.why) : ''}</small>` : '<small>Enter hours</small>'}</div>`;
}
VIEWS.attendance = () => {
    const k = me(), wk = S.tab.week || PP.week0(), days = week(wk), t = S.ts[k], std = S.cfg.std * 5;
    const tot = days.reduce((a, d) => a + ((t[d] && !/^lwp/.test(t[d].st) && +t[d].h) || 0), 0), wr = myReqs(k).filter(r => r.kind === 'wfh' || r.kind === 'lwp' || r.kind === 'holiday');
    return `<div class="head"><div><h1>Attendance</h1><p>${esc(E[k].name)} · ${esc(E[k].title)} · reports to ${esc((E[E[k].mgr]?.name || 'Assigned manager'))}</p></div>
   <div class="row"><button class="btn${wk === PP.week0(-7) ? ' pri' : ''}" data-act="wk" data-w="${PP.week0(-7)}">Last week</button><button class="btn${wk === PP.week0() ? ' pri' : ''}" data-act="wk" data-w="${PP.week0()}">This week</button></div></div>
  ${days.some(d => t[d] && t[d].st === 'lwp') ? `<div class="rule warn"><b>${fmtS(days.find(d => t[d] && t[d].st === 'lwp'))} Nov was marked Leave Without Pay.</b> No time was entered within ${S.cfg.grace} days. Request a reversal on that day to enter it.</div>` : ''}
  <div class="panel"><div class="row" style="justify-content:space-between"><h2>${fmt(days[0])} to ${fmt(days[6])}</h2><div class="row">${ring(tot / std * 100, 52, hm(tot) + ' of ' + hm(std) + ' hours entered')}<span class="muted">Week total <b style="color:var(--ink)">${hm(tot)}</b> of ${hm(std)}</span></div></div>
   <div class="scroll"><div class="days">${days.map(d => dayCard(k, d)).join('')}</div></div>
   <div class="row" style="justify-content:space-between"><span class="small muted">Review recorded hours, reconcile missing punches, and submit your timesheet within ${S.cfg.grace} days.</span><div class="row"><button class="btn" data-act="ts-save">Save</button><button class="btn" data-act="ts-copy">Use recorded punches</button><button class="btn pri" data-act="ts-submit">Submit for approval</button></div></div></div>
  <div class="cols">
   <div class="panel"><h2>Work from home request</h2><p class="small muted">An approved work-from-home request records the agreed work location. Punching records time, not verified office presence.</p>
    <div class="form"><label class="f">Request type<select id="wfh-type"><option>Short term (1–30 days)</option><option>Long term (90 days)</option><option>Exception to hybrid policy</option></select></label>
    <label class="f">Reason<select id="wfh-reason"><option>Medical reasons</option><option>Parenting</option><option>Self / dependent emergency</option><option>Overlong commute</option><option>Business reason for alternate workplace</option><option>Other</option></select></label>
    <label class="f">Start date<input id="wfh-from" type="date" value="${PP.rel('2026-11-12')}"></label><label class="f">End date<input id="wfh-to" type="date" value="${PP.rel('2026-11-13')}"></label>
    <label class="f wide">Remarks<input id="wfh-rem" placeholder="Short explanation for your manager"></label></div>
    <div><button class="btn pri" data-act="wfh">Submit request</button></div></div>
   <div class="panel"><div class="row" style="justify-content:space-between"><h2>My attendance requests</h2><button class="btn" data-act="holreq">Holiday worked entry</button></div>
    ${wr.slice().reverse().map(r => `<div class="rowc"><div class="tx"><b>${esc(r.title)}</b><span>${r.why ? 'Reason: ' + esc(r.why) : esc(r.detail)}</span></div>${stPill(r)}</div>`).join('') || '<p class="muted">None yet. Work-from-home, LWP reversal and holiday-worked requests appear here.</p>'}</div>
  </div>`;
};

VIEWS.approvals = () => {
    const q = queue(), tq = tsQueue(), mgr = S.role === 'mgr', tab = S.tab.appr || (mgr ? 'ts' : 'req'), sel = S.sel || [];
    const tabs = mgr ? [['ts', `Timesheets · ${tq.length}`], ['req', `Requests · ${q.length}`]] : [['req', `Requests · ${q.length}`]];
    const cols = { leave: '#99182c', wfh: '#96c93d', holiday: '#5d6770', claim: '#dbe245', lwp: '#e5a2ad', profile: '#99182c', letter: '#96c93d' };
    const chk = v => sel.includes(v) ? 'checked' : '';
    let rows, items;
    if (tab === 'ts' && mgr) {
        items = tq.map(r => 't:' + r.emp); rows = tq.map(r => {
            const t = S.ts[r.emp], h = r.days.reduce((a, d) => a + +t[d].h, 0), sw = r.days.reduce((a, d) => a + (t[d].sw || 0), 0), wf = S.shift[r.emp].wfh, flag = !wf && sw < h * .75;
            return `<label class="lrow"><input type="checkbox" class="apc" value="t:${r.emp}" id="apc-${r.emp}" ${chk('t:' + r.emp)}>${av(r.emp)}<span class="tx"><b>${esc(E[r.emp].name)}</b><span>${r.days.map(fmtS).join(', ')} · ${hm(h)} entered · ${wf ? 'worked from home' : 'office ' + hm(sw)}</span><span>${r.days.map(d => fmtS(d) + ': ' + (wf ? 'WFH' : 'in ' + t[d].in + ', out ' + t[d].out)).join(' · ')}</span></span>${flag ? '<span class="chip bad">Office hours short</span>' : '<span class="chip">Timesheet</span>'}</label>`
        }).join('')
    }
    else { items = q.map(r => 'r:' + r.id); rows = q.map(r => `<label class="lrow"><input type="checkbox" class="apc" value="r:${r.id}" id="apc-${r.id}" ${chk('r:' + r.id)}>${av(r.emp)}<span class="tx"><b>${esc(E[r.emp].name)}</b><span>${esc(r.title)} · ${esc(r.detail)}</span></span><span class="chip info">${KIND[r.kind]}</span></label>`).join('') }
    const cur = sel.filter(v => items.includes(v)), rf = S.tab.refer && cur.length;
    const kinds = {}; q.forEach(r => kinds[r.kind] = (kinds[r.kind] || 0) + 1);
    const mix = tab === 'req' && q.length ? `<div style="display:flex;flex-direction:column;gap:10px"><div class="mix" role="img" aria-label="${q.length} requests: ${Object.entries(kinds).map(([k, n]) => n + ' ' + KIND[k].toLowerCase()).join(', ')}">${Object.entries(kinds).map(([k, n]) => `<i style="flex:${n} 1 0;background:${cols[k] || '#5bc1a5'}"></i>`).join('')}</div><div class="lg">${Object.entries(kinds).map(([k, n]) => `<span><i style="background:${cols[k] || '#5bc1a5'}"></i>${KIND[k]} · ${n}</span>`).join('')}</div></div>` : '';
    const label = v => { const [t, id] = v.split(':'); if (t === 't') return esc(E[id].name) + ' · timesheet'; const r = S.reqs.find(x => x.id == id); return esc(E[r.emp].name) + ' · ' + esc(r.title) };
    const side = rf ? `<div class="panel side"><div class="steps3"><b>1</b><span>Select</span><i class="d"></i><b class="now">2</b><span style="color:var(--ink);font-weight:700">Reason</span><i></i><b class="nx">3</b><span>Sent</span></div>
    <h2>Refer back ${cur.length} item${cur.length > 1 ? 's' : ''}</h2>${cur.map(v => `<div class="rowc"><div class="tx"><b>${label(v)}</b></div></div>`).join('')}
    <label class="f"><b style="color:var(--ink)">Reason for referring back</b><textarea id="rf-why" rows="4" placeholder="Tell the employee what to correct or attach"></textarea></label><span class="small muted">Required. The employee sees this next to the request.</span>
    <div class="row"><button class="btn pri" data-act="refer-send">Refer back</button><button class="btn" data-act="refer-cancel">Cancel</button></div></div>`: '';
    const done = S.reqs.filter(r => r.st !== 'Pending' && (S.role === 'hr' ? HRKINDS.includes(r.kind) : !HRKINDS.includes(r.kind))).slice(-6).reverse();
    return `<div class="head"><div><h1>Approvals center</h1><p>${esc(E[me()].name)} · ${mgr ? 'leave, attendance, claims and holiday requests from your team of ' + TEAM.length : 'profile changes and letter requests from all employees'}</p></div></div>
  ${tabsH('appr', tabs, tab)}${mix}
  <div class="split"><div class="panel">${rows ? `<div class="lrow"><label class="row" style="flex:1"><input type="checkbox" id="ap-all" data-act="all"> Select all</label><button class="btn pri" data-act="approve">Approve selected</button><button class="btn" data-act="refer">Refer back</button></div>${rows}` : `<p class="muted">Nothing is waiting on you here.</p>`}</div>${side}</div>
  <div class="panel"><h2>Recently decided</h2>${done.map(r => `<div class="rowc">${av(r.emp)}<div class="tx"><b>${esc(E[r.emp].name)} · ${KIND[r.kind]}</b><span>${esc(r.title)}${r.why ? ' · Reason: ' + esc(r.why) : ''}</span></div>${pill(r.st)}</div>`).join('') || '<p class="muted">Nothing decided yet.</p>'}</div>`;
};
Object.assign(ACT, {
    refer: () => { const v = [...document.querySelectorAll('.apc:checked')].map(c => c.value); if (!v.length) return toast('Select at least one row first.'); S.sel = v; S.tab.refer = true; render(); const t = $('#rf-why'); if (t) t.focus() },
    'refer-send': () => { const w = $('#rf-why').value.trim(); if (!w) return toast('Enter a reason before referring back.'); S.tab.refer = false; S.sel = []; decide(false, w) },
    'refer-cancel': () => { S.tab.refer = false; S.sel = []; render() },
    'dash-ok': d => { const c = document.createElement('input'); c.type = 'checkbox'; c.className = 'apc'; c.value = 'r:' + d.id; c.checked = true; c.hidden = true; document.body.appendChild(c); decide(true); c.remove() },
    'dash-refer': d => { S.sel = ['r:' + d.id]; S.tab.appr = 'req'; S.tab.refer = true; location.hash = 'approvals' }
});
const _tabAct = ACT.tab; ACT.tab = d => { if (d.v === 'appr') { S.tab.refer = false; S.sel = [] } _tabAct(d) };

;

/* ================= punch in / punch out and breaks ================= */
S.cfg.brk = 60; S.punch = {};
const NOW0 = Date.now(), MIN = 60000;
[['E2', 190, [['Tea', 120, 108]], 0], ['E3', 180, [['Lunch', 10, 0]], 0], ['E4', 210, [['Lunch', 150, 112], ['Tea', 40, 31]], 0], ['E6', 170, [], 0], ['M1', 200, [['Tea', 95, 86]], 0]].forEach(([k, i, b]) => S.punch[k] = { in: NOW0 - i * MIN, out: 0, breaks: b.map(x => ({ type: x[0], start: NOW0 - x[1] * MIN, end: x[2] ? NOW0 - x[2] * MIN : 0 })) });
const fmtT = ms => new Date(ms).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: browserTimeZone()
});
function browserTimeZone() { return PP.browserTimeZone(); }
const dur = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') };
const durM = ms => { const m = Math.max(0, Math.round(ms / MIN)); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') };
const brkMs = (p, now) => p.correctionId ? (p.correctedBreakMinutes || 0) * 60000 : p.breaks.reduce((a, b) => a + ((b.end || p.out || now) - b.start), 0);
const workMs = (p, now) => (p.out || now) - p.in - brkMs(p, now);
const onBrk = p => p && !p.out && p.breaks.find(b => !b.end);
function pnStatus(k) { const prior = S.punch[k], p = prior && (!prior.out || new Date(prior.in).toLocaleDateString('en-CA', { timeZone: browserTimeZone() }) === TODAY) ? prior : null; if (!p) return leaveOn(k, TODAY) && leaveOn(k, TODAY).st === 'Approved' ? 'On leave' : 'Not punched in'; if (p.out) return 'Punched out'; const b = onBrk(p); return b ? 'On ' + b.type.toLowerCase() + ' break' : 'Working' }
function punchDateKey(timestamp) {
    const browserZone = browserTimeZone();
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) return null;

    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: browserZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(date);

    const value = type => parts.find(part => part.type === type).value;
    return `${value('year')}-${value('month')}-${value('day')}`;
}
function punchCard(k) {
    if (PP.allowed && !PP.allowed('punch', 'view')) return '';
    //const prior = S.punch[k], p = prior && (!prior.out || new Date(prior.in).toLocaleDateString('en-CA',{timeZone:PP.zone||'America/New_York'})===TODAY) ? prior : null, now = Date.now(), sh = `Shift ${S.shift[k].start}–${S.shift[k].end} IST · break allowance ${S.cfg.brk} min`;
    const prior = S.punch[k];
    const p = prior && (!prior.out || punchDateKey(prior.in) === TODAY)
        ? prior
        : null;
    const now = Date.now();
    const sh = `Shift ${S.shift[k].start}–${S.shift[k].end} IST · break allowance ${S.cfg.brk} min`;
    if (!p) return `<div class="panel"><div class="punch"><img class="inaivo-punch-art" src="graphics/inaivo-punch-in.svg" alt="" width="120" height="68"><div class="clock"><span>Today · ${fmt(TODAY)}</span><b>Not punched in</b><span>${sh}</span></div><div class="acts"><button class="btn big green" data-act="punch-in">Punch in</button></div></div></div>`;
    const b = onBrk(p), bm = brkMs(p, now), over = bm > S.cfg.brk * MIN;
    const st = p.out ? pill('Completed').replace('Completed', 'Punched out ' + fmtT(p.out)) : b ? `<span class="chip warn">On ${esc(b.type.toLowerCase())} break since ${fmtT(b.start)}</span>` : `<span class="chip good">Working since ${fmtT(p.in)}</span>`;
    const acts = p.out ? `<span class="small muted">${p.correctionId ? 'Correction approved. Original punches are retained in the break sheet.' : 'Shift recorded. Review the punch reconciliation and timesheet.'}</span>` : b ? '<button class="btn big green" data-act="brk-end">End break</button><button class="btn big stop" data-act="punch-out">Punch out</button>' :
        `<label class="f">Break type<select id="pn-type"><option>Lunch</option><option>Tea</option><option>Personal</option></select></label><button class="btn big" data-act="brk-start">Start break</button><button class="btn big stop" data-act="punch-out">Punch out</button>`;
    return `<div class="panel"><div class="punch"><img class="inaivo-punch-art" src="graphics/inaivo-${p.out ? 'punch-out' : b ? 'breaks' : 'punch-in'}.svg" alt="" width="120" height="68"><div class="clock"><span>Punched in</span><b>${fmtT(p.in)}</b>${st}</div>
   <div class="clock"><span>Worked (net of breaks)</span><b id="pn-work">${dur(workMs(p, now))}</b><span>${sh.split(' · ')[0]}</span></div>
   <div class="clock"><span>On break</span><b id="pn-brk" ${over ? 'style="color:var(--bad)"' : ''}>${dur(bm)}</b><span>${over ? 'Over the ' + S.cfg.brk + ' min allowance' : 'of ' + S.cfg.brk + ' min allowed'}</span></div>
   <div class="acts">${acts}</div></div>
   ${p.breaks.length && !p.correctionId ? tblH(['Break', 'Started', 'Ended', 'Length#'], p.breaks.map(x => [esc(x.type), fmtT(x.start), x.end ? fmtT(x.end) : (p.out ? fmtT(p.out) : '<span class="chip warn">In progress</span>'), durM((x.end || p.out || now) - x.start)])) : ''}</div>`;
}
function teamToday() {
    const ks = scopeEmp().filter(k => k !== me()), now = Date.now();
    const search = S.tab.monitorSearch || '', filter = S.tab.monitorFilter || 'All';
    const result = PPMonitor.query(ks.map(k => ({ key: k, name: E[k].name, id: E[k].id, title: E[k].title, status: pnStatus(k) })), search, filter);
    const states = PPMonitor.groups.map(name => [name, result.counts[name]]), rows = result.rows.map(r => r.key);
    return `<section class="panel monitor" aria-label="People monitoring"><div class="head"><div><p class="eyebrow">WORKFORCE OPERATIONS</p><h2>People monitoring</h2><p>Attendance and break activity for your authorized team.</p></div><span class="chip info">${ks.length} people · ${fmt(TODAY)}</span></div><div class="monitor-stats">${states.map(([name, count]) => `<button class="monitor-stat" data-act="monitor-filter" data-filter="${name}" aria-pressed="${filter === name}"><span>${name}</span><strong>${count}</strong></button>`).join('')}</div><div class="monitor-tools"><label class="f">Find employee<input id="monitor-search" value="${esc(S.tab.monitorSearch || '')}" placeholder="Name, ID or designation"></label><label class="f">Attendance status<select id="monitor-filter">${['All', ...states.map(x => x[0])].map(x => `<option ${filter === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label><button class="btn" data-act="monitor-reset">Reset filters</button></div>${tblH(['Employee', 'Status', 'Punch in', 'Punch out', 'Breaks#', 'Break time#', 'Net worked#'], rows.map(k => { const p = S.punch[k], st = pnStatus(k); return [nm(k), `<span class="chip ${st === 'Working' ? 'good' : /break/.test(st) ? 'warn' : st === 'Not punched in' ? 'bad' : 'info'}">${esc(st)}</span>`, p ? fmtT(p.in) : '—', p?.out ? fmtT(p.out) : '—', p ? p.breaks.length : '—', p ? durM(brkMs(p, now)) : '—', p ? durM(workMs(p, now)) : '—']; }), 'No employees match the filters.')}<p class="small muted">Showing ${rows.length} of ${ks.length}. Based on recorded punch events; not device or screen surveillance.</p></section>`;
}
const _attV = VIEWS.attendance; VIEWS.attendance = () => { let h = punchCard(me()) + _attV(); if (S.role !== 'emp') h += teamToday(); return h };
const _homeV = VIEWS.home; VIEWS.home = () => { const h = _homeV(); return punchCard(me()) + h };
const _admV = VIEWS.admin; VIEWS.admin = () => _admV().replace('<label class="f">Notice period (days)', `<label class="f">Break allowance per shift (minutes)<input id="cf-brk" type="number" min="0" max="240" value="${S.cfg.brk}"></label><label class="f">Notice period (days)`);
const _cfSave = ACT['cf-save'];
Object.assign(ACT, {
    'cf-save': () => { const b = +$('#cf-brk').value || 0; _cfSave(); S.cfg.brk = b; render() },
    'punch-in': () => { S.punch[me()] = { in: Date.now(), out: 0, breaks: [] }; log('Punched in'); toast('Punched in at ' + fmtT(Date.now()) + '.'); render() },
    'brk-start': () => { const p = S.punch[me()], t = $('#pn-type').value; p.breaks.push({ type: t, start: Date.now(), end: 0 }); log('Started ' + t.toLowerCase() + ' break'); toast(t + ' break started.'); render() },
    'brk-end': () => { const p = S.punch[me()], b = onBrk(p); if (b) { b.end = Date.now(); log('Ended ' + b.type.toLowerCase() + ' break'); toast('Break ended. Welcome back.') } render() },
    'punch-out': () => {
        const k = me(), p = S.punch[k], now = Date.now(), b = onBrk(p); if (b) b.end = now; p.out = now; const h = Math.round(workMs(p, now) / 36000) / 100, x = S.ts[k][TODAY];
        if (!x || !['submitted', 'approved'].includes(x.st)) S.ts[k][TODAY] = { h, st: 'draft', sw: wfhOn(k, TODAY) ? 0 : h, in: fmtT(p.in), out: fmtT(now) };
        log('Punched out · worked ' + durM(workMs(p, now)) + ', breaks ' + durM(brkMs(p, now))); toast('Punched out. ' + durM(workMs(p, now)) + ' worked, added to today on your timesheet.'); render()
    }
});
setInterval(() => { const p = S.punch[me()], w = $('#pn-work'), b = $('#pn-brk'); if (p && !p.out && w) { const n = Date.now(); w.textContent = dur(workMs(p, n)); if (b) b.textContent = dur(brkMs(p, n)) } }, 1000);

;

/* ================= accessibility pass and compliance readiness ================= */
function a11y() {
    document.querySelectorAll('main .scroll, dialog .scroll').forEach((el, i) => { el.tabIndex = 0; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Table ' + (i + 1) + '. Scroll sideways to see more.') });
    document.querySelectorAll('main th, dialog th').forEach(th => { if (!th.textContent.trim() && !th.querySelector('input')) th.innerHTML = '<span class="sr">Actions</span>' });
    let last = 1; document.querySelectorAll('main h1, main h2, main h3').forEach(h => { let l = +h.tagName[1]; if (l > last + 1) { l = last + 1; h.setAttribute('aria-level', l) } last = l });
    const h = document.querySelector('main h1'); if (h) document.title = h.textContent + ' · Medicount Inaivo';
}
const _render5 = render; render = function () { _render5(); a11y() };
const _dlg5 = dlg; dlg = function (h) { _dlg5(h); const d = $('#dlg'), t = d.querySelector('h2'); if (t) d.setAttribute('aria-label', t.textContent); a11y() };
window.addEventListener('hashchange', () => { const m = $('#main'); if (m) m.focus({ preventScroll: true }) });
$('#skip').addEventListener('click', () => $('#main').focus());
IC.comply = IC.bgv; NAV.push(['comply', 'Compliance readiness']);
const CST = { d: ['Done in prototype', 'good'], s: ['Designed in prototype', 'info'], l: ['Needs live build', 'warn'], c: ['Company process', 'plain'], q: ['Decision needed', 'bad'], m: ['Manual test needed', 'warn'] };
const COMPLY = {
    a11y: {
        t: 'Accessibility · WCAG 2.2 AA', r: [
            ['Automated scan of every screen in all three roles', 'No issues found across 138 screen states with axe-core 4.14 (WCAG 2.0, 2.1 and 2.2 A and AA rules plus best practices), run 13 Nov 2026.', 'd'],
            ['Text contrast of at least 4.5 to 1', 'Brand teal and green are used as fills behind dark text; a darker teal carries white text and links.', 'd'],
            ['Everything works from the keyboard', 'All controls are real buttons, links and inputs with a visible focus ring; a Skip to content button is the first stop.', 'd'],
            ['Names for inputs, buttons, charts and tables', 'Every field has a label; charts and rings carry a text description; empty table headers are named.', 'd'],
            ['Page structure', 'Header, navigation and main landmarks; headings in order; the page title follows the screen.', 'd'],
            ['Status messages are announced', 'Confirmation and error messages are sent to screen readers as they appear.', 'd'],
            ['Works at phone width and when zoomed', 'No sideways scrolling of the page at 400 px; wide tables scroll inside their own box and can be reached by keyboard.', 'd'],
            ['Screen-reader and voice-control walkthrough', 'A person needs to run the main flows with NVDA or JAWS and VoiceOver. Automated tools find only part of the problems.', 'm'],
            ['Login and session timeout rules (2.2.1, 3.3.8)', 'Apply once sign-in exists: warn before timeout, allow extension, no memory puzzles at login.', 'l'],
            ['Accessibility statement and a contact for problems', 'Publish with the live portal.', 'c']]
    },
    code: {
        t: 'Secure coding · OWASP Top 10 and ASVS', r: [
            ['Output encoding against script injection', 'Every piece of text a person types is escaped before it is shown. Reviewed across the code; one gap (holiday name in a tooltip) fixed today.', 'd'],
            ['No inline handlers, no eval, no third-party scripts', 'The only outside resource is the web font.', 'd'],
            ['Sensitive values masked on screen', 'Bank, PAN, Aadhaar and passport numbers show only their last digits.', 'd'],
            ['Sign-in with company single sign-on and multi-factor', 'Not in the prototype. The role switch at the top is a demo control, not security.', 'l'],
            ['Access enforced on the server, per role and per record', 'Today the browser decides what each role sees. The live build must enforce it in the application and the database, so one employee can never query another employee\'s records.', 'l'],
            ['Server-side validation; upload checks', 'Type, size and malware checks on every document upload; never trust the browser.', 'l'],
            ['Encryption in transit and at rest', 'TLS 1.2 or higher; database and file encryption; field-level encryption for bank and identity numbers.', 'l'],
            ['Security headers, secure cookies, request forgery protection', 'Content-Security-Policy, HSTS, frame-ancestors, SameSite cookies.', 'l'],
            ['Secrets kept out of code; dependency and code scanning', 'Run on every change in the build pipeline.', 'l'],
            ['Rate limiting, lockout and logging of failed sign-ins', '', 'l'],
            ['Independent penetration test', 'Before go-live and then yearly; fix and retest findings.', 'c']]
    },
    soc: {
        t: 'SOC 2 · Trust Services Criteria', r: [
            ['Logical access (CC6): least privilege by role', 'Employee, Supervisor and HR roles are defined, with HR-only data separated out.', 's'],
            ['Joiners, movers and leavers (CC6)', 'Adding an employee opens onboarding; the exit flow includes IT clearance and asset return. Live build must remove system access on the last day.', 's'],
            ['Periodic access review (CC6)', 'A named owner reviews who has which role, at least quarterly, and keeps the evidence.', 'c'],
            ['Audit trail (CC7)', 'Every submission, approval and settings change is logged with who and when. Live build needs a tamper-proof server log kept for at least a year.', 's'],
            ['Monitoring and incident response (CC7)', 'Alerting on failures and unusual access; incidents handled under the Incident Management Policy.', 'c'],
            ['Change management (CC8)', 'Version control, peer review, a test environment and recorded approval before each release.', 'c'],
            ['Vendor risk (CC9)', 'Collect the SOC 2 or ISO 27001 reports of the hosting and database providers and sign data-processing terms.', 'c'],
            ['Availability (A1)', 'Automated backups, tested restores, uptime monitoring, and agreed recovery targets.', 'l'],
            ['Confidentiality (C1)', 'Data classification, encryption, and a retention and secure-deletion schedule.', 'q'],
            ['Evidence for the auditor', 'Policy acknowledgements, approvals and the audit log are recorded per person and can be exported in the live build.', 's'],
            ['The SOC 2 report itself', 'Issued by an independent CPA firm about the company\'s controls: Type I at a point in time, Type II over three to twelve months of operation.', 'c']]
    },
    priv: {
        t: 'Privacy · India DPDP Act 2023 and Rules 2025', r: [
            ['Plain-language privacy notice', 'Draft wording is linked at the foot of every screen.', 's'],
            ['Lawful basis for each use', 'Employment purposes cover most HR processing; anything beyond that needs consent. Counsel to confirm.', 'q'],
            ['Collect only what is needed', 'Confirm whether Aadhaar, passport and family details are all required, and for whom.', 'q'],
            ['See and correct your own data', 'My profile shows everything on file; changes go to HR for approval and are logged.', 's'],
            ['Grievance route with a response deadline', 'Helpdesk tickets and the private grievance line exist; name the responsible officer and the response time.', 's'],
            ['Reasonable security safeguards', 'Same items as the Secure coding tab: access control, encryption, logging.', 'l'],
            ['Breach notification', 'Process to notify affected employees and the Data Protection Board; align with the Incident Management Policy.', 'c'],
            ['Retention and erasure', 'Set how long ex-employee records are kept and how they are deleted.', 'q'],
            ['Processor contracts and data location', 'Hosting inside the company environment puts Chennai employees\' personal data in a United States data centre, run for the US company. Counsel should confirm the cross-border transfer position and the agreement needed between the two companies.', 'q'],
            ['Patient data stays out', 'The portal holds employee data only. No patient information should be entered.', 's']]
    }
};
VIEWS.comply = () => {
    const tab = S.tab.comply || 'a11y', all = Object.values(COMPLY).flatMap(x => x.r), n = c => all.filter(r => r[2] === c).length;
    return `<div class="head"><div><h1>Compliance readiness</h1><p>What the portal already meets, what the live build must add, and what the company has to run</p></div></div>
  <div class="rule">A prototype cannot pass a SOC 2 audit or a legal review by itself. Those assess the live system and how the company operates it. This page tracks every requirement so nothing is missed when it is built. It is a working checklist, not audit or legal advice.</div>
  <div class="tiles"><div class="tile"><b class="big">${n('d')}</b><span>Done in prototype</span></div><div class="tile"><b class="big">${n('s')}</b><span>Designed in prototype</span></div><div class="tile"><b class="big">${n('l') + n('m')}</b><span>Need the live build or a manual test</span></div><div class="tile"><b class="big">${n('c')}</b><span>Company processes</span></div><div class="tile"><b class="big">${n('q')}</b><span>Decisions needed</span></div></div>
  ${tabsH('comply', Object.entries(COMPLY).map(([k, v]) => [k, v.t.split(' · ')[0]]), tab)}
  <div class="panel"><h2>${COMPLY[tab].t}</h2>${tblH(['Requirement', 'For this portal', 'Status'], COMPLY[tab].r.map(r => ['<b>' + esc(r[0]) + '</b>', esc(r[1]), `<span class="chip ${CST[r[2]][1]}">${CST[r[2]][0]}</span>`]))}
  ${tab === 'priv' ? '<p class="small muted">The DPDP Rules were notified in November 2025 with a phased start. Confirm the dates that apply and the wording of each obligation with counsel.</p>' : ''}</div>`;
};

;

/* ================= SOC 2: mapped to Medicount's 2025 Type 2 report, with live evidence ================= */
KIND.access = 'System access';
S.access = { E3: '12 Jan 2026', E4: '2 Mar 2026', E5: '15 Jun 2026' };
S.reqs.push({ id: ++rid, kind: 'access', emp: 'E6', title: 'System access for new joiner', detail: 'Network login, email, billing software (standard AR Analyst access)', st: 'Pending', data: {} });
COMPLY.soc = {
    t: 'SOC 2 · mapped to Medicount\'s 2025 Type 2 report (Security)', r: [
        ['Scope of the existing report', 'It covers the EMS Billing Services system for calendar 2025, Security category, with no exceptions in any control test. This portal is a new system outside that scope. Hosting it inside the audited environment does not by itself bring it into scope: tell the auditor before go-live so it is brought in or recorded as out of scope.', 'q'],
        ['Background screening for every new hire (CC1.1.3, CC1.4.1)', 'Background verification records each check and its result per joiner. The auditor inspects these for all new hires in the period.', 's'],
        ['Handbook and policy acknowledgement by new hires (CC1.1.4, CC1.3.1, CC1.5.2, CC2.2.1)', 'Policies records who acknowledged which version. The live build must also store the date and time of each acknowledgement.', 's'],
        ['Hiring based on qualifications (CC1.4.3)', 'Onboarding holds education and previous-employment documents, each verified by HR.', 's'],
        ['Annual performance reviews, tracked (CC1.4.5)', 'Performance tracks every review through its stages to completion, each quarter and annually.', 's'],
        ['Organizational chart (CC1.3.2)', 'Employees shows the reporting structure, kept current as managers change.', 's'],
        ['Manager approves access for new hires (CC6.1.8, CC6.2.3, CC6.3.5)', 'Adding an employee now raises a System access request that the reporting manager approves in the Approvals center.', 's'],
        ['Access disabled promptly for leavers (CC6.1.1, CC6.2.1, CC6.3.1)', 'The exit flow records the date IT clearance is completed. The live build should notify IT automatically on the approved last day.', 's'],
        ['Written job descriptions (CC1.3.3, CC1.4.2, CC5.3.1)', 'Not yet held per employee. Add the job description to each record alongside the roles and responsibilities letter.', 'l'],
        ['Disciplinary policy and sanctions (CC1.1.2, CC1.5.1)', 'The handbook is published in Policies. Warnings and sanctions are not recorded in the portal.', 'c'],
        ['Sign-in: unique accounts, password rules, lockout, multi-factor (CC6.1.3 to CC6.1.5)', 'Sign in through the company domain with multi-factor, so the audited password and lockout settings apply. Do not give the portal its own passwords.', 'l'],
        ['Administrator access restricted (CC6.1.6, CC6.1.9)', 'Limit the HR administrator role and database administration to named people, with multi-factor.', 'l'],
        ['Annual user access review (CC6.1.7, CC6.2.2)', 'Export the list of portal users and roles for the yearly review.', 'l'],
        ['Encryption in transit and at rest (CC6.6, CC6.7)', 'TLS 1.2 or higher and AES-256, matching the system description. Employee personal data is classed as Confidential.', 'l'],
        ['Monitoring, endpoint security, patching, intrusion prevention (CC7.1, CC7.2)', 'Decided: the portal will be hosted inside the managed environment, so the existing monitoring, patching and intrusion prevention apply. The managed service provider must add the portal server and database to its monitoring and patch schedule.', 'c'],
        ['Subservice organizations and their SOC 2 reports (CC8.1.3, CC9.2)', 'Hosting inside the managed environment adds no new host to the audit. Any other outside service the portal uses (email delivery, a background-check vendor) would still need to be added and its report reviewed.', 'c'],
        ['Change management (CC8.1.1, CC8.1.2, CC8.1.5)', 'Separate test and production, a Software Change Request Form for each release, source code in the company repository with restricted administration, and synthetic data in testing. This prototype uses sample data only.', 'c'],
        ['Incident response, backup and disaster recovery (CC7.3 to CC7.5)', 'Bring the portal under the Incident Response Plan, the daily backups and the annual recovery test.', 'c'],
        ['Data retention and disposal (CC6.5.2)', 'Set retention for employee records and add the portal to the disposal procedure.', 'q']]
};
COMPLY.ev = { t: 'Audit evidence · live from portal records', r: [] };
function evRows() {
    const all = allEmp().filter(k => empStatus(k) !== 'Exited'), nh = allEmp().filter(k => E[k].doj >= '2026-01-01'), n = nh.length, ex = S.exits.filter(x => x.lwd);
    const acc = k => S.access[k] || S.reqs.some(r => r.kind === 'access' && r.emp === k && r.st === 'Approved');
    const tm = TEAM.filter(e => E[e].doj < PP.rel('2026-10-01')), done = QS.slice(0, 2).reduce((a, q) => a + tm.filter(e => S.perf[e][q].stage >= 5).length, 0), due = 2 * tm.length;
    const row = (ctl, what, x, of, link, note) => [`<b>${ctl}</b>`, what, `<b>${x} of ${of}</b>${note ? '<br><span class="small muted">' + note + '</span>' : ''}`, x >= of ? '<span class="chip good">Complete</span>' : '<span class="chip bad">Gap</span>', `<a href="#${link[0]}">${link[1]}</a>`];
    return [
        row('CC1.1.3, CC1.4.1', 'Background checks for all new hires in the period', nh.filter(k => bgvAll(k) === 'Cleared').length, n, ['bgv', 'Background verification'], 'New hires since 1 Jan 2026'),
        row('CC1.4.3', 'Qualification documents verified for new hires', nh.filter(k => S.docs[k].every(d => d.st === 'Verified')).length, n, ['onboard', 'Onboarding']),
        row('CC1.1.4, CC2.2.1', 'Handbook acknowledged by new hires', nh.filter(k => S.ack[k][S.pol.find(p => /Handbook/.test(p.n)).id]).length, n, ['policies', 'Policies']),
        row('CC1.1.4', 'All current policies acknowledged, all staff', all.filter(k => S.pol.every(p => S.ack[k][p.id])).length, all.length, ['policies', 'Policies']),
        row('CC1.4.5', 'Performance reviews completed for periods already closed', Math.min(done, due), due, ['performance', 'Performance'], 'First two quarters of 2026–27'),
        row('CC6.1.8', 'Manager approval of system access for new hires', nh.filter(acc).length, n, ['approvals', 'Approvals center']),
        row('CC6.1.1', 'System access disabled for leavers with an approved last day', ex.filter(x => x.clear.IT).length, ex.length, ['exits', 'Exits'], ex.filter(x => x.itAt).map(x => esc(E[x.emp].name) + ': IT clearance ' + x.itAt).join('; '))
    ]
}
const _complyV = VIEWS.comply; VIEWS.comply = () => {
    let h = _complyV().replace('A prototype cannot pass a SOC 2 audit or a legal review by itself.', 'Medicount\'s 2025 SOC 2 Type 2 report covers the EMS Billing Services system, not this portal. A prototype cannot pass a SOC 2 audit or a legal review by itself.');
    if ((S.tab.comply || 'a11y') === 'ev') h = h.slice(0, h.lastIndexOf('<div class="panel">')) + `<div class="panel"><h2>Audit evidence, live from portal records</h2><p class="muted">These are the people controls the auditor tested in 2025 by inspecting records for every new hire or leaver. The portal can produce that evidence directly. Figures here come from the sample data and change as you use the portal.</p>${tblH(['Control', 'What the auditor inspects', 'Portal record now', 'Status', 'Where'], evRows())}</div>`;
    if ((S.tab.comply || 'a11y') === 'soc') h += '<p class="small muted">Control numbers are from the 2025 report, which is restricted to Medicount, its clients and business partners. Keep this page to people entitled to see it.</p>';
    return h
};
const _peAdd = ACT['pe-add'], _exClr = ACT['ex-clear'];

ACT['ex-clear'] = (d, el) => { if (d.d === 'IT') exCur().itAt = el.checked ? fmt(TODAY) : ''; _exClr(d, el) };

;

/* ================= review feedback: routing, letterhead, records, mandatory documents, on/offboarding ================= */
const stamp = () => fmt(TODAY) + ', ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const fmtM = m => { if (!m) return ''; const [y, mo] = m.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+mo - 1] + ' ' + y };
const fmtL = fmt;
const sp = l => `<span class="chip ${/^(Approved|Completed|Signed|Issued|Done|Cleared|Confirmed)/.test(l) ? 'good' : /^(Returned|Rejected|Expired|Missing)/.test(l) ? 'bad' : /^(Optional|Not )/.test(l) ? 'plain' : 'warn'}">${esc(l)}</span>`;

/* ---- A. approval routing, statuses, Director ---- */
KIND.onboard = 'Onboarding package';
const STG = { mgr: 'Department Manager', hr: 'HR', dir: 'Super Admin' };
const ROUTES = { 'mgr': 'Department Manager only', 'hr': 'HR only', 'mgr,hr': 'Department Manager, then HR', 'hr,dir': 'HR, then Super Admin', 'mgr,hr,dir': 'Department Manager, then HR, then Super Admin', 'dir': 'Super Admin only' };
S.routing = { leave: 'mgr', wfh: 'mgr', lwp: 'mgr', holiday: 'mgr', claim: 'mgr', access: 'mgr', profile: 'hr', letter: 'hr,dir', onboard: 'hr' };
function rt(x) { if (!x.route) { x.route = PP.isSA?.() ? ['dir'] : (S.role === 'mgr' || S.role === 'hr' ? ['dir'] : ['mgr']); x.at = 0 } return x.route }
const stageOf = x => rt(x)[x.at];
const stLabel = x => x.st === 'Pending' ? STG[stageOf(x)] + ' review' : x.st === 'Referred back' ? 'Returned for correction' : x.st;
const stPill = x => sp(stLabel(x)) + (x.st === 'Pending' && rt(x).length > 1 ? ` <span class="small muted">step ${x.at + 1} of ${x.route.length}</span>` : '');
NAV.forEach(x => { if (x[0] === 'exits') x[1] = 'Offboarding'; });
NAV.forEach(x => { if (!x[2] && !['home', 'scope', 'comply'].includes(x[0]) && !(x[0] === 'sep' && x[1] === 'Review')) x[2] = 'emp mgr hr' });
S.reqs.forEach(rt);
queue = function () {
    if (PP.family?.() === 'TeamLead') return [];
    if (PP.isSA?.()) return S.reqs.filter(x => x.emp !== me() && x.st === 'Pending');
    const role = S.role;
    return S.reqs.filter(x => x.emp !== me() && x.st === 'Pending' && stageOf(x) === role && (role !== 'mgr' || TEAM.includes(x.emp)));
};
function syncAfter() {
    const last = {}; S.reqs.forEach(r => { if (r.data && r.data.rec) last[r.data.rec.join(':')] = r });
    Object.values(last).forEach(r => {
        const [kd, id] = r.data.rec, list = (kd === 'edu' ? S.edu : S.pemp)[r.emp], i = list.findIndex(x => x.id === id); if (i < 0 || r.st === 'Pending') return;
        if (r.st === 'Approved') { if (r.data.del) list.splice(i, 1); else { list[i].st = 'Approved'; list[i].why = '' } } else { list[i].st = r.data.del ? 'Approved' : stLabel(r); list[i].why = r.why || '' }
    });
    S.reqs.forEach(r => {
        if (r.kind !== 'onboard' || r.synced || r.st === 'Pending') return; r.synced = true; const p = S.pkg[r.emp];
        if (r.st === 'Approved') { p.st = 'Completed'; p.hist.push({ t: stamp(), who: E[me()].name, m: 'Onboarding package approved. Onboarding completed.' }) }
        else { p.st = 'Returned'; p.hist.push({ t: stamp(), who: E[me()].name, m: stLabel(r) + (r.why ? ': ' + r.why : '') }) }
    });
}
const _decide7 = decide; decide = function (ok, why) {
    if (ok) {
        let held = 0; document.querySelectorAll('.apc:checked').forEach(c => {
            const [t, id] = c.value.split(':'), r = t === 'r' && S.reqs.find(x => x.id == id);
            if (r && r.kind === 'onboard' && S.docs[r.emp].some(d => isReq(r.emp, d.n) && docLabel(r.emp, d) !== 'Approved')) { c.checked = false; held++ }
        });
        if (held && !document.querySelector('.apc:checked')) return toast('Verify every required document in Onboarding before approving the package.');
        if (held) toast('The onboarding package was held back: its required documents are not all approved yet.');
        let adv = 0; document.querySelectorAll('.apc:checked').forEach(c => {
            const [t, id] = c.value.split(':'); if (t !== 'r') return; const r = S.reqs.find(x => x.id == id);
            if (r && r.at < rt(r).length - 1) {
                r.at++; c.checked = false; adv++; log('Approved ' + KIND[r.kind].toLowerCase() + ' for ' + E[r.emp].name + ' and sent on to ' + STG[stageOf(r)]);
                if (r.kind === 'onboard') S.pkg[r.emp].hist.push({ t: stamp(), who: E[me()].name, m: 'Approved and sent on to ' + STG[stageOf(r)] })
            }
        });
        if (adv && !document.querySelector('.apc:checked')) { toast(adv + ' approved and sent on to the next approver.'); render(); return }
    }
    _decide7(ok, why); syncAfter(); render()
};
const _addReq7 = addReq; addReq = function (kind, title, detail, data) { _addReq7(kind, title, detail, data); rt(S.reqs[S.reqs.length - 1]) };

VIEWS.approvals = () => {
    const q = queue(), tq = tsQueue(), mgr = S.role === 'mgr';
    const defaultTab = mgr && tq.length ? 'ts' : 'req';
    const requestedTab = S.tab.appr || defaultTab;
    const tab = requestedTab === 'ts' && !tq.length && q.length ? 'req' : requestedTab;
    const sel = S.sel || [], mode = S.tab.rmode || 'return';
    const tabs = mgr ? [['ts', `Timesheets · ${tq.length}`], ['req', `Requests · ${q.length}`]] : [['req', `Requests · ${q.length}`]];
    const cols = { leave: '#99182c', wfh: '#96c93d', holiday: '#5d6770', claim: '#dbe245', lwp: '#e5a2ad', profile: '#99182c', letter: '#96c93d', access: '#5bc1a5', onboard: '#dbe245' };
    const chk = v => sel.includes(v) ? 'checked' : '';
    let rows, items;
    if (tab === 'ts' && mgr) {
        items = tq.map(r => 't:' + r.emp); rows = tq.map(r => {
            const t = S.ts[r.emp], h = r.days.reduce((a, d) => a + +t[d].h, 0), sw = r.days.reduce((a, d) => a + (t[d].sw || 0), 0), wf = S.shift[r.emp].wfh, flag = !wf && sw < h * .75;
            return `<label class="lrow"><input type="checkbox" class="apc" value="t:${r.emp}" id="apc-${r.emp}" ${chk('t:' + r.emp)}>${av(r.emp)}<span class="tx"><b>${esc(E[r.emp].name)}</b><span>${r.days.map(fmtS).join(', ')} · ${hm(h)} entered · ${wf ? 'worked from home' : 'office ' + hm(sw)}</span><span>${r.days.map(d => fmtS(d) + ': ' + (wf ? 'WFH' : 'in ' + t[d].in + ', out ' + t[d].out)).join(' · ')}</span></span>${flag ? '<span class="chip bad">Office hours short</span>' : '<span class="chip">Timesheet</span>'}</label>`
        }).join('')
    }
    else { items = q.map(r => 'r:' + r.id); rows = q.map(r => `<label class="lrow"><input type="checkbox" class="apc" value="r:${r.id}" id="apc-${r.id}" ${chk('r:' + r.id)}>${av(r.emp)}<span class="tx"><b>${esc(E[r.emp].name)}</b><span>${esc(r.title)} · ${esc(r.detail)}</span>${rt(r).length > 1 ? `<span>Route: ${r.route.map((s, i) => i === r.at ? '<b>' + STG[s] + '</b>' : STG[s]).join(' → ')}</span>` : ''}</span><span class="chip info">${KIND[r.kind]}</span></label>`).join('') }
    const cur = sel.filter(v => items.includes(v)), rf = S.tab.refer && cur.length;
    const kinds = {}; q.forEach(r => kinds[r.kind] = (kinds[r.kind] || 0) + 1);
    const mix = tab === 'req' && q.length ? `<div style="display:flex;flex-direction:column;gap:10px"><div class="mix" role="img" aria-label="${q.length} requests: ${Object.entries(kinds).map(([k, n]) => n + ' ' + KIND[k].toLowerCase()).join(', ')}">${Object.entries(kinds).map(([k, n]) => `<i style="flex:${n} 1 0;background:${cols[k] || '#5bc1a5'}"></i>`).join('')}</div><div class="lg">${Object.entries(kinds).map(([k, n]) => `<span><i style="background:${cols[k] || '#5bc1a5'}"></i>${KIND[k]} · ${n}</span>`).join('')}</div></div>` : '';
    const label = v => { const [t, id] = v.split(':'); if (t === 't') return esc(E[id].name) + ' · timesheet'; const r = S.reqs.find(x => x.id == id); return esc(E[r.emp].name) + ' · ' + esc(r.title) };
    const verb = mode === 'reject' ? 'Reject' : 'Return for correction';
    const side = rf ? `<div class="panel side"><div class="steps3"><b>1</b><span>Select</span><i class="d"></i><b class="now">2</b><span style="color:var(--ink);font-weight:700">Reason</span><i></i><b class="nx">3</b><span>Sent</span></div>
    <h2>${verb}: ${cur.length} item${cur.length > 1 ? 's' : ''}</h2>${cur.map(v => `<div class="rowc"><div class="tx"><b>${label(v)}</b></div></div>`).join('')}
    <label class="f"><b style="color:var(--ink)">Reason <span class="req">*</span></b><textarea id="rf-why" rows="4" placeholder="${mode === 'reject' ? 'Why this cannot be approved' : 'Tell the employee what to correct or attach'}"></textarea></label><span class="small muted">Required. The employee sees this next to the request${mode === 'reject' ? '. A rejected request is closed' : ', and can correct and resubmit'}.</span>
    <div class="row"><button class="btn pri" data-act="refer-send">${verb}</button><button class="btn" data-act="refer-cancel">Cancel</button></div></div>` : '';
    const done = S.reqs.filter(r => r.st !== 'Pending' && (PP.isSA?.() || rt(r).includes(S.role))).slice(-6).reverse();
    const scope = PP.isSA?.() ? 'all pending requests across the organization' : mgr ? 'requests routed to you from your team of ' + TEAM.length : 'requests routed to ' + STG[S.role];
    return `<div class="head"><div><h1>Approvals center</h1><p>${esc(E[me()].name)} · ${scope}</p></div></div>
  ${tabsH('appr', tabs, tab)}${mix}
  <div class="split"><div class="panel">${rows ? `<div class="lrow"><label class="row" style="flex:1"><input type="checkbox" id="ap-all" data-act="all"> Select all</label><button class="btn pri" data-act="approve">Approve selected</button><button class="btn" data-act="refer">Return for correction</button>${tab === 'req' ? '<button class="btn" data-act="reject">Reject</button>' : ''}</div>${rows}` : `<p class="muted">Nothing is waiting on you here.</p>`}</div>${side}</div>
  <div class="panel"><h2>Recently decided</h2>${done.map(r => `<div class="rowc">${av(r.emp)}<div class="tx"><b>${esc(E[r.emp].name)} · ${KIND[r.kind]}</b><span>${esc(r.title)}${r.why ? ' · Reason: ' + esc(r.why) : ''}</span></div>${stPill(r)}</div>`).join('') || '<p class="muted">Nothing decided yet.</p>'}</div>`;
};
function openReason(mode) {
    const v = [...document.querySelectorAll('.apc:checked')].map(c => c.value); if (!v.length) return toast('Select at least one row first.');
    if (mode === 'reject' && v.some(x => x[0] === 't')) return toast('Timesheets can be returned for correction, not rejected.');
    S.sel = v; S.tab.refer = true; S.tab.rmode = mode; render(); const t = $('#rf-why'); if (t) t.focus()
}

/* ---- B. letterhead ---- */
const LOGO = new URL('graphics/medicount-letterhead.png', document.baseURI).href; S.cfg.wm = true; let refNo = 41;
const sheet = (body, sign) => `<div class="sheet${S.cfg.wm ? ' wm' : ''}"><div class="lh2"><img src="${LOGO}" alt="Medicount"><div>Medicount Management Private Limited<br>Cabin 129, 7th Floor, Workafella, TVH Agnitio Park<br>#141 Rajiv Gandhi Salai (OMR), Perungudi, Chennai 600096<br>hr_ind@medicount.com</div></div><div class="bar3"><i></i><i></i><i></i></div>${body}${sign ? '<div class="sig">For Medicount Management Private Limited<br><br><br><b>Authorised Signatory</b><br><span class="small muted">Human Resources</span></div>' : ''}<div class="foot2"><span>Regd. office: L1/L2 AV Nest, Bala Garden Extn, Noothenchery, Madambakkam, Tambaram, Kanchipuram 600126</span><span>Page 1 of 1</span></div></div>`;
const refLine = () => `<div class="row" style="justify-content:space-between"><span>Ref: MMPL/HR/2026/${String(refNo).padStart(4, '0')}</span><span>${fmtL(TODAY)}</span></div>`;
const pval = (k, gi, j, raw) => ((OVR[k + 'personal' + gi] || {})[j] ?? raw).replace('{name}', E[k].name).replace('{first}', E[k].name.split(' ')[0].toLowerCase());
letterHTML = function (kind) {
    const k = me(), p = E[k];
    if (kind === 'pif') return `<h2>Personal information form</h2>${sheet(`<h3>Personal information form</h3><p class="small muted">${esc(p.name)} · ${p.id} · generated ${fmtL(TODAY)}</p>
    ${PROFILE.personal.map((g, gi) => `<div><b>${g.t}</b><dl class="kv">${g.f.map((f, j) => `<dt>${f[0]}</dt><dd>${esc(pval(k, gi, j, f[1]))}</dd>`).join('')}</dl></div>`).join('')}
    <div><b>Education</b>${S.edu[k].map(r => `<div>${esc(r.qual)}, ${esc(r.inst)} · ${fmtM(r.from)} to ${fmtM(r.to)}</div>`).join('') || '<div class="muted">None entered</div>'}</div>
    <div><b>Previous employment</b>${S.pemp[k].map(r => `<div>${esc(r.qual)}, ${esc(r.inst)} · ${fmtM(r.from)} to ${fmtM(r.to)}</div>`).join('') || '<div class="muted">None entered</div>'}</div>
    <p class="small">Declaration: the information above is true to the best of my knowledge.</p><p class="small">Signature of employee ____________________ &nbsp; Date ____________</p>`, false)}<div class="row"><button class="btn" data-act="close">Close</button></div>`;
    const purpose = $('#lt-purpose').value, cur = $('#lt-addr').value === 'c', addr = cur ? ((OVR[k + 'personal2'] || {})[0] ?? '22 Canal Bank Road, Perungudi, Chennai 600096') : 'Workafella, TVH Agnitio Park, Perungudi, Chennai 600096';
    return `<h2>Letter preview</h2>${sheet(`${refLine()}<p><b>TO WHOMSOEVER IT MAY CONCERN</b></p>
    <p>This is to certify that ${esc(p.name)} (Employee ID ${p.id}) has been employed with Medicount Management Private Limited as ${esc(p.title)} since ${fmtL(p.doj)}.</p>
    <p>As per our records, the ${cur ? 'residential address' : 'working location'} of the employee is: ${esc(addr)}.</p>
    <p>This letter is issued at the request of the employee for the purpose of ${esc(purpose.toLowerCase())}.</p>`, true)}
    <p class="small muted">Route: ${S.routing.letter.split(',').map(s => STG[s]).join(' → ')}. The signed letter is released after final approval.</p>
    <div class="row"><button class="btn pri" data-act="letter-send" data-p="${esc(purpose)}">Submit for approval</button><button class="btn" data-act="close">Cancel</button></div>`
};

/* ---- C. education and previous employment records ---- */
S.edu = {}; S.pemp = {}; S.pkg = {}; S.sign = {}; let recId = 1;
const SIGN = ['Letter of appointment cum employment agreement', 'Non-disclosure agreement (Annexure B)', 'Confidentiality and HIPAA acknowledgement'];
['Address proof', 'Tax and payroll declaration form'].forEach(n => DOCS.push(n));
S.docReq = {}; DOCS.forEach(n => S.docReq[n] = { req: true, ap: n === 'Previous employer relieving letter' ? 'Experienced hires only' : 'All employees' });
function seed7(k, done) {
    S.edu[k] = done ? [{ id: recId++, from: '2015-06', to: '2018-04', inst: 'University of Madras', qual: 'B.Com', doc: 'degree-certificate.pdf', st: 'Approved' }, { id: recId++, from: '2021-01', to: '2021-06', inst: 'AAPC', qual: 'Certified Professional Coder (CPC)', doc: 'cpc-certificate.pdf', st: 'Approved' }] : [];
    S.pemp[k] = done ? [{ id: recId++, from: '2021-08', to: '2025-07', inst: 'Sample RCM Services Pvt Ltd', qual: 'Senior AR Caller', doc: 'relieving-letter.pdf', st: 'Approved' }] : [];
    S.pkg[k] = { st: done ? 'Completed' : 'Draft', fresher: false, hist: done ? [{ t: fmt(E[k].doj), who: 'HR Manager', m: 'Onboarding completed' }] : [{ t: fmt(E[k].doj), who: 'HR Manager', m: 'Onboarding access issued' }] };
    S.sign[k] = SIGN.map(() => done ? { on: fmt(E[k].doj), name: E[k].name } : null);
    DOCS.forEach(n => { if (!S.docs[k].some(d => d.n === n)) S.docs[k].push({ n, st: done ? 'Verified' : 'Pending', why: '' }) });
}
allEmp().forEach(k => seed7(k, k !== 'E6'));
const _seed0 = seedEmp; seedEmp = function (k, done) { _seed0(k, done); seed7(k, done) };
S.docs.E4.find(d => d.n === 'Address proof').exp = '2026-10-31';
PROFILE.personal.splice(6, 2);
S.empx = {}; const ETYPES = ['Full-time', 'Intern', 'Contract'], ELOCS = ['Chennai office', 'Remote']; const empx = k => S.empx[k] || (S.empx[k] = { type: 'Full-time', loc: 'Chennai office' });
const isReq = (k, n) => { const r = S.docReq[n]; if (!r || !r.req) return false; if (r.ap === 'All employees') return true; if (r.ap === 'Experienced hires only') return S.pemp[k].length > 0; const x = empx(k); return r.ap === 'title:' + E[k].title || r.ap === 'type:' + x.type || r.ap === 'loc:' + x.loc };
const docLabel = (k, d) => d.exp && d.exp < TODAY && d.st !== 'Pending' ? 'Expired' : d.st === 'Verified' ? 'Approved' : d.st === 'Rejected' ? 'Rejected' : d.st === 'Uploaded' ? (['Draft', 'Returned'].includes(S.pkg[k].st) ? 'Uploaded' : 'Pending verification') : isReq(k, d.n) ? 'Required' : 'Optional';
const RK = { edu: ['Education', 'education', 'Institution', 'Qualification or certification'], pemp: ['Previous employment', 'previous employment', 'Company', 'Designation'] };
function recPanel(kd, k, own) {
    const L = RK[kd], list = (kd === 'edu' ? S.edu : S.pemp)[k];
    return `<div class="panel"><div class="row" style="justify-content:space-between"><h3>${L[0]}</h3>${own ? `<button class="btn sm pri" data-act="rec-add" data-k="${kd}">+ Add ${L[1]}</button>` : ''}</div>
  ${list.map(r => `<div class="rowc"><div class="tx"><b>${esc(r.qual)}</b><span>${esc(r.inst)} · ${fmtM(r.from)} to ${fmtM(r.to)}</span><span>Document: ${esc(r.doc)}${r.why ? ' · Reason: ' + esc(r.why) : ''}</span></div>${sp(r.st)}${own ? `<span class="nowrap"><button class="btn sm" data-act="rec-edit" data-k="${kd}" data-id="${r.id}">Edit</button><button class="btn sm" data-act="rec-del" data-k="${kd}" data-id="${r.id}">Delete</button></span>` : ''}</div>`).join('') || `<p class="muted small">No ${L[1]} entered yet.</p>`}
  <p class="small muted">Each entry needs its own supporting document and is checked by HR.</p></div>`}
function recForm(kd, id) {
    const L = RK[kd], r = id ? (kd === 'edu' ? S.edu : S.pemp)[me()].find(x => x.id == id) : null;
    return `<h2>${r ? 'Edit' : 'Add'} ${L[1]}</h2><p class="small muted">Fields marked <span class="req">*</span> are required.</p><div class="form">
   <label class="f">From <span class="req">*</span><input id="rc-from" type="month" value="${r ? r.from : ''}" required></label><label class="f">To <span class="req">*</span><input id="rc-to" type="month" value="${r ? r.to : ''}" required></label>
   <label class="f wide">${L[2]} <span class="req">*</span><input id="rc-inst" value="${r ? esc(r.inst) : ''}" required></label><label class="f wide">${L[3]} <span class="req">*</span><input id="rc-qual" value="${r ? esc(r.qual) : ''}" required></label>
   <label class="f wide">Required document <span class="req">*</span>${r ? ' (on file: ' + esc(r.doc) + '; choose a file only to replace it)' : ''}<input id="rc-file" type="file"></label></div>
   <div class="row"><button class="btn pri" data-act="rec-save" data-k="${kd}" data-id="${id || ''}">Submit for approval</button><button class="btn" data-act="close">Cancel</button></div>`
}
const _profV = VIEWS.profile; VIEWS.profile = () => {
    const k = S.role === 'hr' && S.viewEmp ? S.viewEmp : me(); let h = _profV();
    if ((S.tab.profile || 'personal') === 'personal') h += `<div class="cols">${recPanel('edu', k, k === me())}${recPanel('pemp', k, k === me())}</div>`; return h
};
const NEEDDOC = ['Current address', 'Permanent address', 'Passport and visa', 'Salary bank account', 'Reimbursement bank account', 'PAN', 'Aadhaar'];
const grpOf = g => PROFILE[g.replace(/\d+$/, '')][+g.match(/\d+$/)[0]];
const _editH = editHTML; editHTML = function (g) { let h = _editH(g); if (NEEDDOC.includes(grpOf(g).t)) h = h.replace('Supporting document (if needed)<input id="ed-file" type="file">', 'Required document <span class="req">*</span><input id="ed-file" type="file" required>'); return h };
const _edSave = ACT['ed-save'];

/* ---- D/E. documents and onboarding ---- */
function obState(k) {
    const p = S.pkg[k], d = S.docs[k], miss = d.filter(x => isReq(k, x.n) && (x.st === 'Pending' || x.st === 'Rejected' || docLabel(k, x) === 'Expired')).map(x => x.n);
    const unsigned = SIGN.filter((n, i) => !S.sign[k][i]), unack = S.pol.filter(x => !S.ack[k][x.id]).length, edu = S.edu[k].length > 0, emp = S.pemp[k].length > 0 || p.fresher;
    return { edu, emp, miss, unsigned, unack, ready: edu && emp && !miss.length && !unsigned.length && !unack }
}
const stepRow = (n, st, title, sub, act) => `<div class="stp ${st}"><span class="no">${st === 'done' ? '✓' : n}</span><div class="tx"><b>${title}</b><span>${sub}</span></div>${act || ''}</div>`;
VIEWS.onboard = () => {
    if (S.role === 'emp') {
        const k = me(), p = S.pkg[k], o = obState(k), open = ['Draft', 'Returned'].includes(p.st), rq = S.reqs.filter(r => r.kind === 'onboard' && r.emp === k).pop();
        const s = (ok) => ok ? 'done' : 'now';
        return `<div class="head"><div><h1>Onboarding</h1><p>Complete every step, then submit the package to HR</p></div>${sp(p.st === 'Draft' ? 'Draft' : p.st === 'Submitted' ? (rq ? stLabel(rq) : 'Submitted') : p.st === 'Returned' ? 'Returned for correction' : 'Completed')}</div>
   ${p.st === 'Returned' && rq && rq.why ? `<div class="rule warn"><b>Returned for correction.</b> ${esc(rq.why)} Fix it and submit again.</div>` : ''}
   <div class="panel"><h2>Your onboarding steps</h2>
    ${stepRow(1, 'done', 'Personal and contact information', 'On file. Check it and correct anything that is wrong.', '<a class="btn sm" href="#profile">Open My profile</a>')}
    ${stepRow(2, s(o.edu), 'Education records <span class="req">*</span>', S.edu[k].length + ' entered. Add each qualification or certification with its certificate.', '<a class="btn sm" href="#profile">Add education</a>')}
    ${stepRow(3, s(o.emp), 'Previous employment records <span class="req">*</span>', S.pemp[k].length + ' entered. Add each employer with its relieving or experience letter.', `<label class="row small"><input type="checkbox" id="ob-fresher" ${p.fresher ? 'checked' : ''} ${open ? '' : 'disabled'}> I have no previous employment</label><a class="btn sm" href="#profile">Add employment</a>`)}
    ${stepRow(4, s(!o.miss.length), 'Mandatory documents <span class="req">*</span>', o.miss.length ? o.miss.length + ' still needed: ' + esc(o.miss.join(', ')) : 'All required documents are uploaded.')}
    ${stepRow(5, s(!o.unsigned.length && !o.unack), 'Review and sign company documents <span class="req">*</span>', (SIGN.length - o.unsigned.length) + ' of ' + SIGN.length + ' signed · ' + (S.pol.length - o.unack) + ' of ' + S.pol.length + ' policies acknowledged', o.unack ? '<a class="btn sm" href="#policies">Open policies</a>' : '')}
    ${stepRow(6, p.st === 'Draft' || p.st === 'Returned' ? (o.ready ? 'now' : '') : 'done', 'Submit the complete package', open ? (o.ready ? 'Everything is in place.' : 'Submission is blocked until steps 2 to 5 are complete.') : 'Submitted to HR.', open ? `<button class="btn pri" data-act="ob-submit" ${o.ready ? '' : 'aria-disabled="true"'}>Submit to HR</button>` : '')}
    ${stepRow(7, p.st === 'Completed' ? 'done' : p.st === 'Submitted' ? 'now' : '', 'HR verification and approval', p.st === 'Completed' ? 'Onboarding completed. Welcome aboard.' : p.st === 'Submitted' ? 'With ' + (rq ? STG[stageOf(rq)] : 'HR') + ' now. Route: ' + S.routing.onboard.split(',').map(x => STG[x]).join(' → ') + '.' : 'Starts after you submit.')}</div>
   <div class="cols"><div class="panel"><h2>Documents</h2>${tblH(['Document', 'Status', 'Upload'], S.docs[k].map((d, i) => { const l = docLabel(k, d); return [esc(d.n) + (isReq(k, d.n) ? ' <span class="req">*</span>' : ''), sp(l) + (d.why ? `<br><span class="small muted">Reason: ${esc(d.why)}</span>` : '') + (d.exp ? `<br><span class="small muted">Valid until ${fmt(d.exp)}</span>` : ''), ['Required', 'Optional', 'Rejected', 'Expired'].includes(l) ? `<input type="file" class="doc-up" id="doc-up-${i}" data-doc="${i}" aria-label="Upload ${esc(d.n)}">` : '<span class="muted">—</span>'] }))}
     <p class="small muted"><span class="req">*</span> Required. The package cannot be submitted until every required document is uploaded.</p></div>
    <div class="panel"><h2>Company documents to sign</h2>${SIGN.map((n, i) => `<div class="rowc"><div class="tx"><b>${n} <span class="req">*</span></b><span>${S.sign[k][i] ? 'Signed by ' + esc(S.sign[k][i].name) + ' on ' + S.sign[k][i].on : 'Read the document issued with your offer, then sign here.'}</span></div>${S.sign[k][i] ? sp('Signed') : `<button class="btn sm pri" data-act="sign-open" data-i="${i}">Review and sign</button>`}</div>`).join('')}
     <h3>Background verification</h3>${tblH(['Check', 'Status'], CHECKS.map(c => [c, pill(S.bgv[k][c])]))}</div></div>
   <div class="panel"><h2>Completion history</h2>${tblH(['When', 'Who', 'What happened'], p.hist.slice().reverse().map(x => [x.t, esc(x.who), esc(x.m)]))}</div>`
    }
    const hr = S.role === 'hr', tab = hr ? (S.tab.onboard || 'track') : 'track', ks = scopeEmp(), cur = S.tab.obEmp || PP.firstEmp();
    let body;
    if (tab === 'track') body = `<div class="panel">${tblH(['Employee', 'Joined', 'Package', 'Education#', 'Employment#', 'Required documents', 'Signed#', 'BGV'], ks.map(e => { const rqd = S.docs[e].filter(d => isReq(e, d.n)); return [nm(e), fmt(E[e].doj), sp(S.pkg[e].st === 'Returned' ? 'Returned for correction' : S.pkg[e].st), S.edu[e].length, S.pemp[e].length, rqd.filter(d => docLabel(e, d) === 'Approved').length + ' of ' + rqd.length + ' approved', S.sign[e].filter(Boolean).length + ' / ' + SIGN.length, pill(bgvAll(e))] }))}</div>`;
    else {
        const p = S.pkg[cur], can = p.st !== 'Draft'; body = `<div class="panel"><div class="row" style="justify-content:space-between">${empSel('ob-emp', 'obEmp', cur, allEmp())}<label class="f">Employment type<select class="exs" id="ex-type" data-f="type">${ETYPES.map(t => `<option ${empx(cur).type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">Location<select class="exs" id="ex-loc" data-f="loc">${ELOCS.map(t => `<option ${empx(cur).loc === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><span>Package: ${sp(p.st === 'Returned' ? 'Returned for correction' : p.st)}</span></div>
    ${can ? '' : '<div class="rule">Not yet submitted by the employee. Verification opens once the package is submitted.</div>'}
    ${tblH(['Document', 'Status', 'Decision'], S.docs[cur].map((d, i) => { const l = docLabel(cur, d); return [esc(d.n) + (isReq(cur, d.n) ? ' <span class="req">*</span>' : ''), sp(l) + (d.why ? `<br><span class="small muted">Reason: ${esc(d.why)}</span>` : ''), d.st === 'Uploaded' && can ? `<button class="btn pri sm" data-act="doc-ok" data-i="${i}">Approve</button> <button class="btn sm" data-act="doc-rej" data-i="${i}">Reject or request replacement</button>` : l === 'Expired' ? '<span class="small muted">Employee must upload a current copy</span>' : ''] }))}
    <h3>Signed company documents</h3>${tblH(['Document', 'Signed'], SIGN.map((n, i) => [n, S.sign[cur][i] ? sp('Signed') + ' ' + S.sign[cur][i].on : sp('Not signed')]))}
    <p class="small muted">Education: ${S.edu[cur].length} record(s). Previous employment: ${S.pemp[cur].length} record(s). Each is approved as its own request in the Approvals center, and the whole package is approved there once the documents are in order.</p>
    <h3>Completion history</h3>${tblH(['When', 'Who', 'What happened'], p.hist.slice().reverse().map(x => [x.t, esc(x.who), esc(x.m)]))}</div>`
    }
    return `<div class="head"><div><h1>Onboarding</h1><p>New joiner progress from access issued to completion</p></div></div>${hr ? tabsH('onboard', [['track', 'New joiner tracker'], ['verify', 'Document verification']], tab) : ''}${body}`;
};

/* ---- F. offboarding ---- */
const CLR = { IT: 'IT · system access removed', Finance: 'Finance · no dues', HR: 'HR', Admin: 'Admin' };
const exH = (x, m) => { (x.hist = x.hist || []).push({ t: stamp(), who: E[me()].name, m }) };
const exReady = x => x.lwd && Object.values(x.clear).every(Boolean) && x.assets && x.handover;
function exLetter(x, kd) {
    const e = E[x.emp]; return sheet(`${refLine()}<p><b>${kd === 'rel' ? 'RELIEVING LETTER' : 'EXPERIENCE LETTER'}</b></p>
  ${kd === 'rel' ? `<p>This is to confirm that ${esc(e.name)} (Employee ID ${e.id}), employed with Medicount Management Private Limited as ${esc(e.title)} since ${fmtL(e.doj)}, has been relieved from the services of the company at the close of working hours on ${fmtL(x.lwd)}.</p><p>All company property has been returned and no dues are outstanding.</p>`
            : `<p>This is to certify that ${esc(e.name)} (Employee ID ${e.id}) worked with Medicount Management Private Limited as ${esc(e.title)} from ${fmtL(e.doj)} to ${fmtL(x.lwd)}.</p><p>We wish them success in their future work.</p>`}`, true)
}
VIEWS.exits = () => {
    if (S.role === 'emp') {
        const k = me(), x = S.exits.find(x => x.emp === k);
        return `<div class="head"><div><h1>Offboarding</h1><p>Notice period: ${S.cfg.notice} days</p></div></div>${x ? `<div class="panel"><h2>Your resignation</h2><dl class="kv"><dt>Submitted</dt><dd>${fmt(x.resigned)}</dd><dt>Last day per notice period</dt><dd>${fmt(x.lwdNotice)}</dd><dt>Approved last day</dt><dd>${x.lwd ? fmt(x.lwd) : 'Awaiting your manager'}</dd><dt>Status</dt><dd>${sp(x.st)}</dd></dl>
      ${tblH(['Offboarding step', 'Status'], [['Handover to your manager', sp(x.handover ? 'Confirmed' : 'Pending')]].concat(Object.keys(x.clear).map(d => [CLR[d], sp(x.clear[d] ? 'Cleared' : 'Pending')]), [['Assets returned', sp(x.assets ? 'Confirmed' : 'Pending')], ['Relieving letter', sp(x.letters && x.letters.rel ? 'Issued ' + x.letters.rel : 'Not issued yet')], ['Experience letter', sp(x.letters && x.letters.exp ? 'Issued ' + x.letters.exp : 'Not issued yet')]]))}${x.st === 'Pending acceptance' ? '<div><button class="btn" data-act="ex-withdraw">Withdraw resignation</button></div>' : ''}</div>` :
            `<div class="panel"><h2>Submit resignation</h2><div class="form"><label class="f">Requested last working day <span class="req">*</span><input id="rs-lwd" type="date" value="${addD(TODAY, S.cfg.notice)}"></label><label class="f">Reason for leaving<select id="rs-why"><option>Better opportunity</option><option>Higher studies</option><option>Relocation</option><option>Personal</option><option>Other</option></select></label><label class="f wide">Comments<textarea id="rs-note"></textarea></label></div><div><button class="btn pri" data-act="ex-resign">Submit resignation</button></div><p class="small muted">This goes to your reporting manager and HR, and opens the offboarding checklist.</p></div>`}`
    }
    const tab = S.tab.exit || 'accept', x = exCur(), tabs = [['accept', 'Resignation acceptance'], ['handover', 'Handover'], ['clear', 'Clearance and no dues'], ['asset', 'Asset clearance'], ['quest', 'Exit questionnaire'], ['letters', 'Relieving and experience letters']];
    if (!x) return `<div class="head"><div><h1>Offboarding</h1></div></div><div class="panel"><p class="muted">No resignations on record.</p></div>`;
    const e = E[x.emp]; let body; x.letters = x.letters || {};
    if (tab === 'accept') body = tblH(['Employee', 'Resigned', 'Last day per notice', 'Approved last day', 'Initiated by', 'Status', ''], S.exits.map((y, i) => [nm(y.emp), fmt(y.resigned), fmt(y.lwdNotice), y.lwd ? fmt(y.lwd) : `<input id="ex-lwd-${i}" type="date" value="${y.lwdNotice}" aria-label="Approved last day">`, y.by, sp(y.st), (y.lwd ? '' : `<button class="btn pri sm" data-act="ex-accept" data-i="${i}">Accept</button> `) + `<button class="btn sm" data-act="ex-sel" data-i="${i}">${S.exits.indexOf(x) === i ? 'Selected' : 'Select'}</button>`])) + `<p class="small muted">Select a row, then work through the other tabs for that person.</p>`;
    if (tab === 'handover') body = x.handover ? `<p>${sp('Confirmed')} Handover confirmed on ${x.handover}.</p>` : `<p>Confirm that work, open items and knowledge have been handed over before the last day.</p><label class="f">Handed over to <span class="req">*</span><input id="ex-ho" placeholder="Name of the colleague taking over"></label><div><button class="btn pri" data-act="ex-handover">Confirm handover</button></div>`;
    if (tab === 'clear') body = `<p>Each department signs off before the final settlement.</p>${Object.keys(x.clear).map(d => `<label class="row"><input type="checkbox" id="ex-c-${d}" data-act="ex-clear" data-d="${d}" ${x.clear[d] ? 'checked' : ''}> ${CLR[d]} ${sp(x.clear[d] ? 'Cleared' : 'Pending')}</label>`).join('')}`;
    if (tab === 'asset') body = tblH(['Asset', 'Serial no.', 'Asset tag', 'Returned'], ASSETS[x.emp].map(a => [esc(a.k + ' · ' + a.m), esc(a.sn), a.tag, sp(x.assets ? 'Confirmed' : 'Pending')]), 'No assets were issued.') + (x.assets ? '' : '<div><button class="btn pri" data-act="ex-asset">Confirm all assets returned</button></div>');
    if (tab === 'quest') body = x.q ? `<p>${sp('Completed')} Rehire eligibility recorded as <b>${esc(x.q)}</b>.</p>` :
        `<p class="muted">Filled by the reporting manager once the employee exits.</p>${EXQ.map((g, i) => `<h3>${i + 1}. ${g[0]}</h3><div class="yn">${g[1].map((o, j) => `<fieldset><legend>${o}</legend><div class="row"><label><input type="radio" name="q${i}${j}" id="q${i}${j}y" checked> Yes</label><label><input type="radio" name="q${i}${j}" id="q${i}${j}n"> No</label></div></fieldset>`).join('')}</div>`).join('')}
    <label class="f">8. Additional inputs<textarea id="ex-add"></textarea></label><label class="f" style="max-width:320px">Eligible for rehire?<select id="ex-rehire"><option>Yes</option><option>No, do not rehire</option></select></label><div><button class="btn pri" data-act="ex-quest">Submit questionnaire</button></div>`;
    if (tab === 'letters') body = exReady(x) ? ['rel', 'exp'].map(kd => `<div class="rowc"><div class="tx"><b>${kd === 'rel' ? 'Relieving letter' : 'Experience letter'}</b><span>${x.letters[kd] ? 'Issued ' + x.letters[kd] : 'Ready to issue on company letterhead'}</span></div>${x.letters[kd] ? sp('Issued') : ''}<button class="btn sm${x.letters[kd] ? '' : ' pri'}" data-act="ex-letter" data-k="${kd}">${x.letters[kd] ? 'View' : 'Preview and issue'}</button></div>`).join('') : `<div class="rule">Letters can be issued once the last day is approved and the handover, every clearance and the asset return are complete.</div>${tblH(['Still needed', 'Status'], [['Approved last day', sp(x.lwd ? 'Done' : 'Pending')], ['Handover', sp(x.handover ? 'Done' : 'Pending')], ['All clearances', sp(Object.values(x.clear).every(Boolean) ? 'Done' : 'Pending')], ['Assets returned', sp(x.assets ? 'Done' : 'Pending')]])}`;
    return `<div class="head"><div><h1>Offboarding</h1><p>Working on: ${esc(e.name)} (${e.id}) · ${sp(x.st)}</p></div></div>${tabsH('exit', tabs, tab)}<div class="panel">${body}</div>
  <div class="panel"><h2>Completion history</h2>${tblH(['When', 'Who', 'What happened'], (x.hist || []).slice().reverse().map(h => [h.t, esc(h.who), esc(h.m)]), 'Nothing recorded yet for this exit.')}</div>`;
};

/* ---- administration: routing and document requirements ---- */
const _admV7 = VIEWS.admin; VIEWS.admin = () => {
    const tab = S.tab.admin || 'rules', extra = '<button role="tab" aria-selected="' + (tab === 'route') + '" data-act="tab" data-v="admin" data-t="route">Approval routing</button><button role="tab" aria-selected="' + (tab === 'docs') + '" data-act="tab" data-v="admin" data-t="docs">Documents and letters</button>';
    if (tab !== 'route' && tab !== 'docs') return _admV7().replace('data-t="log">Audit log</button>', 'data-t="log">Audit log</button>' + extra);
    const titles = [...new Set(allEmp().map(e => E[e].title))];
    const body = tab === 'route' ? `<div class="panel"><h2>Approval routing</h2><p class="muted">Choose who approves each type of request. A change applies to requests raised from now on.</p>
    ${tblH(['Request type', 'Approval route', 'Employee sees'], Object.keys(S.routing).map(k => [`<b>${KIND[k]}</b>`, `<select class="rk" id="rk-${k}" data-k="${k}" aria-label="Route for ${KIND[k]}">${Object.entries(ROUTES).map(([v, l]) => `<option value="${v}" ${v === S.routing[k] ? 'selected' : ''}>${l}</option>`).join('')}</select>`, S.routing[k].split(',').map(s => STG[s] + ' review').join(' → ') + ' → Approved']))}
    <p class="small muted">Statuses shown to the employee: Draft, Submitted, Department Manager review, HR review, Super Admin review, Approved, Rejected, Returned for correction.</p></div>`
        : `<div class="panel"><h2>Mandatory documents</h2><p class="muted">Tick the documents every joiner must upload, and who each applies to: everyone, experienced hires, or one role, employment type or location. Onboarding cannot be submitted while a required document is missing.</p>
    ${tblH(['Document', 'Required', 'Applies to'], DOCS.map((n, i) => [esc(n), `<input type="checkbox" class="dq" id="dq-${i}" data-n="${esc(n)}" ${S.docReq[n].req ? 'checked' : ''} aria-label="${esc(n)} required">`, `<select class="da" id="da-${i}" data-n="${esc(n)}" aria-label="${esc(n)} applies to"><option ${S.docReq[n].ap === 'All employees' ? 'selected' : ''}>All employees</option><option ${S.docReq[n].ap === 'Experienced hires only' ? 'selected' : ''}>Experienced hires only</option>${[['title', 'Role', titles], ['type', 'Employment type', ETYPES], ['loc', 'Location', ELOCS]].map(([p, l, a]) => `<optgroup label="${l}">${a.map(t => `<option value="${p}:${esc(t)}" ${S.docReq[n].ap === p + ':' + t ? 'selected' : ''}>${esc(t)} only</option>`).join('')}</optgroup>`).join('')}</select>`]))}
    <div class="form"><label class="f wide">Add a document to the list<input id="nd-name" placeholder="e.g. Signed bonus acknowledgement"></label></div><div><button class="btn pri" data-act="doc-add">Add document</button></div></div>
    <div class="panel"><h2>Letters</h2><label class="row"><input type="checkbox" id="cf-wm" ${S.cfg.wm ? 'checked' : ''}> Show a faint company-name watermark on letters and forms</label><p class="small muted">Letters and the personal information form use the Medicount letterhead, a reference number, a long-form date, the authorised-signatory block and a page footer.</p></div>`;
    return `<div class="head"><div><h1>Administration</h1><p>Rules that drive the rest of the portal</p></div></div>${tabsH('admin', [['rules', 'Company and rules'], ['hol', 'Holiday calendar'], ['roles', 'Roles and access'], ['log', 'Audit log']], tab).replace('</div>', extra + '</div>')}${body}`
};
const _scopeV = VIEWS.scope; VIEWS.scope = () => _scopeV() + `<div class="panel"><h2>Director / HR review, 13 Nov 2026</h2>${tblH(['#', 'Recommendation', 'Where it is now', 'Status'], [
    [1, '<b>Approval routing</b> by request type, HR and Director', 'Administration → Approval routing; Super Admin review; status labels on every request', sp('Done in prototype')],
    [2, '<b>Letterhead previews</b> with branding and print-ready layout', 'My profile → Documents and letters; Offboarding → letters; watermark switch in Administration', sp('Done in prototype')],
    [3, '<b>Multiple education and employment</b> entries', 'My profile → Personal: add, edit, delete, each with its own document', sp('Done in prototype')],
    [4, '<b>Mandatory documents</b> block submission', 'Onboarding; requirements set in Administration → Documents and letters', sp('Done in prototype')],
    [5, '<b>Onboarding and offboarding</b> workflow', 'Onboarding (seven steps, signing, history); Offboarding (handover, no dues, access removal, letters, history)', sp('Done in prototype')]])}
  <p class="small muted">Still for senior management: which requests need the Director, the final letterhead design, and the standard document lists. Downloading and printing the letters needs the live build.</p></div>`;

/* ---- actions ---- */
Object.assign(ACT, {
    refer: () => openReason('return'), reject: () => openReason('reject'),
    'refer-send': () => {
        const w = $('#rf-why').value.trim(); if (!w) return toast('Enter a reason first.'); const mode = S.tab.rmode, ids = [...document.querySelectorAll('.apc:checked')].map(c => c.value); S.tab.refer = false; S.sel = []; decide(false, w);
        if (mode === 'reject') { ids.forEach(v => { const [t, id] = v.split(':'), r = t === 'r' && S.reqs.find(x => x.id == id); if (r) { r.st = 'Rejected'; r.synced = false } }); log('Rejected ' + ids.length + ' request(s) · ' + w); syncAfter(); render(); toast(ids.length + ' rejected.') }
    },
    'dash-refer': d => { S.sel = ['r:' + d.id]; S.tab.appr = 'req'; S.tab.refer = true; S.tab.rmode = 'return'; location.hash = 'approvals' },
    'ed-save': d => { if (NEEDDOC.includes(grpOf(d.g).t) && !$('#ed-file').files.length) return toast('Attach the required document before submitting.'); _edSave(d) },
    'rec-add': d => dlg(recForm(d.k)), 'rec-edit': d => dlg(recForm(d.k, d.id)),
    'rec-save': d => {
        const k = me(), list = (d.k === 'edu' ? S.edu : S.pemp)[k], v = { from: $('#rc-from').value, to: $('#rc-to').value, inst: $('#rc-inst').value.trim(), qual: $('#rc-qual').value.trim() }, f = $('#rc-file').files[0], r = d.id ? list.find(x => x.id == d.id) : null;
        if (!v.from || !v.to || !v.inst || !v.qual) return toast('Fill in every required field.'); if (v.to < v.from) return toast('The end date is before the start date.'); if (!r && !f) return toast('Attach the required document.');
        let rec = r; if (r) Object.assign(r, v, { doc: f ? f.name : r.doc, st: 'Pending verification', why: '' }); else { rec = Object.assign({ id: recId++, doc: f.name, st: 'Pending verification' }, v); list.push(rec) }
        $('#dlg').close(); addReq('profile', RK[d.k][0] + ' · ' + v.qual, v.inst + ' · ' + fmtM(v.from) + ' to ' + fmtM(v.to) + ' · document attached', { rec: [d.k, rec.id] }); toast('Sent to HR for verification.'); render()
    },
    'rec-del': d => {
        const k = me(), list = (d.k === 'edu' ? S.edu : S.pemp)[k], i = list.findIndex(x => x.id == d.id), r = list[i];
        if (r.st === 'Approved') { r.st = 'Removal requested'; addReq('profile', 'Remove ' + RK[d.k][1] + ' · ' + r.qual, 'Employee asked to delete this record', { rec: [d.k, r.id], del: true }); toast('Removal sent to HR for approval.') }
        else { list.splice(i, 1); S.reqs = S.reqs.filter(x => !(x.data && x.data.rec && x.data.rec[0] === d.k && x.data.rec[1] === r.id && x.st === 'Pending')); log('Deleted ' + RK[d.k][1] + ' record: ' + r.qual); toast('Record deleted.') } render()
    },
    'sign-open': d => dlg(`<h2>${SIGN[+d.i]}</h2><p>The full document was issued to you by HR with your offer package. Read it before you sign.</p><p class="small muted">By signing you confirm that you have read this document and agree to it.</p>
   <label class="f">Type your full name to sign <span class="req">*</span><input id="sg-name" autocomplete="name"></label><label class="row"><input type="checkbox" id="sg-ok"> I have read the document and agree to it</label>
   <div class="row"><button class="btn pri" data-act="sign-save" data-i="${d.i}">Sign</button><button class="btn" data-act="close">Cancel</button></div>`),
    'sign-save': d => {
        const k = me(), n = $('#sg-name').value.trim(); if (n.toLowerCase() !== E[k].name.toLowerCase()) return toast('Type your full name exactly as on your record: ' + E[k].name + '.'); if (!$('#sg-ok').checked) return toast('Tick the box to confirm you have read it.');
        S.sign[k][+d.i] = { on: stamp(), name: n }; S.pkg[k].hist.push({ t: stamp(), who: E[k].name, m: 'Signed: ' + SIGN[+d.i] }); $('#dlg').close(); log('Signed ' + SIGN[+d.i]); toast('Signed.'); render()
    },
    'ob-submit': () => {
        const k = me(), o = obState(k), p = S.pkg[k]; if (!o.ready) { const m = []; if (!o.edu) m.push('add an education record'); if (!o.emp) m.push('add previous employment or tick that you have none'); if (o.miss.length) m.push('upload ' + o.miss.length + ' required document(s)'); if (o.unsigned.length) m.push('sign ' + o.unsigned.length + ' company document(s)'); if (o.unack) m.push('acknowledge ' + o.unack + ' policy(ies)'); return toast('Cannot submit yet: ' + m.join('; ') + '.') }
        p.st = 'Submitted'; p.hist.push({ t: stamp(), who: E[k].name, m: 'Submitted the onboarding package' }); addReq('onboard', 'Onboarding package · ' + E[k].name, S.docs[k].filter(d => d.st !== 'Pending').length + ' documents · ' + S.edu[k].length + ' education · ' + S.pemp[k].length + ' employment · ' + SIGN.length + ' signed', {}); toast('Package submitted to HR.'); render()
    },
    'doc-add': () => { const n = $('#nd-name').value.trim(); if (!n) return toast('Type the document name.'); if (DOCS.includes(n)) return toast('That document is already on the list.'); DOCS.push(n); S.docReq[n] = { req: true, ap: 'All employees' }; Object.keys(S.docs).forEach(k => S.docs[k].push({ n, st: 'Pending', why: '' })); log('Added mandatory document: ' + n); toast('Added. New joiners must upload it.'); render() },
    'ex-handover': () => { const x = exCur(), to = $('#ex-ho').value.trim(); if (!to) return toast('Enter who the work was handed to.'); x.handover = stamp(); exH(x, 'Handover confirmed, to ' + to); log('Confirmed handover for ' + E[x.emp].name); toast('Handover confirmed.'); render() },
    'ex-letter': d => { const x = exCur(); if (!x.letters[d.k]) refNo++; dlg(`<h2>${d.k === 'rel' ? 'Relieving letter' : 'Experience letter'}</h2>${exLetter(x, d.k)}<div class="row">${x.letters[d.k] ? '' : `<button class="btn pri" data-act="ex-issue" data-k="${d.k}">Issue letter</button>`}<button class="btn" data-act="close">Close</button></div>`) },
    'ex-issue': d => { const x = exCur(); x.letters[d.k] = stamp(); exH(x, (d.k === 'rel' ? 'Relieving' : 'Experience') + ' letter issued'); log('Issued ' + (d.k === 'rel' ? 'relieving' : 'experience') + ' letter to ' + E[x.emp].name); $('#dlg').close(); toast('Letter issued.'); render() }
});
[['ex-accept', 'Resignation accepted'], ['ex-asset', 'All assets confirmed returned'], ['ex-quest', 'Exit questionnaire submitted']].forEach(([a, m]) => { const f = ACT[a]; ACT[a] = (d, el) => { const x = a === 'ex-accept' ? S.exits[+d.i] : exCur(); f(d, el); exH(x, m + (a === 'ex-accept' ? ', last day ' + fmt(x.lwd) : '')) } });
const _exClr7 = ACT['ex-clear']; ACT['ex-clear'] = (d, el) => { exH(exCur(), CLR[d.d] + (el.checked ? ' cleared' : ' reopened')); _exClr7(d, el) };
const _exRes = ACT['ex-resign']; ACT['ex-resign'] = () => { _exRes(); const x = S.exits[S.exits.length - 1]; exH(x, 'Resignation submitted') };
['doc-ok', 'doc-rej-send'].forEach(a => { const f = ACT[a]; ACT[a] = d => { const k = S.tab.obEmp || PP.firstEmp(), n = S.docs[k][+d.i].n, w = a === 'doc-rej-send' && $('#dr-why') ? $('#dr-why').value.trim() : ''; f(d); const st = S.docs[k][+d.i].st; if ((a === 'doc-ok' && st === 'Verified') || (a !== 'doc-ok' && st === 'Rejected')) S.pkg[k].hist.push({ t: stamp(), who: E[me()].name, m: (a === 'doc-ok' ? 'Approved: ' : 'Rejected: ') + n + (w ? ' · ' + w : '') }) } });
document.addEventListener('change', e => {
    const t = e.target;
    if (t.classList.contains('rk')) { S.routing[t.dataset.k] = t.value; log('Approval route for ' + KIND[t.dataset.k].toLowerCase() + ' set to ' + ROUTES[t.value]); toast('Route saved. It applies to new requests.'); render() }
    if (t.classList.contains('dq')) { S.docReq[t.dataset.n].req = t.checked; log((t.checked ? 'Made required: ' : 'Made optional: ') + t.dataset.n); render() }
    if (t.classList.contains('da')) { S.docReq[t.dataset.n].ap = t.value; log('Document ' + t.dataset.n + ' now applies to ' + t.value.replace(/^\w+:/, '')); render() }
    if (t.classList.contains('exs')) { const k = S.tab.obEmp || PP.firstEmp(); empx(k)[t.dataset.f] = t.value; log('Set ' + (t.dataset.f === 'type' ? 'employment type' : 'location') + ' of ' + E[k].name + ' to ' + t.value); render() }
    if (t.id === 'ob-fresher') { S.pkg[me()].fresher = t.checked; render() }
    if (t.id === 'cf-wm') { S.cfg.wm = t.checked; log('Letter watermark turned ' + (t.checked ? 'on' : 'off')) }
});
ACT['monitor-filter'] = d => { S.tab.monitorFilter = d.filter; render() };
ACT['monitor-reset'] = () => { S.tab.monitorFilter = 'All'; S.tab.monitorSearch = ''; render() };
document.addEventListener('change', e => { if (e.target.id === 'monitor-search') { S.tab.monitorSearch = e.target.value; render() } if (e.target.id === 'monitor-filter') { S.tab.monitorFilter = e.target.value; render() } });
PP.ready();
