import * as React from "react";
import {
    getMoonDay,
    getMoonQuartersInRange,
    getSkySamples,
    getSunDay,
    getTwilightPeriods,
    type MoonDay,
    type SunDay,
} from "../Astronomy/SunMoon.ts";
import { addDays, type CalendarDate, dayOfWeek, daysInMonth, getDayRange, type TimeRange } from "../Astronomy/Zoned.ts";
import type { FirstDayOfWeek } from "../Context/SettingsContext.tsx";
import type { Place } from "../Geo/Geocoding.ts";

/** One day of the calendar grid. */
type CalendarDay = {
    date: CalendarDate;
    range: TimeRange;
    /** `true` for the days of the shown month, `false` for the days of the weeks around it. */
    inMonth: boolean;
    sun: SunDay;
    moon: MoonDay;
};

/** Gets the days of the calendar grid of a month: whole weeks from the first day of the week. */
const getGridDates = (year: number, month: number, firstDayOfWeek: FirstDayOfWeek) => {
    const first: CalendarDate = { year, month, day: 1 };
    const lead = (dayOfWeek(first) - firstDayOfWeek + 7) % 7;
    const count = Math.ceil((lead + daysInMonth(year, month)) / 7) * 7;
    const start = addDays(first, -lead);
    return Array.from({ length: count }, (_, i) => addDays(start, i));
};

/** Calculates the sun and moon data of the calendar grid of a month at the place. */
const useMonthData = (year: number, month: number, place: Place, firstDayOfWeek: FirstDayOfWeek) =>
    React.useMemo(() => {
        const dates = getGridDates(year, month, firstDayOfWeek);
        const whole: TimeRange = {
            start: getDayRange(dates[0], place.timeZone).start,
            end: getDayRange(dates[dates.length - 1], place.timeZone).end,
        };
        const quarters = getMoonQuartersInRange(whole);
        const days: CalendarDay[] = dates.map(date => {
            const range = getDayRange(date, place.timeZone);
            return {
                date,
                range,
                inMonth: date.month === month,
                sun: getSunDay(place, range),
                moon: getMoonDay(place, range, quarters),
            };
        });
        const weeks: CalendarDay[][] = [];
        for (let i = 0; i < days.length; i += 7) {
            weeks.push(days.slice(i, i + 7));
        }
        return weeks;
    }, [year, month, place, firstDayOfWeek]);

/** Calculates the details of one day at the place: the sun, the moon, the twilights and the sky positions. */
const useDayData = (date: CalendarDate, place: Place) =>
    React.useMemo(() => {
        const range = getDayRange(date, place.timeZone);
        return {
            range,
            sun: getSunDay(place, range),
            moon: getMoonDay(place, range),
            twilights: getTwilightPeriods(place, range),
            samples: getSkySamples(place, range, 5),
        };
    }, [date, place]);

export type { CalendarDay };
export { getGridDates, useDayData, useMonthData };
