const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const moment = require('moment');

require('./index');

test('formats integer and centibeats at midnight', () => {
    const midnightBMT = moment.utc('2026-12-23T23:00:00Z');

    assert.equal(midnightBMT.beats(), '@000');
    assert.equal(midnightBMT.beats(true), '@000.00');
    assert.equal(midnightBMT.format('[@]BBB'), '@000');
    assert.equal(midnightBMT.format('[@]BBB.BB'), '@000.00');
    assert.equal(midnightBMT.format('[@]B'), '@0');
});

test('formats noon and custom tokens in a larger string', () => {
    const noonBMT = moment.utc('2026-12-23T11:00:00Z');

    assert.equal(noonBMT.beats(), '@500');
    assert.equal(noonBMT.format('YYYY-MM-DD [@]BBB'), '2026-12-23 @500');
    assert.equal(noonBMT.format('[@]B / [@]BBB / [@]BBB.BB'), '@500 / @500 / @500.00');
});

test('does not alter escaped literals', () => {
    const noonBMT = moment.utc('2026-12-23T11:00:00Z');

    assert.equal(noonBMT.format('[BBB] [@]BBB'), 'BBB @500');
    assert.equal(noonBMT.format('[BBB.BB] [B]'), 'BBB.BB B');
    assert.equal(noonBMT.format('\\B [@]BBB'), 'B @500');
    assert.equal(noonBMT.format('\\BBB'), 'BBB');
    assert.equal(noonBMT.format('\\\\BBB'), '500');
});

test('pads integer beats and supports centibeats', () => {
    assert.equal(moment.utc('2026-12-23T23:00:00Z').format('[@]BBB'), '@000');
    assert.equal(moment.utc('2026-12-23T23:00:04.32Z').format('[@]BBB.BB'), '@000.05');
});

test('parses beat values from a reference date', () => {
    const fromBeats = moment.fromBeats('@500', '2026-12-23T00:00:00Z');

    assert.equal(fromBeats.utc().format('HH:mm:ss'), '11:00:00');
});

test('rounds reverse conversions to the nearest millisecond, including midnight', () => {
    const reference = '2026-12-23T00:00:00+01:00';
    assert.equal(moment.fromBeats(999.99999, reference).toISOString(), '2026-12-23T22:59:59.999Z');
    assert.equal(moment.fromBeats(999.999999, reference).toISOString(), '2026-12-23T23:00:00.000Z');
});

test('accepts numeric beat values', () => {
    assert.equal(moment.fromBeats(0, '2026-12-23T00:00:00Z').utc().format('HH:mm:ss'), '23:00:00');
    assert.equal(moment.fromBeats(999, '2026-12-23T00:00:00Z').isValid(), true);
});

test('rejects invalid beat values', () => {
    assert.equal(moment.fromBeats('@1000').isValid(), false);
    assert.equal(moment.fromBeats('-1').isValid(), false);
    assert.equal(moment.fromBeats('not-a-beat').isValid(), false);
    assert.equal(moment.fromBeats(Number.NaN).isValid(), false);
    for (const value of [ '', '  ', '@', '@ 500', '500junk', '12.3.4', 'Infinity', Infinity, -Infinity, null, false ]) {
        assert.equal(moment.fromBeats(value).isValid(), false, `accepted ${String(value)}`);
    }
    assert.equal(moment.fromBeats(' @5e2 ', '2026-12-23T00:00:00Z').utc().format('HH:mm:ss'), '11:00:00');
});

test('handles invalid Moment instances', () => {
    const invalid = moment.invalid();

    assert.equal(invalid.beats(), 'Invalid date');
    assert.equal(invalid.beats(true), 'Invalid date');
    assert.equal(invalid.format('[@]BBB'), 'Invalid date');
});

