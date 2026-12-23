import classNames from "classnames";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import { type CalendarDate, dayOfWeek, isoWeek, isSameDay } from "../Astronomy/Zoned.ts";
import type { CalendarDay } from "../Hooks/UseCalendarData.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { formatDuration, formatLongDate, formatTime, getWeekdayNames, type HourCycle } from "../Utilities/Format.ts";
import { CalendarIcon } from "./CalendarIcons.tsx";
import { MoonPhaseIcon } from "./MoonPhaseIcon.tsx";

/** The props for the {@link MonthGrid} component. */
type MonthGridProps = {
    /** The weeks of the month from {@link useMonthData}. */
    weeks: CalendarDay[][];
    /** What the cells show. */
    mode: "sun" | "moon";
    selected: CalendarDate;
    today: CalendarDate;
    timeZone: string;
    hourCycle: HourCycle;
    /** Draws the moon as seen from the southern hemisphere. */
    southern: boolean;
    /** Tilts the moon as it is seen in the sky at its transit. */
    tilted: boolean;
    onSelect: (date: CalendarDate) => void;
} & BaseProps;

/** The sun or moon calendar of a month: a week number column and seven day columns. */
let MonthGrid = ({
    className,
    weeks,
    mode,
    selected,
    today,
    timeZone,
    hourCycle,
    southern,
    tilted,
    onSelect,
}: MonthGridProps) => {
    const { t, i18n } = useTranslation();
    const locale = i18n.language;
    const weekdayNames = getWeekdayNames(locale);
    const time = (value: Date | null) => formatTime(value, timeZone, locale, hourCycle);

    const riseSet = (rise: Date | null, set: Date | null, body: "sun" | "moon") => (
        <div className="MonthGrid-rise-set">
            <span>
                <CalendarIcon kind="rise" title={t(body === "sun" ? "details.sunrise" : "details.moonrise")} />
                {time(rise)}
            </span>
            <span>
                <CalendarIcon kind="set" title={t(body === "sun" ? "details.sunset" : "details.moonset")} />
                {time(set)}
            </span>
        </div>
    );

    const noonAndAltitude = ({ sun }: CalendarDay) => (
        <>
            <div className="MonthGrid-extra">
                <CalendarIcon kind="noon" title={t("details.solarNoon")} /> {time(sun.noon)}
            </div>
            <div className="MonthGrid-extra">
                <CalendarIcon kind="altitude" title={t("details.noonAltitude")} /> {sun.noonAltitude?.toFixed(1) ?? "-"}
                °
            </div>
        </>
    );

    const renderSun = (day: CalendarDay) => {
        const { sun } = day;
        if (sun.state !== "normal") {
            return (
                <>
                    <div className="MonthGrid-rise-set MonthGrid-polar">
                        {t(sun.state === "polarDay" ? "calendar.polarDay" : "calendar.polarNight")}
                    </div>
                    {noonAndAltitude(day)}
                </>
            );
        }
        return (
            <>
                {riseSet(sun.rise, sun.set, "sun")}
                {noonAndAltitude(day)}
                <div className="MonthGrid-extra">
                    <CalendarIcon kind="length" title={t("details.dayLength")} /> {formatDuration(sun.daylightMinutes)}
                </div>
            </>
        );
    };

    const renderMoon = (day: CalendarDay) => {
        const { moon } = day;
        const isSupermoon = moon.supermoonDistance !== null;
        return (
            <>
                {riseSet(moon.rise, moon.set, "moon")}
                <div className="MonthGrid-moon">
                    <span className="MonthGrid-moon-icon">
                        <MoonPhaseIcon
                            phaseAngle={moon.phaseAngle}
                            size={30}
                            southern={southern}
                            brightLimbAngle={tilted ? moon.brightLimbAngle : undefined}
                            title={t(`phases.${moon.phase}`)}
                        />
                        {isSupermoon && <CalendarIcon kind="supermoon" title={t("phases.supermoon")} />}
                    </span>
                    <span className="MonthGrid-extra">
                        {Math.round(moon.illumination * 100)} %
                        {moon.quarterTime && (
                            <div className="MonthGrid-quarter">
                                {t(isSupermoon ? "phases.supermoon" : `phases.${moon.phase}`)}
                            </div>
                        )}
                    </span>
                </div>
            </>
        );
    };

    const firstDay = weeks[0]?.[0];
    return (
        <div className={classNames(MonthGrid.name, className)} role="grid">
            <div className="MonthGrid-row MonthGrid-header" role="row">
                <div className="MonthGrid-week" role="columnheader" title={t("calendar.weekNumber")}>
                    {t("calendar.week")}
                </div>
                {firstDay &&
                    weeks[0].map(day => (
                        <div key={dayOfWeek(day.date)} className="MonthGrid-weekday" role="columnheader">
                            {weekdayNames[dayOfWeek(day.date)]}
                        </div>
                    ))}
            </div>
            {weeks.map(week => (
                <div
                    className="MonthGrid-row"
                    role="row"
                    key={`${week[0].date.year}-${week[0].date.month}-${week[0].date.day}`}
                >
                    <div className="MonthGrid-week" role="rowheader">
                        {/* The ISO week of the row's middle day, so a row that starts on Sunday or Saturday gets
                            the week most of its days belong to. */}
                        {isoWeek(week[3].date)}
                    </div>
                    {week.map(day => {
                        const weekDay = dayOfWeek(day.date);
                        const isSelected = isSameDay(day.date, selected);
                        return (
                            <button
                                type="button"
                                role="gridcell"
                                key={day.date.day}
                                aria-selected={isSelected}
                                aria-label={formatLongDate(day.date, locale)}
                                className={classNames("MonthGrid-day", {
                                    "MonthGrid-other-month": !day.inMonth,
                                    "MonthGrid-weekend": day.inMonth && (weekDay === 0 || weekDay === 6),
                                    "MonthGrid-today": isSameDay(day.date, today),
                                    "MonthGrid-selected": isSelected,
                                })}
                                onClick={() => onSelect(day.date)}
                            >
                                <div className="MonthGrid-day-number">{day.date.day}</div>
                                {mode === "sun" ? renderSun(day) : renderMoon(day)}
                            </button>
                        );
                    })}
                </div>
            ))}
        </div>
    );
};

