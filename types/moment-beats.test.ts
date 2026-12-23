import * as moment from 'moment';
import '..';
import beats = require('moment-beats');

const instant = moment.utc('2026-12-23T11:00:00Z');
const integerBeats: string = instant.beats();
const centibeats: string = instant.beats(true);
const parsed: moment.Moment = moment.fromBeats('@500', '2026-12-23');
const numericParsed: moment.Moment = moment.fromBeats(500);
const exportedInstant: moment.Moment = beats('2026-12-23T11:00:00Z');
const exportedBeats: string = beats.utc('2026-12-23T11:00:00Z').beats();
const exportedParsed: moment.Moment = beats.fromBeats(500);

// @ts-expect-error Beat inputs must be strings or numbers.
beats.fromBeats({});
// @ts-expect-error The centibeat flag must be boolean.
beats().beats('yes');

void integerBeats;
void centibeats;
void parsed;
void numericParsed;
void exportedInstant;
void exportedBeats;
void exportedParsed;
