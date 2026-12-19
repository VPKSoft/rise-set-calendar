import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Segmented, Tooltip } from "antd";
import classNames from "classnames";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import type { CalendarDate } from "../Astronomy/Zoned.ts";
import { useRepeatPress } from "../Hooks/UseRepeatPress.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { formatDuration, formatShortDate } from "../Utilities/Format.ts";
import { IconLabel } from "./CalendarIcons.tsx";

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
            <span className="DayStepper-date">{formatShortDate(date, i18n.language)}</span>
            <Tooltip title={t(`stepper.forward.${step}`)}>
                <Button
                    size="small"
                    icon={<FontAwesomeIcon icon={faChevronRight} />}
                    aria-label={t(`stepper.forward.${step}`)}
                    {...forward}
                />
            </Tooltip>
            <span className="DayStepper-length" title={t("details.dayLength")}>
                <IconLabel kind="length">{formatDuration(daylightMinutes)}</IconLabel>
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
    .DayStepper-date {
        min-width: 7.5em;
        text-align: center;
    }
    .DayStepper-length {
        min-width: 4em;
    }
`;

export type { DayStep };
export { DayStepper };
