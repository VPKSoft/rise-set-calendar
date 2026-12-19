import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Segmented, Tooltip } from "antd";
import classNames from "classnames";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import type { CalendarDate } from "../Astronomy/Zoned.ts";
import { useRepeatPress } from "../Hooks/UseRepeatPress.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { formatDuration, formatShortDate } from "../Utilities/Format.ts";
import { IconLabel } from "./CalendarIcons.tsx";

/** Gets the short dates of a year that cover every weekday and month name, to find the widest of them. */
const getDateSamples = (year: number, locale: string) => {
    const samples = new Set<string>();
    for (let month = 1; month <= 12; month++) {
        // Seven days in a row cover every weekday name; two-digit days are the widest.
        for (let day = 22; day <= 28; day++) {
            samples.add(formatShortDate({ year, month, day }, locale));
        }
    }
    return [...samples];
};

/**
 * Measures the widest of the texts in the font of the element and gives it as the element's minimum width, so the
 * element keeps its width when its text changes.
 */
const useWidestTextWidth = <T extends HTMLElement>(texts: string[]) => {
    const ref = React.useRef<T>(null);
    const [width, setWidth] = React.useState<number>();

    React.useLayoutEffect(() => {
        let active = true;
        const measure = () => {
            const element = ref.current;
            if (!active || !element) {
                return;
            }
            const probe = document.createElement("span");
            probe.style.position = "absolute";
            probe.style.visibility = "hidden";
            probe.style.whiteSpace = "nowrap";
            element.appendChild(probe);
            let widest = 0;
            for (const text of texts) {
                probe.textContent = text;
                widest = Math.max(widest, probe.getBoundingClientRect().width);
            }
            probe.remove();
            setWidth(widest > 0 ? Math.ceil(widest) : undefined);
        };
        measure();
        // A web font that loads later changes the widths.
        document.fonts?.ready.then(measure);
        return () => {
            active = false;
        };
    }, [texts]);

    return [ref, width] as const;
};

/** The size of one step of the {@link DayStepper}. */
type DayStep = "day" | "week" | "month";

/** The props for the {@link DayStepper} component. */
type DayStepperProps = {
    date: CalendarDate;
    /** The day length of the date in minutes. */
    daylightMinutes: number;
    step: DayStep;
    onStepChange: (step: DayStep) => void;
    /** Moves the date one step backward (-1) or forward (1). */
    onMove: (direction: -1 | 1) => void;
} & BaseProps;

/**
 * Moves the selected day backward and forward by a day, a week or a month, repeating while a button is held, and
 * shows the date and its day length.
 */
let DayStepper = ({ className, date, daylightMinutes, step, onStepChange, onMove }: DayStepperProps) => {
    const { t, i18n } = useTranslation();
    const back = useRepeatPress(() => onMove(-1));
    const forward = useRepeatPress(() => onMove(1));
    const dateSamples = React.useMemo(() => getDateSamples(date.year, i18n.language), [date.year, i18n.language]);
    const [dateRef, dateWidth] = useWidestTextWidth<HTMLSpanElement>(dateSamples);

    return (
        <div className={classNames(DayStepper.name, className)}>
            <Segmented<DayStep>
                size="small"
                value={step}
                onChange={onStepChange}
                aria-label={t("stepper.stepSize")}
                options={[
                    { value: "day", label: t("stepper.day") },
                    { value: "week", label: t("stepper.week") },
                    { value: "month", label: t("stepper.month") },
                ]}
            />
            <Tooltip title={t(`stepper.back.${step}`)}>
                <Button
                    size="small"
                    icon={<FontAwesomeIcon icon={faChevronLeft} />}
                    aria-label={t(`stepper.back.${step}`)}
                    {...back}
                />
            </Tooltip>
            <span className="DayStepper-date" ref={dateRef} style={{ minWidth: dateWidth }}>
                {formatShortDate(date, i18n.language)}
            </span>
            <Tooltip title={t(`stepper.forward.${step}`)}>
                <Button
                    size="small"
                    icon={<FontAwesomeIcon icon={faChevronRight} />}
                    aria-label={t(`stepper.forward.${step}`)}
                    {...forward}
                />
            </Tooltip>
            <span className="DayStepper-fixed DayStepper-length" title={t("details.dayLength")}>
                <IconLabel kind="length">{formatDuration(daylightMinutes)}</IconLabel>
                <span className="DayStepper-sizer" aria-hidden="true">
                    <IconLabel kind="length">{formatDuration(24 * 60)}</IconLabel>
                </span>
            </span>
        </div>
    );
};

DayStepper = styled(DayStepper)`
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-weight: normal;
    font-variant-numeric: tabular-nums;
    /* The text and a hidden copy of its widest value share one grid cell, so the width never changes. */
    .DayStepper-fixed {
        display: inline-grid;
        white-space: nowrap;
        > * {
            grid-area: 1 / 1;
        }
    }
    .DayStepper-sizer {
        visibility: hidden;
    }
    .DayStepper-date {
        position: relative;
        text-align: center;
        white-space: nowrap;
    }
`;

export type { DayStep };
export { DayStepper };
