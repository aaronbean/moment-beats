import momentLib = require('moment');

declare module 'moment' {
    interface Moment {
        beats(withCentibeats?: boolean): string;
    }

    export function fromBeats(
        beatInput: string | number,
        referenceDate?: momentLib.MomentInput
    ): Moment;
}

export = momentLib;
