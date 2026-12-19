import classNames from "classnames";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import type { TwilightPeriod } from "../Astronomy/SunMoon.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { formatDuration, formatTime, type HourCycle } from "../Utilities/Format.ts";
import { twilightColors } from "./DayChart.tsx";

/** The props for the {@link TwilightList} component. */
type TwilightListProps = {
    periods: TwilightPeriod[];
    timeZone: string;
    hourCycle: HourCycle;
} & BaseProps;

/** The night, twilight and daylight periods of a day in order, the current one marked. */
let TwilightList = ({ className, periods, timeZone, hourCycle }: TwilightListProps) => {
    const { t, i18n } = useTranslation();
    const now = new Date();
    const time = (value: Date) => formatTime(value, timeZone, i18n.language, hourCycle);

    return (
        <ul className={classNames(TwilightList.name, className)}>
            {periods.map(p => {
                const current = now >= p.start && now < p.end;
                return (
                    <li key={p.start.getTime()} className={classNames({ "TwilightList-current": current })}>
                        <span className="TwilightList-swatch" style={{ background: twilightColors[p.kind] }} />
                        <span className="TwilightList-name">{t(`twilight.${p.kind}`)}</span>
                        <span className="TwilightList-time">
                            {t("twilight.period", { start: time(p.start), end: time(p.end) })}
                        </span>
                        <span className="TwilightList-length">
                            {formatDuration((p.end.getTime() - p.start.getTime()) / 60000)}
                        </span>
                        {current && <span className="TwilightList-now">{t("twilight.current")}</span>}
                    </li>
                );
            })}
        </ul>
    );
};

TwilightList = styled(TwilightList)`
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 4px;
    font-variant-numeric: tabular-nums;
    li {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }
    .TwilightList-swatch {
        width: 16px;
        height: 16px;
        border-radius: 4px;
        border: 1px solid var(--rs-border);
        flex-shrink: 0;
    }
    .TwilightList-name {
        min-width: 14em;
    }
    .TwilightList-time {
        min-width: 8em;
    }
    .TwilightList-length {
        color: var(--rs-text-secondary);
    }
    .TwilightList-current {
        font-weight: 700;
    }
    .TwilightList-now {
        color: var(--rs-primary);
    }
`;

export { TwilightList };
