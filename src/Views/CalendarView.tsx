import { faCalendarDays } from "@fortawesome/free-regular-svg-icons";
import { faChevronLeft, faChevronRight, faMoon, faSun } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Card, DatePicker, Tabs, Tooltip } from "antd";
import classNames from "classnames";
import dayjs from "dayjs";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import { addDays, addMonths, type CalendarDate, today as getToday, toIsoDate } from "../Astronomy/Zoned.ts";
import { CalendarLegend } from "../Components/CalendarIcons.tsx";
import { DayChart } from "../Components/DayChart.tsx";
import { DayDetails } from "../Components/DayDetails.tsx";
import { MonthGrid } from "../Components/MonthGrid.tsx";
import { MoonPhaseList } from "../Components/MoonPhaseList.tsx";
import { TwilightList } from "../Components/TwilightList.tsx";
import { useAntdToken } from "../Context/AntdThemeContext.tsx";
import { useSettings } from "../Context/SettingsContext.tsx";
import { useDayData, useMonthData } from "../Hooks/UseCalendarData.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { formatMonth } from "../Utilities/Format.ts";

type CalendarTab = "sun" | "moon" | "day";

/** The sun and moon calendar of a month, the details of the selected day and the upcoming moon phases. */
let CalendarView = ({ className }: BaseProps) => {
    const { t, i18n } = useTranslation();
    const { token } = useAntdToken();
    const { place, firstDayOfWeek, hourCycle, moonView } = useSettings();
    const tilted = moonView === "sky";
    const timeZone = place.timeZone;
    const southern = place.latitude < 0;

    const [selected, setSelected] = React.useState<CalendarDate>(() => getToday(timeZone));
    const [view, setView] = React.useState(() => ({ year: selected.year, month: selected.month }));
    const [tab, setTab] = React.useState<CalendarTab>("sun");
    const today = getToday(timeZone);

    const weeks = useMonthData(view.year, view.month, place, firstDayOfWeek);
    const day = useDayData(selected, place);
    const phasesFrom = React.useMemo(() => new Date(), []);

    /** Selects a day and shows its month. */
    const select = React.useCallback((date: CalendarDate) => {
        setSelected(date);
        setView({ year: date.year, month: date.month });
    }, []);

    const moveMonth = (months: number) => {
        const next = addMonths({ ...view, day: 1 }, months);
        setView({ year: next.year, month: next.month });
    };

    const goToday = () => select(getToday(timeZone));

    const cssVariables = {
        "--rs-text": token.colorText,
        "--rs-text-secondary": token.colorTextSecondary,
        "--rs-cell-bg": token.colorBgContainer,
        "--rs-muted-bg": token.colorFillQuaternary,
        "--rs-weekend-bg": token.colorWarningBg,
        "--rs-today-bg": token.colorInfoBg,
        "--rs-border": token.colorBorderSecondary,
        "--rs-primary": token.colorPrimary,
        "--rs-primary-hover": token.colorPrimaryHover,
        "--rs-rise": token.colorSuccess,
        "--rs-set": token.colorError,
        "--rs-icon": token.colorTextTertiary,
    } as React.CSSProperties;

    const grid = (mode: "sun" | "moon") => (
        <>
            <MonthGrid
                weeks={weeks}
                mode={mode}
                selected={selected}
                today={today}
                timeZone={timeZone}
                hourCycle={hourCycle}
                southern={southern}
                tilted={tilted}
                onSelect={select}
            />
            <CalendarLegend
                mode={mode}
                note={
                    mode === "moon"
                        ? t(
                              tilted
                                  ? "calendar.moonLegendSky"
                                  : southern
                                    ? "calendar.moonLegendSouthern"
                                    : "calendar.moonLegendNorthern"
                          )
                        : undefined
                }
            />
        </>
    );

    return (
        <div className={classNames(CalendarView.name, className)} style={cssVariables}>
            <div className="CalendarView-main">
                <div className="CalendarView-toolbar">
                    <Tooltip title={t("calendar.previousMonth")}>
                        <Button
                            icon={<FontAwesomeIcon icon={faChevronLeft} />}
                            aria-label={t("calendar.previousMonth")}
                            onClick={() => moveMonth(-1)}
                        />
                    </Tooltip>
                    <Button onClick={goToday}>{t("calendar.today")}</Button>
                    <Tooltip title={t("calendar.nextMonth")}>
                        <Button
                            icon={<FontAwesomeIcon icon={faChevronRight} />}
                            aria-label={t("calendar.nextMonth")}
                            onClick={() => moveMonth(1)}
                        />
                    </Tooltip>
                    <h2 className="CalendarView-month">{formatMonth({ ...view, day: 1 }, i18n.language)}</h2>
                    <DatePicker
                        aria-label={t("calendar.pickDate")}
                        placeholder={t("calendar.pickDate")}
                        allowClear={false}
                        suffix={<FontAwesomeIcon icon={faCalendarDays} />}
                        value={dayjs(toIsoDate(selected))}
                        onChange={value => {
                            if (value) {
                                select({ year: value.year(), month: value.month() + 1, day: value.date() });
                            }
                        }}
                    />
                </div>
                <Tabs
                    activeKey={tab}
                    onChange={key => setTab(key as CalendarTab)}
                    items={[
                        {
                            key: "sun",
                            label: (
                                <span>
                                    <FontAwesomeIcon icon={faSun} /> {t("calendar.sunTab")}
                                </span>
                            ),
                            children: grid("sun"),
                        },
                        {
                            key: "moon",
                            label: (
                                <span>
                                    <FontAwesomeIcon icon={faMoon} /> {t("calendar.moonTab")}
                                </span>
                            ),
                            children: grid("moon"),
                        },
                        {
                            key: "day",
                            label: t("calendar.dayTab"),
                            children: (
                                <div className="CalendarView-day">
                                    <Card size="small" title={t("chart.title")}>
                                        <DayChart
                                            date={selected}
                                            range={day.range}
                                            samples={day.samples}
                                            twilights={day.twilights}
                                            timeZone={timeZone}
                                            hourCycle={hourCycle}
                                            tilted={tilted}
                                            southern={southern}
                                        />
                                    </Card>
                                    <Card size="small" title={t("chart.twilights")}>
                                        <TwilightList
                                            periods={day.twilights}
                                            timeZone={timeZone}
                                            hourCycle={hourCycle}
                                        />
                                    </Card>
                                </div>
                            ),
                        },
                    ]}
                />
            </div>
            <div className="CalendarView-side">
                <DayDetails
                    date={selected}
                    sun={day.sun}
                    moon={day.moon}
                    middle={new Date((day.range.start.getTime() + day.range.end.getTime()) / 2)}
                    timeZone={timeZone}
                    hourCycle={hourCycle}
                    southern={southern}
                    tilted={tilted}
                    onPreviousDay={() => select(addDays(selected, -1))}
                    onNextDay={() => select(addDays(selected, 1))}
                />
                <MoonPhaseList from={phasesFrom} timeZone={timeZone} hourCycle={hourCycle} southern={southern} />
            </div>
        </div>
    );
};

CalendarView = styled(CalendarView)`
    display: flex;
    gap: 16px;
    align-items: flex-start;
    color: var(--rs-text);
    .CalendarView-main {
        flex: 1;
        min-width: 0;
    }
    .CalendarView-side {
        width: 320px;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    .CalendarView-toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }
    .CalendarView-month {
        flex: 1;
        margin: 0 8px;
        font-size: 1.3em;
        text-transform: capitalize;
        white-space: nowrap;
    }
    .CalendarView-day {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    @media (max-width: 1000px) {
        flex-direction: column;
        align-items: stretch;
        .CalendarView-side {
            width: auto;
        }
    }
`;

export { CalendarView };
