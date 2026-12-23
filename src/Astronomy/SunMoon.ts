/**
 * The sun and moon calculations of the calendar, built on astronomy-engine
 * (https://github.com/cosinekitty/astronomy, MIT). Every function works on instants (`Date`) and a
 * {@link TimeRange}, usually one local day from {@link getDayRange}, so time zones and daylight saving
 * time are handled by the caller.
 */
import {
    type AstroTime,
    Body,
    Equator,
    GeoMoon,
    Horizon,
    Illumination,
    KM_PER_AU,
    MoonPhase,
    NextLunarApsis,
    NextMoonQuarter,
    Observer,
    SearchAltitude,
    SearchHourAngle,
    SearchLunarApsis,
    SearchMoonQuarter,
    SearchRiseSet,
    SiderealTime,
} from "astronomy-engine";
import type { TimeRange } from "./Zoned.ts";

/** A place on Earth. */
type GeoPoint = {
    /** The latitude in degrees, north positive. */
    latitude: number;
    /** The longitude in degrees, east positive. */
    longitude: number;
    /** The elevation above sea level in meters. */
    elevation?: number;
};

/** The position of a body in the sky. */
type SkyPosition = {
    /** The altitude above the horizon in degrees (negative below the horizon). */
    altitude: number;
    /** The compass direction in degrees: 0 north, 90 east, 180 south, 270 west. */
    azimuth: number;
};

/** The sun data of one day. */
type SunDay = {
    /** The first sunrise of the day, or `null` if the sun does not rise. */
    rise: Date | null;
    /** The first sunset of the day, or `null` if the sun does not set. */
    set: Date | null;
    /** The solar noon (the sun is due south / north, at its highest). */
    noon: Date | null;
    /** The altitude of the sun at the solar noon in degrees. */
    noonAltitude: number | null;
    /** The time the sun is above the horizon during the day, in minutes. */
    daylightMinutes: number;
    /** `polarDay` when the sun stays up all day, `polarNight` when it stays down, else `normal`. */
    state: "normal" | "polarDay" | "polarNight";
};

/** The principal moon phases, in the order of astronomy-engine's quarters 0–3. */
const moonQuarters = ["newMoon", "firstQuarter", "fullMoon", "lastQuarter"] as const;

/** A name of a moon phase. */
type MoonPhaseName =
    (typeof moonQuarters)[number] | "waxingCrescent" | "waxingGibbous" | "waningGibbous" | "waningCrescent";

/** The moon data of one day. */
type MoonDay = {
    /** The moonrise of the day, or `null` if the moon does not rise during the day. */
    rise: Date | null;
    /** The moonset of the day, or `null` if the moon does not set during the day. */
    set: Date | null;
    /** The phase angle at the middle of the day: 0 new moon, 90 first quarter, 180 full moon, 270 last quarter. */
    phaseAngle: number;
    /** The illuminated fraction of the disc at the middle of the day, 0–1. */
    illumination: number;
    /** The phase: a principal phase on the day it happens, else the phase between them. */
    phase: MoonPhaseName;
    /** The moment of the principal phase if one happens during the day. */
    quarterTime: Date | null;
    /** The distance of the moon in kilometers if a supermoon happens during the day, else `null`. */
    supermoonDistance: number | null;
    /** The meridian transit (the moon is highest, due south or north) during the day, or `null` if none. */
    transit: Date | null;
    /** The altitude of the moon at the transit in degrees. */
    transitAltitude: number | null;
    /**
     * The orientation of the moon in the sky at the transit (at the middle of the day without one): the direction
     * of the middle of the bright limb, see {@link getMoonBrightLimbZenithAngle}.
     */
    brightLimbAngle: number;
};

/** A principal moon phase (new moon, first quarter, full moon, last quarter) and its moment. */
type MoonQuarterEvent = {
    phase: (typeof moonQuarters)[number];
    time: Date;
    /** The distance of the moon in kilometers if the phase is a supermoon, else `null`. */
    supermoonDistance: number | null;
};

/** A twilight or daylight period. */
type TwilightKind = "night" | "astronomical" | "nautical" | "civil" | "day";

/** A period of the day with one kind of light. */
type TwilightPeriod = {
    kind: TwilightKind;
    start: Date;
    end: Date;
    /** `true` for the morning (before the solar noon), `false` for the evening. */
    morning: boolean;
};

/** The positions of the sun and the moon at one moment. */
type SkySample = {
    time: Date;
    sun: SkyPosition;
    moon: SkyPosition;
    moonIllumination: number;
    moonPhaseAngle: number;
    /** The orientation of the moon, see {@link getMoonBrightLimbZenithAngle}. */
    moonBrightLimbAngle: number;
};

/** The sun altitudes (degrees of the center of the disc) where the twilights begin and end. */
const twilightAltitudes = { civil: -6, nautical: -12, astronomical: -18 } as const;

