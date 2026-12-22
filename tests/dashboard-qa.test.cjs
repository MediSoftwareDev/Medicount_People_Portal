const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const proto = read('wwwroot/proto.js');
const adapter = read('wwwroot/pp.js');

test('employee names and designations normalize casing while preserving acronyms', () => {
    const helpers = adapter.slice(adapter.indexOf('    function displayName'), adapter.indexOf('    function displayDate'));
    const { displayName, displayRole } = vm.runInNewContext(`${helpers}; ({ displayName, displayRole })`);

    assert.equal(displayName('LEON WILSON'), 'Leon Wilson');
    assert.equal(displayName('QA UAT 1203 Employee'), 'QA UAT 1203 Employee');
    assert.equal(displayRole('EPCR SPECIALIST'), 'EPCR Specialist');
    assert.equal(displayRole('RCM MANAGER'), 'RCM Manager');
    assert.equal(displayRole('QA Tester (test Record)'), 'QA Tester (Test Record)');
    assert.equal(displayRole('QA Tester (uat Updated)'), 'QA Tester (UAT Updated)');
});

test('dashboard shows the saved IST shift as its date-specific US Eastern equivalent', () => {
    const helpers = proto.slice(proto.indexOf('function addD('), proto.indexOf('const dow ='));
    const { easternShiftWindow } = vm.runInNewContext(`${helpers}; ({ easternShiftWindow })`);

    assert.equal(easternShiftWindow('18:30', '03:30', '2026-12-17'), '8:00 AM–5:00 PM US Eastern');
    assert.equal(easternShiftWindow('18:30', '03:30', '2027-07-17'), '9:00 AM–6:00 PM US Eastern');
});

test('onboarding progress and first step are computed independently for each employee', () => {
    const stepsSource = proto.match(/function obSteps\(k\) \{[\s\S]*?\n\}/);
    const cardSource = proto.match(/function onboardingCard\(k\) \{[\s\S]*?\n\}/);
    assert.ok(stepsSource, 'obSteps should be present');
    assert.ok(cardSource, 'dashboard onboarding card renderer should be present');
    const context = {
        S: {
            docs: { first: [{ st: 'Pending' }, { st: 'Pending' }], second: [{ st: 'Pending' }, { st: 'Pending' }] },
            pol: [{ id: 'policy-1' }],
            ack: { first: { 'policy-1': false }, second: { 'policy-1': false } },
            pkg: { first: { st: 'Draft' }, second: { st: 'Draft' } }
        },
        E: { first: { name: 'First Employee' }, second: { name: 'Second Employee' } },
        ASSETS: { first: [{ st: 'Issued' }], second: [{ st: 'Issued' }] },
        bgvAll: () => 'Pending',
        esc: value => String(value)
    };
    const { obSteps, onboardingCard } = vm.runInNewContext(`${stepsSource[0]}; ${cardSource[0]}; ({ obSteps, onboardingCard })`, context);

    const firstBefore = onboardingCard('first');
    const secondBefore = onboardingCard('second');
    context.S.pkg.first.st = 'Submitted';
    context.S.docs.first.forEach(document => { document.st = 'Verified'; });
    const firstAfter = onboardingCard('first');
    const secondAfter = onboardingCard('second');

    assert.match(firstBefore, /1 of 5 steps/);
    assert.match(firstBefore, /Next: Joining form submitted/);
    assert.match(firstAfter, /3 of 5 steps/);
    assert.match(firstAfter, /Next: Background verification/);
    assert.equal(secondAfter, secondBefore);
    assert.match(secondAfter, /1 of 5 steps/);
    assert.match(secondAfter, /Next: Joining form submitted/);
    assert.ok(adapter.includes("const PER = ['shift'"));
    assert.ok(adapter.includes("'pkg'"));
    assert.ok(adapter.includes('PER.forEach(c => Object.assign(S[c], by[c] || {}));'));
});

test('profile cards show a matching role label once, and retain employee IDs for normal profiles', () => {
    const helpers = adapter.slice(adapter.indexOf('    function profileIdentity'), adapter.indexOf('    function displayDate'));
    const { profileIdentity } = vm.runInNewContext(`${helpers}; ({ profileIdentity })`, {
        h: value => String(value).replace(/[&<>\"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' }[character]))
    });

    assert.equal(profileIdentity({ title: 'Super Admin', id: 'SUPERADMIN' }), 'Super Admin');
    assert.equal(profileIdentity({ title: 'QA Tester (UAT Updated)', id: 'MC-1203' }), 'MC-1203 · QA Tester (UAT Updated)');
    assert.match(proto, /\$\{esc\(p\.name\)\} · \$\{PP\.profileIdentity\(p\)\}/);
    assert.doesNotMatch(proto, /\$\{esc\(p\.name\)\} · \$\{p\.id\} · \$\{esc\(p\.title\)\}/);
});

test('dashboard metric labels use count-aware nouns and dated holiday days stay padded', () => {
    const helpers = proto.slice(proto.indexOf('const countNoun ='), proto.indexOf('const dow ='));
    const { countNoun } = vm.runInNewContext(`${helpers}; ({ countNoun })`);

    assert.equal(countNoun(1, 'helpdesk ticket'), 'helpdesk ticket');
    assert.equal(countNoun(2, 'helpdesk ticket'), 'helpdesk tickets');
    assert.equal(countNoun(1, 'Background check'), 'Background check');
    assert.match(proto, /countNoun\(ticketsOpen, 'helpdesk ticket'\)/);
    assert.doesNotMatch(proto, /Open helpdesk tickets|Approvals waiting on you|Documents to verify|Background checks open|8:00 AM–5:00 PM US Eastern|Your people workspace/);
    assert.doesNotMatch(proto, /Privacy notice \(draft\)|data-act="privacy"/);
    assert.match(proto, /<b>\$\{day\}<\/b>/);
});