test('handles upper formatting boundaries', () => {
    const oneSecondBeforeMidnight = moment.utc('2026-12-24T22:59:59Z');

    assert.equal(oneSecondBeforeMidnight.format('[@]BBB'), '@999');
    assert.equal(oneSecondBeforeMidnight.format('[@]BBB.BB'), '@999.99');
    assert.equal(moment.utc('2026-12-24T22:59:59.567Z').beats(true), '@999.99');
    assert.equal(moment.utc('2026-12-24T22:59:59.568Z').beats(true), '@000.00');
    const lastMillisecond = moment.utc('2026-12-24T22:59:59.999Z');
    assert.equal(lastMillisecond.beats(), '@999');
    assert.equal(lastMillisecond.beats(true), '@000.00');
    assert.equal(lastMillisecond.format('[@]BBB.BB'), '@000.00');
    assert.equal(moment.fromBeats('@999.99', '2026-12-24T00:00:00Z').utc().toISOString(), '2026-12-24T22:59:59.136Z');
});

test('rounds centibeats independently of integer beats', () => {
    const beforeBeat = moment.utc('2026-12-24T23:01:26.399Z');
    const atBeat = moment.utc('2026-12-24T23:01:26.400Z');
    assert.equal(beforeBeat.format('BBB BBB.BB'), '000 001.00');
    assert.equal(atBeat.format('BBB BBB.BB'), '001 001.00');
});

test('rounds exact half-centibeats up', () => {
    const belowHalf = moment.utc('2026-12-23T23:00:24.623Z');
    const atHalf = moment.utc('2026-12-23T23:00:24.624Z');
    assert.equal(belowHalf.beats(true), '@000.28');
    assert.equal(atHalf.beats(true), '@000.29');
    assert.equal(atHalf.format('[@]BBB.BB'), '@000.29');
});

test('parses date-only reference strings in the host local timezone', () => {
    const script = `
        const moment = require('./index');
        console.log(moment.fromBeats(500, '2026-12-23').utc().toISOString());
        console.log(moment.fromBeats(500, '2026-12-23T00:00:00+01:00').utc().toISOString());
    `;
    const output = execFileSync(process.execPath, [ '-e', script ], {
        cwd: __dirname,
        env: { ...process.env, TZ: 'Pacific/Kiritimati' },
        encoding: 'utf8',
    });
    assert.deepEqual(output.trim().split(/\r?\n/), [
        '2026-12-22T11:00:00.000Z',
        '2026-12-23T11:00:00.000Z',
    ]);
});

test('uses fixed UTC+1 across DST, offsets, and leap days', () => {
    for (const date of [ '2026-03-29T11:00:00Z', '2026-10-25T11:00:00Z', '2024-02-29T11:00:00Z' ]) {
        assert.equal(moment.utc(date).beats(), '@500');
    }
    assert.equal(moment.parseZone('2026-03-29T07:00:00-04:00').beats(), '@500');
    assert.equal(moment.fromBeats(500, '2024-02-29T00:00:00Z').utc().toISOString(), '2024-02-29T11:00:00.000Z');
    assert.equal(moment.fromBeats(500, '2026-12-23T23:30:00Z').utc().toISOString(), '2026-12-24T11:00:00.000Z');
    assert.equal(moment.fromBeats(0, 0).utc().toISOString(), '1969-12-31T23:00:00.000Z');
    assert.equal(moment.fromBeats(0, null).isValid(), false);
});

function browserContext() {
    const context = vm.createContext({});
    context.self = context;
    vm.runInContext(fs.readFileSync(require.resolve('moment'), 'utf8'), context);
    return context;
}

test('loads as a browser global', () => {
    const context = browserContext();
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8'), context);

    assert.equal(context.returnExports, context.moment);
    assert.equal(context.moment.utc('2026-12-23T11:00:00Z').beats(), '@500');
});

test('loads through an AMD define function', () => {
    const context = browserContext();
    let dependencies;
    let factory;
    context.define = (deps, callback) => {
        dependencies = Array.from(deps);
        factory = callback;
    };
    context.define.amd = {};
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8'), context);

    assert.deepEqual(dependencies, [ 'moment' ]);
    assert.equal(factory(context.moment), context.moment);
    assert.equal(context.moment.utc('2026-12-23T11:00:00Z').beats(), '@500');
});
