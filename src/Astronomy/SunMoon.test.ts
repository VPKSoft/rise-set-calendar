import { describe, expect, it } from "vitest";
import { getCompassPoint } from "./Compass.ts";
import { getMoonBrightLimbZenithAngle, getMoonDay, getMoonQuarters, getSunDay, getTwilightPeriods } from "./SunMoon.ts";
import { getDayRange } from "./Zoned.ts";

const helsinki = { latitude: 60.1699, longitude: 24.9384 };
const utsjoki = { latitude: 69.9078, longitude: 27.0264 };
const sydney = { latitude: -33.8688, longitude: 151.2093 };
const zone = "Europe/Helsinki";

/** Formats an instant as HH:mm in the time zone. */
const hm = (time: Date | null, timeZone = zone) =>
    time
        ? new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
              time
          )
        : null;

/** Gets the difference of two HH:mm times in minutes. */
const minutesBetween = (a: string | null, b: string) => {
    const [ah, am] = (a ?? "99:99").split(":").map(Number);
    const [bh, bm] = b.split(":").map(Number);
    return Math.abs(ah * 60 + am - (bh * 60 + bm));
};

describe("sun", () => {
    it("rises and sets in Helsinki at midsummer as the almanacs say", () => {
        // Published (e.g. timeanddate.com): sunrise 03:54, sunset 22:50, day length 18:55.
        const sun = getSunDay(helsinki, getDayRange({ year: 2026, month: 6, day: 21 }, zone));
        expect(minutesBetween(hm(sun.rise), "03:54")).toBeLessThanOrEqual(2);
        expect(minutesBetween(hm(sun.set), "22:50")).toBeLessThanOrEqual(2);
        expect(Math.abs(sun.daylightMinutes - (18 * 60 + 55))).toBeLessThanOrEqual(3);
        expect(sun.noonAltitude).toBeGreaterThan(53);
        expect(sun.state).toBe("normal");
    });

    it("knows the polar night and the midnight sun", () => {
        const winter = getSunDay(utsjoki, getDayRange({ year: 2026, month: 12, day: 21 }, zone));
        expect(winter.state).toBe("polarNight");
        expect(winter.rise).toBeNull();
        expect(winter.daylightMinutes).toBe(0);

        const summer = getSunDay(utsjoki, getDayRange({ year: 2026, month: 6, day: 21 }, zone));
        expect(summer.state).toBe("polarDay");
        expect(summer.daylightMinutes).toBe(24 * 60);
    });

    it("handles a 23-hour daylight saving day", () => {
        const range = getDayRange({ year: 2026, month: 3, day: 29 }, zone);
        expect(range.end.getTime() - range.start.getTime()).toBe(23 * 3600000);
        const sun = getSunDay(helsinki, range);
        expect(hm(sun.rise)).toMatch(/^0[67]:/);
        expect(hm(sun.set)).toMatch(/^(19|20):/);
    });

    it("works in the southern hemisphere", () => {
        const timeZone = "Australia/Sydney";
        const sun = getSunDay(sydney, getDayRange({ year: 2026, month: 12, day: 21 }, timeZone));
        // Published: sunrise 05:41, sunset 20:05 (daylight saving time).
        expect(minutesBetween(hm(sun.rise, timeZone), "05:41")).toBeLessThanOrEqual(2);
        expect(minutesBetween(hm(sun.set, timeZone), "20:05")).toBeLessThanOrEqual(2);
    });
});

describe("twilights", () => {
    it("divides the day into contiguous periods in order", () => {
        const range = getDayRange({ year: 2026, month: 12, day: 21 }, zone);
        const periods = getTwilightPeriods(helsinki, range);
        expect(periods.map(p => p.kind)).toEqual([
            "night",
            "astronomical",
            "nautical",
            "civil",
            "day",
            "civil",
            "nautical",
            "astronomical",
            "night",
        ]);
        expect(periods[0].start).toEqual(range.start);
        expect(periods[periods.length - 1].end).toEqual(range.end);
        for (let i = 1; i < periods.length; i++) {
            expect(periods[i].start).toEqual(periods[i - 1].end);
        }
    });

    it("has no night at midsummer in Helsinki", () => {
        const periods = getTwilightPeriods(helsinki, getDayRange({ year: 2026, month: 6, day: 21 }, zone));
        expect(periods.map(p => p.kind)).not.toContain("night");
        expect(periods.map(p => p.kind)).toContain("civil");
    });
});