MonthGrid = styled(MonthGrid)`
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-variant-numeric: tabular-nums;
    .MonthGrid-row {
        display: grid;
        grid-template-columns: 2.2em repeat(7, minmax(0, 1fr));
        gap: 3px;
    }
    .MonthGrid-header {
        font-weight: 600;
        color: var(--rs-text-secondary);
        text-align: center;
        font-size: 0.85em;
    }
    .MonthGrid-week {
        color: var(--rs-text-secondary);
        font-size: 0.8em;
        padding-top: 4px;
        text-align: center;
    }
    .MonthGrid-day {
        all: unset;
        box-sizing: border-box;
        cursor: pointer;
        min-height: 92px;
        padding: 4px 5px;
        border-radius: 6px;
        background: var(--rs-cell-bg);
        border: 1px solid var(--rs-border);
        color: var(--rs-text);
        font-size: 0.78em;
        line-height: 1.35;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        &:hover {
            border-color: var(--rs-primary-hover);
        }
        &:focus-visible {
            outline: 2px solid var(--rs-primary);
            outline-offset: 1px;
        }
    }
    .MonthGrid-day-number {
        font-weight: 700;
        font-size: 1.15em;
    }
    .MonthGrid-weekend {
        background: var(--rs-weekend-bg);
    }
    .MonthGrid-other-month {
        background: var(--rs-muted-bg);
        color: var(--rs-text-secondary);
        opacity: 0.75;
    }
    .MonthGrid-today {
        background: var(--rs-today-bg);
        .MonthGrid-day-number {
            color: var(--rs-primary);
        }
    }
    .MonthGrid-selected {
        border: 2px solid var(--rs-primary);
        padding: 3px 4px;
    }
    .MonthGrid-rise-set {
        display: flex;
        flex-wrap: wrap;
        gap: 0 8px;
        white-space: nowrap;
        font-weight: 600;
        font-size: 1.05em;
        margin: 2px 0;
        span {
            display: inline-flex;
            align-items: center;
            gap: 3px;
        }
        .CalendarIcon {
            font-size: 1.1em;
        }
    }
    .MonthGrid-polar {
        white-space: normal;
    }
    .MonthGrid-extra {
        color: var(--rs-text-secondary);
        white-space: nowrap;
    }
    .MonthGrid-moon {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 4px;
    }
    .MonthGrid-moon-icon {
        position: relative;
        display: inline-flex;
        flex-shrink: 0;
        .CalendarIcon-supermoon {
            position: absolute;
            top: -4px;
            right: -7px;
            font-size: 13px;
            /* Keeps the star readable where it overlaps the bright moon. */
            path {
                stroke: #2b3140;
                stroke-width: 40px;
                paint-order: stroke;
            }
        }
    }
    .MonthGrid-quarter {
        color: var(--rs-primary);
        font-weight: 600;
        white-space: normal;
    }
    @media (max-width: 760px) {
        .MonthGrid-row {
            grid-template-columns: 1.6em repeat(7, minmax(0, 1fr));
            gap: 2px;
        }
        .MonthGrid-day {
            min-height: 64px;
            padding: 2px 3px;
            font-size: 0.68em;
        }
        .MonthGrid-selected {
            padding: 1px 2px;
        }
        .MonthGrid-extra {
            display: none;
        }
        .MonthGrid-rise-set {
            flex-direction: column;
            gap: 1px;
            .CalendarIcon {
                font-size: 1em;
            }
        }
        .MonthGrid-moon .MonthGrid-extra {
            display: none;
        }
        .MonthGrid-moon-icon .CalendarIcon-supermoon {
            right: -2px;
        }
    }
`;

export { MonthGrid };
