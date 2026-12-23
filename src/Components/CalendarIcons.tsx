import { faClock } from "@fortawesome/free-regular-svg-icons";
import {
    faCircleArrowDown,
    faCircleArrowUp,
    faCompassDrafting,
    faHourglassHalf,
    faStar,
    type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import classNames from "classnames";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import type { BaseProps } from "../Types/BaseTypes.ts";

/** The kinds of values the calendar marks with an icon. */
type CalendarIconKind = "rise" | "set" | "noon" | "altitude" | "length" | "supermoon";

/** The icons of the calendar values; the same icons label them in the day details and the legends. */
const calendarIcons: Record<CalendarIconKind, IconDefinition> = {
    rise: faCircleArrowUp,
    set: faCircleArrowDown,
    noon: faClock,
    altitude: faCompassDrafting,
    length: faHourglassHalf,
    supermoon: faStar,
};

/** The props for the {@link CalendarIcon} component. */
type CalendarIconProps = {
    kind: CalendarIconKind;
    /** The accessible name and tooltip; the icon is decorative without one. */
    title?: string;
} & BaseProps;

/** An icon of a calendar value, colored by its kind (rise green, set red, supermoon gold, the others muted). */
let CalendarIcon = ({ className, kind, title }: CalendarIconProps) => (
    <FontAwesomeIcon
        icon={calendarIcons[kind]}
        className={classNames(CalendarIcon.name, `CalendarIcon-${kind}`, className)}
        title={title}
        aria-hidden={title ? undefined : true}
        fixedWidth
    />
);

CalendarIcon = styled(CalendarIcon)`
    &.CalendarIcon-rise {
        color: var(--rs-rise);
    }
    &.CalendarIcon-set {
        color: var(--rs-set);
    }
    &.CalendarIcon-supermoon {
        color: var(--rs-supermoon);
    }
    &.CalendarIcon-noon,
    &.CalendarIcon-altitude,
    &.CalendarIcon-length {
        color: var(--rs-icon);
    }
`;

/** The props for the {@link CalendarLegend} component. */
type CalendarLegendProps = {
    mode: "sun" | "moon";
    /** A note after the icons. */
    note?: string;
} & BaseProps;

/** Explains the icons of the sun or the moon calendar. */
let CalendarLegend = ({ className, mode, note }: CalendarLegendProps) => {
    const { t } = useTranslation();
    const items: [CalendarIconKind, string][] =
        mode === "sun"
            ? [
                  ["rise", t("details.sunrise")],
                  ["set", t("details.sunset")],
                  ["noon", t("details.solarNoon")],
                  ["altitude", t("details.noonAltitude")],
                  ["length", t("details.dayLength")],
              ]
            : [
                  ["rise", t("details.moonrise")],
                  ["set", t("details.moonset")],
                  ["supermoon", t("phases.supermoonLegend")],
              ];
    return (
        <div className={classNames(CalendarLegend.name, className)}>
            {items.map(([kind, label]) => (
                <span key={kind} className="CalendarLegend-item">
                    <CalendarIcon kind={kind} /> {label}
                </span>
            ))}
            {note && <span className="CalendarLegend-item">{note}</span>}
        </div>
    );
};

CalendarLegend = styled(CalendarLegend)`
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    margin-top: 8px;
    font-size: 0.85em;
    color: var(--rs-text-secondary);
`;

/** A label with the icon of its calendar value in front, for the day details. */
const IconLabel = ({ kind, children }: { kind: CalendarIconKind; children: React.ReactNode }) => (
    <span>
        <CalendarIcon kind={kind} /> {children}
    </span>
);

export type { CalendarIconKind };
export { CalendarIcon, CalendarLegend, calendarIcons, IconLabel };
