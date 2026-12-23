import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Card, Descriptions, Tooltip } from "antd";
import classNames from "classnames";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import type { MoonDay, SunDay } from "../Astronomy/SunMoon.ts";
import { type CalendarDate, getUtcOffsetMinutes } from "../Astronomy/Zoned.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import {
    formatDuration,
    formatLongDate,
    formatNumber,
    formatTime,
    formatUtcOffset,
    type HourCycle,
} from "../Utilities/Format.ts";
import { IconLabel } from "./CalendarIcons.tsx";
import { MoonPhaseIcon } from "./MoonPhaseIcon.tsx";

/** The mean length of the synodic month (new moon to new moon) in days. */
const synodicMonth = 29.530589;

/** The props for the {@link DayDetails} component. */
type DayDetailsProps = {
    date: CalendarDate;
    sun: SunDay;
    moon: MoonDay;
    /** The middle of the day, for the UTC offset. */
    middle: Date;
    timeZone: string;
    hourCycle: HourCycle;
    southern: boolean;
    /** Tilts the moon as it is seen in the sky at its transit. */
    tilted: boolean;
    onPreviousDay: () => void;
    onNextDay: () => void;
} & BaseProps;

/** The sun and moon summary of the selected day. */
let DayDetails = ({
    className,
    date,
    sun,
    moon,
    middle,
    timeZone,
    hourCycle,
    southern,
    tilted,
    onPreviousDay,
    onNextDay,
}: DayDetailsProps) => {
    const { t, i18n } = useTranslation();
    const locale = i18n.language;
    const time = (value: Date | null) => formatTime(value, timeZone, locale, hourCycle);

    const sunRise = () => {
        if (sun.rise) {
            return time(sun.rise);
        }
        return sun.state === "polarDay" ? t("calendar.polarDay") : t("details.doesNotRise");
    };
    const sunSet = () => {
        if (sun.set) {
            return time(sun.set);
        }
        return sun.state === "polarNight" ? t("calendar.polarNight") : t("details.doesNotSet");
    };

    const phaseName = t(`phases.${moon.phase}`);
    const age = Math.round((moon.phaseAngle / 360) * synodicMonth);

    return (
        <Card
            size="small"
            className={classNames(DayDetails.name, className)}
            title={
                <div className="DayDetails-title">
                    <Tooltip title={t("details.previousDay")}>
                        <Button
                            size="small"
                            type="text"
                            icon={<FontAwesomeIcon icon={faChevronLeft} />}
                            aria-label={t("details.previousDay")}
                            onClick={onPreviousDay}
                        />
                    </Tooltip>
                    <span className="DayDetails-date">{formatLongDate(date, locale)}</span>
                    <Tooltip title={t("details.nextDay")}>
                        <Button
                            size="small"
                            type="text"
                            icon={<FontAwesomeIcon icon={faChevronRight} />}
                            aria-label={t("details.nextDay")}
                            onClick={onNextDay}
                        />
                    </Tooltip>
                </div>
            }
        >
            <Descriptions size="small" column={1} title={t("details.sun")} className="DayDetails-section">
                <Descriptions.Item label={<IconLabel kind="rise">{t("details.sunrise")}</IconLabel>}>
                    {sunRise()}
                </Descriptions.Item>
                <Descriptions.Item label={<IconLabel kind="set">{t("details.sunset")}</IconLabel>}>
                    {sunSet()}
                </Descriptions.Item>
                <Descriptions.Item label={<IconLabel kind="noon">{t("details.solarNoon")}</IconLabel>}>
                    {time(sun.noon)}
                </Descriptions.Item>
                <Descriptions.Item label={<IconLabel kind="altitude">{t("details.noonAltitude")}</IconLabel>}>
                    {sun.noonAltitude === null ? "-" : `${sun.noonAltitude.toFixed(2)}°`}
                </Descriptions.Item>
                <Descriptions.Item label={<IconLabel kind="length">{t("details.dayLength")}</IconLabel>}>
                    {formatDuration(sun.daylightMinutes)}
                </Descriptions.Item>
            </Descriptions>
            <Descriptions size="small" column={1} title={t("details.moon")} className="DayDetails-section">
                <Descriptions.Item label={<IconLabel kind="rise">{t("details.moonrise")}</IconLabel>}>
                    {moon.rise ? time(moon.rise) : t("details.doesNotRise")}
                </Descriptions.Item>
                <Descriptions.Item label={<IconLabel kind="set">{t("details.moonset")}</IconLabel>}>
                    {moon.set ? time(moon.set) : t("details.doesNotSet")}
                </Descriptions.Item>
                <Descriptions.Item label={t("details.moonTransit")}>
                    {moon.transit && moon.transitAltitude !== null
                        ? t("details.transitValue", {
                              time: time(moon.transit),
                              altitude: moon.transitAltitude.toFixed(1),
                          })
                        : "-"}
                </Descriptions.Item>
                <Descriptions.Item label={t("details.phase")}>
                    <span className="DayDetails-phase">
                        <MoonPhaseIcon
                            phaseAngle={moon.phaseAngle}
                            size={22}
                            southern={southern}
                            brightLimbAngle={tilted ? moon.brightLimbAngle : undefined}
                        />
                        {moon.quarterTime
                            ? t("details.phaseAt", { phase: phaseName, time: time(moon.quarterTime) })
                            : phaseName}
                    </span>
                </Descriptions.Item>
                {moon.supermoonDistance !== null && (
                    <Descriptions.Item label={<IconLabel kind="supermoon">{t("phases.supermoon")}</IconLabel>}>
                        {t("details.supermoonDistance", { distance: formatNumber(moon.supermoonDistance, locale) })}
                    </Descriptions.Item>
                )}
                <Descriptions.Item label={t("details.illumination")}>
                    {(moon.illumination * 100).toFixed(1)} %
                </Descriptions.Item>
                <Descriptions.Item label={t("details.age")}>{t("details.moonAge", { count: age })}</Descriptions.Item>
            </Descriptions>
            <div className="DayDetails-zone">
                {t("details.timeZone")}: {timeZone} ({formatUtcOffset(getUtcOffsetMinutes(middle, timeZone))})
            </div>
        </Card>
    );
};

DayDetails = styled(DayDetails)`
    font-variant-numeric: tabular-nums;
    .DayDetails-title {
        display: flex;
        align-items: center;
        gap: 4px;
    }
    .DayDetails-date {
        flex: 1;
        text-align: center;
        white-space: normal;
    }
    .DayDetails-section + .DayDetails-section {
        margin-top: 12px;
    }
    .ant-descriptions-header {
        margin-bottom: 4px;
    }
    .ant-descriptions-item {
        padding-bottom: 2px !important;
    }
    .DayDetails-phase {
        display: inline-flex;
        align-items: center;
        gap: 6px;
    }
    .DayDetails-zone {
        margin-top: 10px;
        font-size: 0.85em;
        opacity: 0.75;
    }
`;

export { DayDetails };