/**
 * The apparent altitude of the upper limb of the sun at sunrise and sunset: refraction and the radius of the disc
 * together lower the geometric horizon by about 50 arc minutes.
 */
const riseSetAltitude = -0.833;

const msPerDay = 86400000;

/** How near the perigee a full moon has to be to be a supermoon: 0 is the apogee, 1 the perigee of the orbit. */
const supermoonCloseness = 0.9;

const toObserver = (point: GeoPoint) => new Observer(point.latitude, point.longitude, point.elevation ?? 0);

const lengthInDays = (range: TimeRange) => (range.end.getTime() - range.start.getTime()) / msPerDay;

/**
 * Finds all the events a search function finds inside the range: searches again one minute after each event
 * until the search finds nothing or goes past the end of the range.
 */
const findEvents = (range: TimeRange, search: (from: Date, limitDays: number) => AstroTime | null): Date[] => {
    const result: Date[] = [];
    let from = range.start;
    for (let i = 0; i < 10; i++) {
        const limit = (range.end.getTime() - from.getTime()) / msPerDay;
        if (limit <= 0) {
            break;
        }
        const event = search(from, limit);
        if (!event || event.date >= range.end) {
            break;
        }
        result.push(event.date);
        from = new Date(event.date.getTime() + 60000);
    }
    return result;
};

/** Gets the position of a body in the sky (with atmospheric refraction). */
const getPosition = (body: Body, point: GeoPoint, time: Date): SkyPosition => {
    const observer = toObserver(point);
    const equator = Equator(body, time, observer, true, true);
    const horizon = Horizon(time, observer, equator.ra, equator.dec, "normal");
    return { altitude: horizon.altitude, azimuth: horizon.azimuth };
};

const deg = Math.PI / 180;

const normalizeDegrees = (value: number) => ((value % 360) + 360) % 360;

/**
 * Gets the orientation of the moon as the observer sees it: the angle of the middle of the bright limb (the lit
 * edge, which faces the sun) from the zenith direction ("up" in the sky), counterclockwise as the observer sees it,
 * in degrees 0–360. 0 means lit from above, 90 from the left, 180 from below (a "smiling" crescent), 270 from
 * the right (a waxing moon at its transit seen from the northern mid-latitudes).
 *
 * astronomy-engine gives the topocentric equatorial coordinates of the moon and the sun and the sidereal time;
 * the angle is the position angle of the bright limb χ (Meeus, Astronomical Algorithms, 48.5) minus the parallactic
 * angle q (Meeus 14.1), which turns the angle from the direction of the celestial north pole to the zenith.
 */
const getMoonBrightLimbZenithAngle = (point: GeoPoint, time: Date) => {
    const observer = toObserver(point);
    const moon = Equator(Body.Moon, time, observer, true, true);
    const sun = Equator(Body.Sun, time, observer, true, true);
    const alpha = moon.ra * 15 * deg;
    const delta = moon.dec * deg;
    const alphaSun = sun.ra * 15 * deg;
    const deltaSun = sun.dec * deg;

    const chi = Math.atan2(
        Math.cos(deltaSun) * Math.sin(alphaSun - alpha),
        Math.sin(deltaSun) * Math.cos(delta) - Math.cos(deltaSun) * Math.sin(delta) * Math.cos(alphaSun - alpha)
    );

    // The local hour angle of the moon from the apparent sidereal time at Greenwich and the longitude.
    const hourAngle = (SiderealTime(time) * 15 + point.longitude) * deg - alpha;
    const phi = point.latitude * deg;
    const q = Math.atan2(Math.sin(hourAngle), Math.tan(phi) * Math.cos(delta) - Math.sin(delta) * Math.cos(hourAngle));

    return normalizeDegrees((chi - q) / deg);
};

/** Gets the meridian transit of the moon during the range, or `null` if it falls outside it. */
const getMoonTransit = (point: GeoPoint, range: TimeRange) => {
    const event = SearchHourAngle(Body.Moon, toObserver(point), 0, range.start, +1);
    return event.time.date < range.end ? { time: event.time.date, altitude: event.hor.altitude } : null;
};

/** Gets the rises (+1) or sets (-1) of a body during the range. */
const getRiseSetEvents = (body: Body, point: GeoPoint, direction: 1 | -1, range: TimeRange) => {
    const observer = toObserver(point);
    return findEvents(range, (from, limit) => SearchRiseSet(body, observer, direction, from, limit));
};

/** Gets the moments the sun's center crosses the altitude, rising and setting, during the range. */
const getSunAltitudeEvents = (point: GeoPoint, altitude: number, range: TimeRange) => {
    const observer = toObserver(point);
    return [1, -1].flatMap(direction =>
        findEvents(range, (from, limit) => SearchAltitude(Body.Sun, observer, direction, from, limit, altitude))
    );
};

