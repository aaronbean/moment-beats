const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const npm = process.env.npm_execpath;

if (!npm) {
    throw new Error('Run this check via npm run test:package');
}

const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'moment-beats-consumer-'));

function runNpm(args, cwd) {
    return execFileSync(process.execPath, [ npm, ...args ], { cwd, encoding: 'utf8' });
}

function pack(directory) {
    const output = runNpm([ 'pack', '--json', '--ignore-scripts', '--pack-destination', temporaryDirectory, directory ], root);
    return path.join(temporaryDirectory, JSON.parse(output)[0].filename);
}

try {
    const packageTarball = pack(root);
    const momentTarball = pack(path.dirname(require.resolve('moment/package.json')));
    fs.writeFileSync(path.join(temporaryDirectory, 'package.json'), '{"private":true}');
    runNpm([
        'install',
        '--offline',
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--package-lock=false',
        packageTarball,
        momentTarball,
    ], temporaryDirectory);

    execFileSync(process.execPath, [ '-e', `
        const assert = require('node:assert/strict');
        const moment = require('moment');
        const beats = require('moment-beats');
        assert.equal(beats, moment);
        assert.equal(beats.utc('2026-12-23T11:00:00Z').beats(), '@500');
        assert.equal(beats.fromBeats(500, '2026-12-23T00:00:00Z').utc().format('HH:mm:ss'), '11:00:00');
    ` ], { cwd: temporaryDirectory, stdio: 'inherit' });

    fs.writeFileSync(path.join(temporaryDirectory, 'consumer.ts'), `
        import beats = require('moment-beats');
        import moment = require('moment');
        const instance: moment.Moment = beats.utc('2026-12-23T11:00:00Z');
        const formatted: string = instance.beats(true);
        const parsed: moment.Moment = beats.fromBeats(500);
        // @ts-expect-error Invalid beat inputs must be rejected.
        beats.fromBeats({});
        void formatted;
        void parsed;
    `);
    for (const compiler of [ 'typescript', 'typescript5' ]) {
        const manifest = require.resolve(`${compiler}/package.json`);
        execFileSync(process.execPath, [
            path.join(path.dirname(manifest), require(manifest).bin.tsc),
            '--noEmit',
            '--strict',
            '--module',
            'Node16',
            '--moduleResolution',
            'Node16',
            'consumer.ts',
        ], { cwd: temporaryDirectory, stdio: 'inherit' });
    }

    assert.ok(fs.existsSync(path.join(temporaryDirectory, 'node_modules', 'moment-beats', 'LICENSE')));
    console.log('Packed CommonJS and TypeScript consumer checks passed');
} finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
