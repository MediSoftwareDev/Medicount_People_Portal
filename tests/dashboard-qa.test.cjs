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
});

test('dashboard shows the saved IST shift as its date-specific US Eastern equivalent', () => {
    const helpers = proto.slice(proto.indexOf('function addD('), proto.indexOf('const dow ='));
    const { easternShiftWindow } = vm.runInNewContext(`${helpers}; ({ easternShiftWindow })`);

    assert.equal(easternShiftWindow('18:30', '03:30', '2026-12-17'), '8:00 AM–5:00 PM US Eastern');
    assert.equal(easternShiftWindow('18:30', '03:30', '2027-07-17'), '9:00 AM–6:00 PM US Eastern');
});

test('onboarding progress and first step are computed independently for each employee', () => {
    const declaration = proto.match(/function obSteps\(k\) \{[\s\S]*?\n\}/);
    assert.ok(declaration, 'obSteps should be present');
    const context = {
        S: {
            docs: { first: [{ st: 'Pending' }, { st: 'Pending' }], second: [{ st: 'Pending' }, { st: 'Pending' }] },
            pol: [{ id: 'policy-1' }],
            ack: { first: { 'policy-1': false }, second: { 'policy-1': false } },
            pkg: { first: { st: 'Draft' }, second: { st: 'Draft' } }
        },
        ASSETS: { first: [], second: [] },
        bgvAll: () => 'Pending'
    };
    const obSteps = vm.runInNewContext(`${declaration[0]}; obSteps`, context);

    const firstBefore = obSteps('first');
    const secondBefore = obSteps('second');
    context.S.pkg.first.st = 'Submitted';
    context.S.docs.first[0].st = 'Verified';
    context.S.docs.first[1].st = 'Verified';
    const firstAfter = obSteps('first');

    assert.equal(firstBefore[0][1], 'Pending');
    assert.equal(firstAfter[0][1], 'Completed');
    assert.equal(firstAfter[1][1], 'Completed');
    assert.equal(secondBefore[0][1], 'Pending');
    assert.equal(obSteps('second')[1][0], 'Documents verified (0 of 2)');
    assert.equal(obSteps('second')[1][1], 'Pending');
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