/** Sums the time a body is up, given whether it is up at the start and its rises and sets. */
const sumUpTime = (range: TimeRange, upAtStart: boolean, rises: Date[], sets: Date[]) => {
    const events = [...rises.map(time => ({ time, up: true })), ...sets.map(time => ({ time, up: false }))].sort(
        (a, b) => a.time.getTime() - b.time.getTime()
    );
    let up = upAtStart;
    let since = range.start.getTime();
    let total = 0;
    for (const event of events) {
        if (up && !event.up) {
            total += event.time.getTime() - since;
        }
        if (!up && event.up) {
            since = event.time.getTime();
        }
        up = event.up;
    }
    if (up) {
        total += range.end.getTime() - since;
    }
    return total / 60000;
};

/** Gets the solar noon of the day (the sun crosses the meridian), or `null` if it falls outside the range. */
const getSolarNoon = (point: GeoPoint, range: TimeRange) => {
    const event = SearchHourAngle(Body.Sun, toObserver(point), 0, range.start, +1);
    return event.time.date < range.end ? { time: event.time.date, altitude: event.hor.altitude } : null;
};

/** Calculates the sun data of a day. */
const getSunDay = (point: GeoPoint, range: TimeRange): SunDay => {
    const rises = getRiseSetEvents(Body.Sun, point, 1, range);
    const sets = getRiseSetEvents(Body.Sun, point, -1, range);
    const upAtStart = getPosition(Body.Sun, point, range.start).altitude > riseSetAltitude;
    const daylightMinutes = sumUpTime(range, upAtStart, rises, sets);
    const noon = getSolarNoon(point, range);

    let state: SunDay["state"] = "normal";
    if (rises.length === 0 && sets.length === 0) {
        state = upAtStart ? "polarDay" : "polarNight";
    }

    return {
        rise: rises[0] ?? null,
        set: sets[0] ?? null,
        noon: noon?.time ?? null,
        noonAltitude: noon?.altitude ?? null,
        daylightMinutes,
        state,
    };
};

/** Gets the moon phase angle (0–360) at the moment. */
const getMoonPhaseAngle = (time: Date) => MoonPhase(time);

/** Gets the illuminated fraction (0–1) of the moon at the moment. */
const getMoonIllumination = (time: Date) => Illumination(Body.Moon, time).phase_fraction;

/** Gets the name of the phase between the principal phases from the phase angle. */
const getIntermediatePhase = (phaseAngle: number): MoonPhaseName => {
    if (phaseAngle < 90) {
        return "waxingCrescent";
    }
    if (phaseAngle < 180) {
        return "waxingGibbous";
    }
    if (phaseAngle < 270) {
        return "waningGibbous";
    }
    return "waningCrescent";
};

/**
 * Gets the distance (between the centers of the Earth and the moon, in kilometers) of a full moon that is a
 * supermoon, or `null` if it is not one. There is no official definition; this is the common one by Richard Nolle
 * as applied by Fred Espenak: the moon is at least 90 % of the way from the apogee to the perigee of its current orbit.
 */
const getSupermoonDistance = (fullMoon: Date) => {
    // The apsides are 12–16 days apart, so at least one is before the full moon; the last one before it and the first
    // one after it are the perigee and the apogee (in either order) the moon is moving between.
    let before = SearchLunarApsis(new Date(fullMoon.getTime() - 17 * msPerDay));
    let after = NextLunarApsis(before);
    while (after.time.date <= fullMoon) {
        before = after;
        after = NextLunarApsis(before);
    }
    const perigee = Math.min(before.dist_km, after.dist_km);
    const apogee = Math.max(before.dist_km, after.dist_km);
    const distance = GeoMoon(fullMoon).Length() * KM_PER_AU;
    return (apogee - distance) / (apogee - perigee) >= supermoonCloseness ? distance : null;
};

/** Gets the principal moon phases from the moment on. */
const getMoonQuarters = (from: Date, count: number): MoonQuarterEvent[] => {
    const result: MoonQuarterEvent[] = [];
    let quarter = SearchMoonQuarter(from);
    for (let i = 0; i < count; i++) {
        const phase = moonQuarters[quarter.quarter];
        const time = quarter.time.date;
        result.push({ phase, time, supermoonDistance: phase === "fullMoon" ? getSupermoonDistance(time) : null });
        quarter = NextMoonQuarter(quarter);
    }
    return result;
};

/** Gets the principal moon phases that happen during the range. */
const getMoonQuartersInRange = (range: TimeRange): MoonQuarterEvent[] => {
    // A quarter lasts about 7.4 days, so the range length decides the count.
    const count = Math.ceil(lengthInDays(range) / 7) + 2;
    return getMoonQuarters(range.start, count).filter(q => q.time < range.end);
};

