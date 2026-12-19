import * as React from "react";
import { isValidTimeZone } from "../Astronomy/Zoned.ts";
import { defaultPlace, isValidCoordinate, type Place } from "../Geo/Geocoding.ts";
import type { HourCycle } from "../Utilities/Format.ts";

/** The first day of the calendar week: 1 = Monday, 0 = Sunday, 6 = Saturday. */
type FirstDayOfWeek = 0 | 1 | 6;

/** How the moon is drawn: tilted as it is seen in the sky at the place, or upright as in the textbooks. */
type MoonView = "sky" | "upright";

/** The calendar settings, remembered in this browser. */
type CalendarSettings = {
    /** The place the calculations are for. */
    place: Place;
    /** The first day of the week in the calendar. */
    firstDayOfWeek: FirstDayOfWeek;
    /** The clock of the times. */
    hourCycle: HourCycle;
    /** How the moon is drawn. */
    moonView: MoonView;
};

type SettingsContextPayload = CalendarSettings & {
    setPlace: (place: Place) => void;
    setFirstDayOfWeek: (value: FirstDayOfWeek) => void;
    setHourCycle: (value: HourCycle) => void;
    setMoonView: (value: MoonView) => void;
};

/** The localStorage keys of the settings (JSON-encoded like the other UI preferences). */
const settingsStorageKeys = {
    place: "place",
    firstDayOfWeek: "firstDayOfWeek",
    hourCycle: "hourCycle",
    moonView: "moonView",
} as const;

const readStored = <T,>(key: string, isValid: (value: unknown) => value is T, fallback: T): T => {
    try {
        const raw = localStorage.getItem(key);
        const value: unknown = raw ? JSON.parse(raw) : null;
        return isValid(value) ? value : fallback;
    } catch {
        return fallback;
    }
};

const writeStored = (key: string, value: unknown) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Storage can be unavailable; the setting then applies to this session only.
    }
};

/** Gets a value indicating whether a stored value is a usable place. */
const isPlace = (value: unknown): value is Place => {
    const p = value as Place | null;
    return (
        typeof p === "object" &&
        p !== null &&
        typeof p.name === "string" &&
        typeof p.latitude === "number" &&
        typeof p.longitude === "number" &&
        isValidCoordinate(p.latitude, p.longitude) &&
        typeof p.timeZone === "string" &&
        isValidTimeZone(p.timeZone)
    );
};

const isFirstDayOfWeek = (value: unknown): value is FirstDayOfWeek => value === 0 || value === 1 || value === 6;

const isMoonView = (value: unknown): value is MoonView => value === "sky" || value === "upright";

const isHourCycle = (value: unknown): value is HourCycle => value === "h23" || value === "h12";

const SettingsContext = React.createContext<SettingsContextPayload | null>(null);

type Props = { children?: React.ReactNode };

/** Provides the calendar settings and remembers their changes. */
const SettingsProvider = ({ children }: Props) => {
    const [place, setPlaceState] = React.useState(() => readStored(settingsStorageKeys.place, isPlace, defaultPlace));
    const [firstDayOfWeek, setFirstDayOfWeekState] = React.useState(() =>
        readStored<FirstDayOfWeek>(settingsStorageKeys.firstDayOfWeek, isFirstDayOfWeek, 1)
    );
    const [hourCycle, setHourCycleState] = React.useState(() =>
        readStored<HourCycle>(settingsStorageKeys.hourCycle, isHourCycle, "h23")
    );

    const [moonView, setMoonViewState] = React.useState(() =>
        readStored<MoonView>(settingsStorageKeys.moonView, isMoonView, "sky")
    );

    const setMoonView = React.useCallback((value: MoonView) => {
        setMoonViewState(value);
        writeStored(settingsStorageKeys.moonView, value);
    }, []);

    const setPlace = React.useCallback((value: Place) => {
        setPlaceState(value);
        writeStored(settingsStorageKeys.place, value);
    }, []);

    const setFirstDayOfWeek = React.useCallback((value: FirstDayOfWeek) => {
        setFirstDayOfWeekState(value);
        writeStored(settingsStorageKeys.firstDayOfWeek, value);
    }, []);

    const setHourCycle = React.useCallback((value: HourCycle) => {
        setHourCycleState(value);
        writeStored(settingsStorageKeys.hourCycle, value);
    }, []);

    const value = React.useMemo(
        () => ({
            place,
            firstDayOfWeek,
            hourCycle,
            moonView,
            setPlace,
            setFirstDayOfWeek,
            setHourCycle,
            setMoonView,
        }),
        [place, firstDayOfWeek, hourCycle, moonView, setPlace, setFirstDayOfWeek, setHourCycle, setMoonView]
    );

    return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

/** Gets the calendar settings; must be used inside a {@link SettingsProvider}. */
const useSettings = () => {
    const context = React.useContext(SettingsContext);
    if (!context) {
        throw new Error("useSettings must be used inside a SettingsProvider.");
    }
    return context;
};

export type { CalendarSettings, FirstDayOfWeek, MoonView };
export { isPlace, SettingsProvider, settingsStorageKeys, useSettings };