describe("moon", () => {
    it("finds the principal phases", () => {
        // The full moon of 24 December 2026 is at 01:28 UTC.
        const [first] = getMoonQuarters(new Date("2026-12-19T00:00:00Z"), 1);
        expect(first.phase).toBe("fullMoon");
        expect(Math.abs(first.time.getTime() - Date.parse("2026-12-24T01:28:00Z"))).toBeLessThan(5 * 60000);
    });

    it("names the phase of the day", () => {
        const fullMoonDay = getMoonDay(helsinki, getDayRange({ year: 2026, month: 12, day: 24 }, zone));
        expect(fullMoonDay.phase).toBe("fullMoon");
        expect(fullMoonDay.quarterTime).not.toBeNull();
        expect(fullMoonDay.illumination).toBeGreaterThan(0.98);

        const before = getMoonDay(helsinki, getDayRange({ year: 2026, month: 12, day: 21 }, zone));
        expect(before.phase).toBe("waxingGibbous");
        expect(before.quarterTime).toBeNull();
    });

    it("finds the supermoons of the published tables", () => {
        // The full supermoons of 2023–2026 in Fred Espenak's tables (UTC dates).
        const supermoons = getMoonQuarters(new Date("2023-01-01T00:00:00Z"), 198)
            .filter(q => q.supermoonDistance !== null && q.time < new Date("2027-01-01T00:00:00Z"))
            .map(q => q.time.toISOString().slice(0, 10));
        expect(supermoons).toEqual([
            "2023-07-03",
            "2023-08-01",
            "2023-08-31",
            "2023-09-29",
            "2024-08-19",
            "2024-09-18",
            "2024-10-17",
            "2024-11-15",
            "2025-10-07",
            "2025-11-05",
            "2025-12-04",
            "2026-01-03",
            "2026-11-24",
            "2026-12-24",
        ]);
    });

    it("marks only the day of the supermoon", () => {
        const day = (date: number) =>
            getMoonDay(helsinki, getDayRange({ year: 2026, month: 12, day: date }, zone)).supermoonDistance;
        // Published: 356 740 km, the nearest full moon of the year.
        expect(Math.abs((day(24) ?? 0) - 356740)).toBeLessThan(100);
        expect(day(23)).toBeNull();
        expect(day(25)).toBeNull();
    });
});

describe("moon orientation", () => {
    // The evening of 13 December 2026: a waxing crescent, the sun just below the western horizon.
    const angleDifference = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

    it("is a smiling crescent near the equator", () => {
        const angle = getMoonBrightLimbZenithAngle(
            { latitude: -0.18, longitude: -78.47 },
            new Date("2026-12-13T23:45:00Z")
        );
        expect(angleDifference(angle, 180)).toBeLessThan(15);
    });

    it("is lit from the lower right in the north and from the lower left in the south", () => {
        const north = getMoonBrightLimbZenithAngle(helsinki, new Date("2026-12-13T14:30:00Z"));
        expect(north).toBeGreaterThan(200);
        expect(north).toBeLessThan(280);
        const south = getMoonBrightLimbZenithAngle(sydney, new Date("2026-12-13T09:30:00Z"));
        expect(south).toBeGreaterThan(90);
        expect(south).toBeLessThan(180);
    });

    it("is upside down at the transit in the southern hemisphere compared to the northern", () => {
        const north = getMoonDay(helsinki, getDayRange({ year: 2026, month: 12, day: 19 }, zone));
        const south = getMoonDay(sydney, getDayRange({ year: 2026, month: 12, day: 19 }, "Australia/Sydney"));
        expect(north.transit).not.toBeNull();
        expect(angleDifference(north.brightLimbAngle, 270)).toBeLessThan(30);
        expect(angleDifference(south.brightLimbAngle, 90)).toBeLessThan(30);
    });
});

describe("compass", () => {
    it("gives the nearest point and the difference", () => {
        expect(getCompassPoint(0)).toMatchObject({ point: "n", difference: 0 });
        expect(getCompassPoint(350)).toMatchObject({ point: "n", difference: -10 });
        expect(getCompassPoint(100)).toMatchObject({ point: "e", difference: 10 });
        expect(getCompassPoint(-45)).toMatchObject({ point: "nw", difference: 0, azimuth: 315 });
    });
});