/**
 * Calculates the moon data of a day.
 * @param quarters The principal phases near the day, from {@link getMoonQuartersInRange}, when known already
 * (the calendar calculates them once for the whole month).
 */
const getMoonDay = (point: GeoPoint, range: TimeRange, quarters?: MoonQuarterEvent[]): MoonDay => {
    const middle = new Date((range.start.getTime() + range.end.getTime()) / 2);
    const phaseAngle = getMoonPhaseAngle(middle);
    const quarter = (quarters ?? getMoonQuartersInRange(range)).find(q => q.time >= range.start && q.time < range.end);
    const transit = getMoonTransit(point, range);
    return {
        rise: getRiseSetEvents(Body.Moon, point, 1, range)[0] ?? null,
        set: getRiseSetEvents(Body.Moon, point, -1, range)[0] ?? null,
        phaseAngle,
        illumination: getMoonIllumination(middle),
        phase: quarter?.phase ?? getIntermediatePhase(phaseAngle),
        quarterTime: quarter?.time ?? null,
        supermoonDistance: quarter?.supermoonDistance ?? null,
        transit: transit?.time ?? null,
        transitAltitude: transit?.altitude ?? null,
        brightLimbAngle: getMoonBrightLimbZenithAngle(point, transit?.time ?? middle),
    };
};

/** Gets the kind of light for a sun altitude. */
const getTwilightKind = (altitude: number): TwilightKind => {
    if (altitude >= riseSetAltitude) {
        return "day";
    }
    if (altitude >= twilightAltitudes.civil) {
        return "civil";
    }
    if (altitude >= twilightAltitudes.nautical) {
        return "nautical";
    }
    if (altitude >= twilightAltitudes.astronomical) {
        return "astronomical";
    }
    return "night";
};

/**
 * Divides the day into the night, the twilights and the daylight. The boundaries are the exact moments the sun
 * crosses the twilight altitudes and rises or sets; the kind of each period comes from the sun altitude at its
 * middle, so polar days and nights and twilights that last all night come out right.
 */
const getTwilightPeriods = (point: GeoPoint, range: TimeRange): TwilightPeriod[] => {
    const boundaries = [
        range.start,
        range.end,
        ...getRiseSetEvents(Body.Sun, point, 1, range),
        ...getRiseSetEvents(Body.Sun, point, -1, range),
        ...Object.values(twilightAltitudes).flatMap(altitude => getSunAltitudeEvents(point, altitude, range)),
    ]
        .map(d => d.getTime())
        .sort((a, b) => a - b)
        .filter((time, index, all) => index === 0 || time - all[index - 1] > 1000);

    const noon = getSolarNoon(point, range)?.time.getTime() ?? (range.start.getTime() + range.end.getTime()) / 2;
    const periods: TwilightPeriod[] = [];
    for (let i = 0; i < boundaries.length - 1; i++) {
        const start = boundaries[i];
        const end = boundaries[i + 1];
        const middle = new Date((start + end) / 2);
        const kind = getTwilightKind(getPosition(Body.Sun, point, middle).altitude);
        const morning = middle.getTime() < noon;
        const last = periods[periods.length - 1];
        if (last && last.kind === kind && last.morning === morning) {
            last.end = new Date(end);
        } else {
            periods.push({ kind, start: new Date(start), end: new Date(end), morning });
        }
    }
    return periods;
};

/** Samples the sun and moon positions over the range at even steps (the end included). */
const getSkySamples = (point: GeoPoint, range: TimeRange, stepMinutes = 10): SkySample[] => {
    const samples: SkySample[] = [];
    const step = stepMinutes * 60000;
    for (let t = range.start.getTime(); t <= range.end.getTime(); t += step) {
        const time = new Date(t);
        samples.push({
            time,
            sun: getPosition(Body.Sun, point, time),
            moon: getPosition(Body.Moon, point, time),
            moonIllumination: getMoonIllumination(time),
            moonPhaseAngle: getMoonPhaseAngle(time),
            moonBrightLimbAngle: getMoonBrightLimbZenithAngle(point, time),
        });
    }
    return samples;
};

export type {
    GeoPoint,
    MoonDay,
    MoonPhaseName,
    MoonQuarterEvent,
    SkyPosition,
    SkySample,
    SunDay,
    TwilightKind,
    TwilightPeriod,
};
export {
    getMoonBrightLimbZenithAngle,
    getMoonDay,
    getMoonIllumination,
    getMoonPhaseAngle,
    getMoonQuarters,
    getMoonQuartersInRange,
    getMoonTransit,
    getPosition,
    getSkySamples,
    getSolarNoon,
    getSunDay,
    getTwilightKind,
    getTwilightPeriods,
    moonQuarters,
};
