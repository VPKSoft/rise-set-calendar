import { Card } from "antd";
import classNames from "classnames";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import { getMoonQuarters } from "../Astronomy/SunMoon.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { formatDateTime, type HourCycle } from "../Utilities/Format.ts";
import { CalendarIcon } from "./CalendarIcons.tsx";
import { MoonPhaseIcon } from "./MoonPhaseIcon.tsx";

/** The phase angles of the principal phases, for their icons. */
const quarterAngles = { newMoon: 0, firstQuarter: 90, fullMoon: 180, lastQuarter: 270 } as const;

/** The props for the {@link MoonPhaseList} component. */
type MoonPhaseListProps = {
    /** The moment the list starts from. */
    from: Date;
    count?: number;
    timeZone: string;
    hourCycle: HourCycle;
    southern: boolean;
} & BaseProps;

/** The next principal moon phases with their exact moments. */
let MoonPhaseList = ({ className, from, count = 8, timeZone, hourCycle, southern }: MoonPhaseListProps) => {
    const { t, i18n } = useTranslation();
    const quarters = React.useMemo(() => getMoonQuarters(from, count), [from, count]);

    return (
        <Card size="small" title={t("phases.upcoming")} className={classNames(MoonPhaseList.name, className)}>
            <ul>
                {quarters.map(q => (
                    <li key={q.time.getTime()}>
                        <MoonPhaseIcon phaseAngle={quarterAngles[q.phase]} size={22} southern={southern} />
                        <span className="MoonPhaseList-name">
                            {t(`phases.${q.phase}`)}
                            {q.supermoonDistance !== null && (
                                <>
                                    {" "}
                                    <CalendarIcon kind="supermoon" title={t("phases.supermoon")} />
                                </>
                            )}
                        </span>
                        <span className="MoonPhaseList-time">
                            {formatDateTime(q.time, timeZone, i18n.language, hourCycle)}
                        </span>
                    </li>
                ))}
            </ul>
        </Card>
    );
};

MoonPhaseList = styled(MoonPhaseList)`
    ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    li {
        display: grid;
        grid-template-columns: 22px minmax(0, 1fr) auto;
        align-items: center;
        gap: 8px;
    }
    .MoonPhaseList-name {
        font-weight: 600;
    }
    .MoonPhaseList-time {
        font-variant-numeric: tabular-nums;
        text-align: right;
        opacity: 0.85;
    }
`;

export { MoonPhaseList };
