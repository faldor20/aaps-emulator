'use strict';

/**
 * The AAPS basal helpers still live in JS, so we document just the shape we use.
 * That keeps strict `checkJs` useful without forcing a broad port of the legacy
 * replay support modules.
 *
 * @typedef {{ i?: number; minutes: number; rate: number | string }} BasalScheduleEntry
 * @typedef {{ basals: BasalScheduleEntry[]; settings: { maxBasal: number } }} BasalLookupInputs
 */

/**
 * Resolve the schedule clock in the profile's timezone.
 *
 * Replay seeds capture the pump/profile timezone, which may differ from the host
 * running the tests or UI. Falling back to host-local time silently picks the
 * wrong basal slot and drifts replay parity.
 *
 * @param {Date} nowDate
 * @param {string=} timezone
 * @returns {{ hours: number; minutes: number }}
 */
function resolveScheduleClockTime(nowDate, timezone) {
    if (!timezone) {
        return { hours: nowDate.getHours(), minutes: nowDate.getMinutes() };
    }

    try {
        var formatter = new Intl.DateTimeFormat('en-GB', {
            timeZone: timezone,
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            hourCycle: 'h23',
        });
        var parts = formatter.formatToParts(nowDate);
        var hour = Number(parts.find((part) => part.type === 'hour')?.value);
        var minute = Number(parts.find((part) => part.type === 'minute')?.value);

        if (Number.isFinite(hour) && Number.isFinite(minute)) {
            return { hours: hour, minutes: minute };
        }
    } catch {
        // Invalid timezone metadata should degrade to legacy local-time behavior
        // instead of crashing replay on older or malformed fixtures.
    }

    return { hours: nowDate.getHours(), minutes: nowDate.getMinutes() };
}

/**
 * Return the scheduled basal rate (U/hr) for the provided time of day.
 *
 * We keep the `undefined` return for malformed schedules because callers already
 * treat that as a bad-profile signal; changing it to an arbitrary numeric default
 * would hide data quality problems.
 *
 * @param {BasalScheduleEntry[]} schedules
 * @param {Date=} now
 * @param {string=} timezone
 * @returns {number | undefined}
 */
export function basalLookup(schedules, now, timezone) {
    var nowDate = now ?? new Date();

    if (schedules.length === 0) {
        console.error('ERROR: empty basal schedule', schedules);
        return undefined;
    }

    var basalprofile_data = [...schedules].sort(
        (a, b) => (a.i ?? a.minutes) - (b.i ?? b.minutes),
    );
    var basalRate = Number(basalprofile_data[basalprofile_data.length - 1]?.rate ?? 0);
    if (basalRate === 0) {
        // TODO - shared node - move this print to shared object.
        console.error('ERROR: bad basal schedule', schedules);
        return undefined;
    }

    var scheduleClock = resolveScheduleClockTime(nowDate, timezone);
    var nowMinutes = scheduleClock.hours * 60 + scheduleClock.minutes;

    for (var i = 0; i < basalprofile_data.length - 1; i++) {
        var currentEntry = basalprofile_data[i];
        var nextEntry = basalprofile_data[i + 1];
        if (
            currentEntry &&
            nextEntry &&
            nowMinutes >= currentEntry.minutes &&
            nowMinutes < nextEntry.minutes
        ) {
            basalRate = Number(currentEntry.rate);
            break;
        }
    }
    return Math.round(basalRate * 1000) / 1000;
}

/**
 * Return the largest configured basal from the schedule.
 *
 * @param {BasalLookupInputs} inputs
 * @returns {number}
 */
export function maxDailyBasal(inputs) {
    if (inputs.basals.length === 0) {
        return 0;
    }

    var maxRate = inputs.basals.reduce((max, current) =>
        Number(current.rate) > Number(max.rate) ? current : max,
    );
    return (Number(maxRate.rate) * 1000) / 1000;
}

/* Return maximum daily basal rate(U / hr) from profile.basals */
/**
 * @param {BasalLookupInputs} inputs
 * @returns {number}
 */
export function maxBasalLookup(inputs) {
    return inputs.settings.maxBasal;
}
