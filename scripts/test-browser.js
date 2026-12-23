const assert = require('node:assert/strict');
const path = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
    const names = process.argv.slice(2);
    const browsers = names.length ? names : [ 'chromium', 'firefox', 'webkit' ];

    for (const name of browsers) {
        if (![ 'chromium', 'firefox', 'webkit' ].includes(name)) {
            throw new Error(`Unknown browser engine: ${name}`);
        }
        const browser = await playwright[name].launch();
        try {
            const version = browser.version();
            if (process.env.EXPECTED_BROWSER_VERSION) {
                assert.ok(version.startsWith(process.env.EXPECTED_BROWSER_VERSION), `Unexpected ${name} version: ${version}`);
            }
            const page = await browser.newPage();
            await page.addScriptTag({ path: require.resolve('moment') });
            await page.addScriptTag({ path: path.join(__dirname, '..', 'index.js') });
            const result = await page.evaluate(() => {
                const instant = window.moment.utc('2026-12-23T11:00:00Z');
                return {
                    beats: instant.beats(),
                    centibeats: instant.format('[@]BBB.BB'),
                    escaped: instant.format('\\B'),
                    parsed: window.moment.fromBeats(500, '2026-12-23T00:00:00Z').utc().format('HH:mm:ss'),
                    sameExport: window.returnExports === window.moment,
                };
            });
            assert.deepEqual(result, {
                beats: '@500',
                centibeats: '@500.00',
                escaped: 'B',
                parsed: '11:00:00',
                sameExport: true,
            });
            console.log(`${name} ${version} browser smoke test passed`);
        } finally {
            await browser.close();
        }
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
