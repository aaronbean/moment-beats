# moment-beats

A lightweight [Moment.js](https://momentjs.com/) plugin that adds **Swatch Internet Time (`.beats`)** formatting, parsing, and custom format tokens.

## Installation

```bash
npm install moment moment-beats
```

The package supports Moment.js `^2.29.0` and Node.js 22 or later. Use the latest Moment.js 2.x release to receive upstream security fixes.

## Usage

```javascript
const moment = require('moment');
require('moment-beats');

// 1. Direct helper method
const now = moment.utc('2026-12-23T11:00:00Z'); // 12:00:00 UTC+1 (Biel Mean Time)
console.log(now.beats());      // "@500"
console.log(now.beats(true));  // "@500.00"

// 2. Custom format tokens
console.log(now.format('YYYY-MM-DD [@]BBB'));     // "2026-12-23 @500"
console.log(now.format('YYYY-MM-DD [@]BBB.BB'));  // "2026-12-23 @500.00"
console.log(moment('2026-12-23T23:05:00Z').format('[@]B / [@]BBB')); // "@4 / @004"

// 3. Parsing .beats back into a Moment instance
const parsed = moment.fromBeats('@500', '2026-12-23T00:00:00Z');
console.log(parsed.utc().format()); // "2026-12-23T11:00:00Z"
```

### Browser and AMD

The CommonJS, AMD, and browser-global builds are provided by `index.js`. Moment.js must be loaded before the plugin.
The targeted minimum versions are Chrome 109, Edge 109, Firefox 115, and Safari 16.4. CI tests both current engines and historical Chromium 109, Firefox 115, and WebKit 16.4 builds. Chromium and WebKit are engine proxies; actual Edge 109 and Safari 16.4 are not tested.

```html
<script src="moment.js"></script>
<script src="moment-beats.js"></script>
```

With an AMD loader, configure the `moment` and `moment-beats` paths, then load the plugin before using Moment:

```javascript
require(['moment', 'moment-beats'], function (moment) {
    console.log(moment.utc('2026-12-23T11:00:00Z').beats()); // "@500"
});
```

## Supported Format Tokens

| Token | Output Example | Description |
| :--- | :--- | :--- |
| `BBB` | `042`, `500` | 3-digit zero-padded `.beats` (`000`–`999`) |
| `BBB.BB` | `042.15`, `500.00` | Zero-padded `.beats` with centibeats (`000.00`–`999.99`) |
| `B` | `42`, `500` | Unpadded integer `.beats` (`0`–`999`) |

*Note: Wrap literal `@` symbols in square brackets (`[@]`) per Moment.js escaping conventions.*

## API

- `momentInstance.beats(withCentibeats?)` — Returns an integer beat value, or a value with two decimal places when `true`.
- `moment.fromBeats(value, referenceDate?)` — Converts a beat string or number into a Moment instance. Beat values must be finite and in the range `0` to less than `1000`. Strings may have surrounding whitespace and an optional `@` prefix, but must otherwise be complete decimal numbers (including optional sign or exponent).
- Invalid beat inputs return `moment.invalid()`.

`moment-beats` uses Biel Mean Time (UTC+1) and does not apply daylight-saving time.
Moment.js first parses the reference date; strings without an offset, including date-only strings, use the host's local timezone. The resulting instant is converted to UTC+1, and its UTC+1 calendar date is used. For a predictable date, provide an explicit offset, for example `2026-12-23T00:00:00+01:00`. If omitted, the current date in UTC+1 is used.

Centibeats round to the nearest hundredth, with exact halfway values rounded up, and wrap to `@000.00` if they round up at midnight.
`fromBeats` rounds to the nearest millisecond. Values sufficiently close to 1000 can therefore produce midnight on the following UTC+1 date.

## Development

```bash
npm ci
npm run check
npm run pack:check
npm run test:package
npx playwright install chromium firefox webkit
npm run test:browser
```

The test suite covers direct formatting, custom format tokens, escaped literals, parsing, invalid values, and boundary cases.
See [CONTRIBUTING.md](CONTRIBUTING.md) for supported development versions.

## Support

You can support the project at [Ko-fi](https://ko-fi.com/aaronbean).

## Publishing

Configure npm trusted publishing for this GitHub repository and the `publish.yml` workflow, allowing direct `npm publish`. Publishing a GitHub release with a tag matching `v` plus the package version runs the checks and publishes with provenance; prereleases use the npm `next` tag. The GitHub prerelease flag must match the version's prerelease status. The workflow requires npm's trusted-publisher configuration before it can publish.

On npm, add a GitHub Actions trusted publisher for owner `aaronbean`, repository `moment-beats`, and workflow `publish.yml`, and allow direct `npm publish`. Configure it shortly before publishing: npm expires an unvalidated publisher after two days.

On GitHub, create an active tag ruleset targeting `v*` to restrict creation, updates, and deletion, with bypass access for authorized release maintainers. These repository and npm settings must be configured by an administrator.

## License

MIT
