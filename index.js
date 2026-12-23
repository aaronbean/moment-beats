(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([ 'moment' ], factory);
    } else if (typeof exports === 'object') {
        module.exports = factory(require('moment'));
    } else {
        root.returnExports = factory(root.moment);
    }
}(typeof self !== 'undefined' ? self : this, function (moment) {
    if (!moment) {
        throw new Error('moment-beats requires Moment.js to be loaded first.');
    }

    const MS_PER_BEAT = 86400; // 86.4 seconds in milliseconds

    function millisecondsSinceMidnight(momentInstance) {
        const bmt = momentInstance.clone().utcOffset(60);

        return (
            bmt.hours() * 3600000 +
            bmt.minutes() * 60000 +
            bmt.seconds() * 1000 +
            bmt.milliseconds()
        );
    }

    function formatCentibeats(milliseconds) {
        const rounded = Math.round(milliseconds / (MS_PER_BEAT / 100)) % 100000;
        const whole = Math.floor(rounded / 100).toString().padStart(3, '0');
        const fraction = (rounded % 100).toString().padStart(2, '0');
        return `${whole}.${fraction}`;
    }

    /**
   * Formats the Moment instance as Swatch Internet Time (@000 to @999.99)
   * @param {boolean} [withCentibeats=false] Include two decimal places
   * @returns {string}
   */
    moment.fn.beats = function (withCentibeats = false) {
        if (!this.isValid()) {
            return this.format();
        }

        const milliseconds = millisecondsSinceMidnight(this);

        return withCentibeats
            ? `@${formatCentibeats(milliseconds)}`
            : `@${Math.floor(milliseconds / MS_PER_BEAT).toString().padStart(3, '0')}`;
    };

    /**
   * Creates a Moment instance from a Swatch Beat value (e.g., "@500" or 500)
   * Defaults to the current date in UTC+1 unless a reference date is provided.
   * @param {string|number} beatInput
   * @param {moment.MomentInput} [referenceDate]
   * @returns {moment.Moment}
   */
    moment.fromBeats = function (beatInput, referenceDate) {
        let numericBeats = beatInput;
        if (typeof beatInput === 'string') {
            const value = beatInput.trim().replace(/^@/, '');
            if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) {
                return moment.invalid();
            }
            numericBeats = Number(value);
        }

        if (typeof numericBeats !== 'number' || !Number.isFinite(numericBeats) || numericBeats < 0 || numericBeats >= 1000) {
            return moment.invalid();
        }

        const base = (referenceDate === undefined ? moment() : moment(referenceDate))
            .utcOffset(60)
            .startOf('day');

        return base.add(Math.round(numericBeats * MS_PER_BEAT), 'milliseconds');
    };

    // Hook into moment.fn.format to support custom tokens:
    // - BBB.BB : zero-padded beats with centibeats (e.g., "541.67")
    // - BBB    : zero-padded integer beats (e.g., "541")
    // - B      : unpadded integer beats (e.g., "42" or "541")
    const originalFormat = moment.fn.format;

    moment.fn.format = function (inputString) {
        if (!this.isValid() || typeof inputString !== 'string') {
            return originalFormat.call(this, inputString);
        }

        const milliseconds = millisecondsSinceMidnight(this);
        const wholeBeats = Math.floor(milliseconds / MS_PER_BEAT);
        const paddedBeats = wholeBeats.toString().padStart(3, '0');
        const centibeats = formatCentibeats(milliseconds);

        // Preserve Moment's bracketed and backslash-escaped literals.
        const processedFormat = inputString.replace(
            /(\[[^\]]*\]|\\.)|BBB\.BB|BBB|\bB\b/g,
            function (match, escapedLiteral) {
                if (escapedLiteral) {
                    return escapedLiteral;
                }
                if (match === 'BBB.BB') {
                    return `[${centibeats}]`;
                }
                if (match === 'BBB') {
                    return `[${paddedBeats}]`;
                }
                if (match === 'B') {
                    return `[${wholeBeats}]`;
                }
                return match;
            }
        );

        return originalFormat.call(this, processedFormat);
    };

    return moment;
}));
