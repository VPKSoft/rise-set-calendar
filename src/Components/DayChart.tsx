import classNames from "classnames";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { styled } from "styled-components";
import { getCompassPoint } from "../Astronomy/Compass.ts";
import type { SkyPosition, SkySample, TwilightKind, TwilightPeriod } from "../Astronomy/SunMoon.ts";
import { type CalendarDate, type TimeRange, zonedTimeToInstant } from "../Astronomy/Zoned.ts";
import { useElementSize } from "../Hooks/UseElementSize.ts";
import type { BaseProps } from "../Types/BaseTypes.ts";
import { formatTime, type HourCycle } from "../Utilities/Format.ts";
import { MoonPhaseIcon } from "./MoonPhaseIcon.tsx";

/** The colors of the twilights (the palette of the original SunMoonCalendar). */
const twilightColors: Record<TwilightKind, string> = {
    night: "#1f252d",
    astronomical: "#263e66",
    nautical: "#4773bb",
    civil: "#87a4d3",
    day: "#dbe9ff",
};

const sunColor = "#f5a623";
const moonColor = "#8f9bb3";

/** The props for the {@link DayChart} component. */
type DayChartProps = {
    date: CalendarDate;
    range: TimeRange;
    samples: SkySample[];
    twilights: TwilightPeriod[];
    timeZone: string;
    hourCycle: HourCycle;
    /** Draws the moon of the readout tilted as it is seen in the sky. */
    tilted: boolean;
    southern: boolean;
} & BaseProps;

/** The smallest height of the chart in pixels; it grows to fill the height it is given. */
const minHeight = 260;
const margin = { left: 38, right: 8, top: 8, bottom: 24 };

/** The altitude of the sun and the moon over one day, on the twilights, with a pointer readout. */
let DayChart = ({
    className,
    date,
    range,
    samples,
    twilights,
    timeZone,
    hourCycle,
    tilted,
    southern,
}: DayChartProps) => {
    const { t, i18n } = useTranslation();
    const locale = i18n.language;
    const [plotRef, width, measuredHeight] = useElementSize<HTMLDivElement>(600, minHeight);
    const height = Math.max(minHeight, measuredHeight);
    const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
    const [now, setNow] = React.useState(() => new Date());

    React.useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60000);
        return () => window.clearInterval(timer);
    }, []);

    const plotWidth = Math.max(100, width - margin.left - margin.right);
    const plotHeight = height - margin.top - margin.bottom;
    const start = range.start.getTime();
    const span = range.end.getTime() - start;

    const x = React.useCallback(
        (time: Date) => margin.left + ((time.getTime() - start) / span) * plotWidth,
        [start, span, plotWidth]
    );
    const y = (altitude: number) => margin.top + ((90 - altitude) / 180) * plotHeight;

    const toPath = (get: (s: SkySample) => SkyPosition) =>
        samples
            .map((s, i) => `${i === 0 ? "M" : "L"}${x(s.time).toFixed(1)},${y(get(s).altitude).toFixed(1)}`)
            .join(" ");

    // The hour ticks in local time; on a daylight saving day the ticks are not evenly spaced.
    const hours = [0, 3, 6, 9, 12, 15, 18, 21].map(hour => ({
        hour,
        x: x(zonedTimeToInstant(date, timeZone, hour)),
    }));

    const showNow = now >= range.start && now < range.end;

    const onPointer = (event: React.PointerEvent<SVGSVGElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const fraction = (event.clientX - rect.left - margin.left) / plotWidth;
        if (fraction < 0 || fraction > 1 || samples.length === 0) {
            setHoverIndex(null);
            return;
        }
        setHoverIndex(Math.round(fraction * (samples.length - 1)));
    };

    // Without a pointer on the chart, the readout shows the current moment of today, or the solar noon.
    const defaultIndex = React.useMemo(() => {
        if (samples.length === 0) {
            return null;
        }
        const target = showNow ? now.getTime() : start + span / 2;
        let best = 0;
        for (let i = 1; i < samples.length; i++) {
            if (Math.abs(samples[i].time.getTime() - target) < Math.abs(samples[best].time.getTime() - target)) {
                best = i;
            }
        }
        return best;
    }, [samples, showNow, now, start, span]);

    const index = hoverIndex ?? defaultIndex;
    const sample = index === null ? null : samples[index];

    const describe = (position: SkyPosition) => {
        const compass = getCompassPoint(position.azimuth);
        const sign = compass.difference < 0 ? "−" : "+";
        return `${position.altitude.toFixed(1)}°, ${t(`compass.${compass.point}`)} ${sign}${Math.abs(compass.difference).toFixed(0)}° (${compass.azimuth.toFixed(0)}°)`;
    };

    return (
        <div className={classNames(DayChart.name, className)}>
            <div className="DayChart-plot" ref={plotRef}>
                <svg
                    width={width}
                    height={height}
                    role="img"
                    aria-label={t("chart.description")}
                    onPointerMove={onPointer}
                    onPointerDown={onPointer}
                    onPointerLeave={() => setHoverIndex(null)}
                >
                    <defs>
                        <clipPath id="DayChart-plot">
                            <rect x={margin.left} y={margin.top} width={plotWidth} height={plotHeight} />
                        </clipPath>
                    </defs>
                    <g clipPath="url(#DayChart-plot)">
                        {twilights.map(p => (
                            <rect
                                key={p.start.getTime()}
                                x={x(p.start)}
                                y={margin.top}
                                width={Math.max(0, x(p.end) - x(p.start))}
                                height={plotHeight}
                                fill={twilightColors[p.kind]}
                            >
                                <title>
                                    {`${t(`twilight.${p.kind}`)} ${formatTime(p.start, timeZone, locale, hourCycle)} – ${formatTime(p.end, timeZone, locale, hourCycle)}`}
                                </title>
                            </rect>
                        ))}
                        <rect
                            className="DayChart-below"
                            x={margin.left}
                            y={y(0)}
                            width={plotWidth}
                            height={plotHeight / 2}
                        />
                        {[-60, -30, 30, 60].map(a => (
                            <line
                                key={a}
                                className="DayChart-grid"
                                x1={margin.left}
                                x2={margin.left + plotWidth}
                                y1={y(a)}
                                y2={y(a)}
                            />
                        ))}
                        {hours.map(h => (
                            <line
                                key={h.hour}
                                className="DayChart-grid"
                                x1={h.x}
                                x2={h.x}
                                y1={margin.top}
                                y2={margin.top + plotHeight}
                            />
                        ))}
                        <line
                            className="DayChart-horizon"
                            x1={margin.left}
                            x2={margin.left + plotWidth}
                            y1={y(0)}
                            y2={y(0)}
                        />
                        <path
                            d={toPath(s => s.moon)}
                            fill="none"
                            stroke={moonColor}
                            strokeWidth={2}
                            strokeDasharray="6 3"
                        />
                        <path d={toPath(s => s.sun)} fill="none" stroke={sunColor} strokeWidth={2.5} />
                        {showNow && (
                            <line
                                className="DayChart-now"
                                x1={x(now)}
                                x2={x(now)}
                                y1={margin.top}
                                y2={margin.top + plotHeight}
                            />
                        )}
                        {sample && (
                            <>
                                <line
                                    className="DayChart-cursor"
                                    x1={x(sample.time)}
                                    x2={x(sample.time)}
                                    y1={margin.top}
                                    y2={margin.top + plotHeight}
                                />
                                <circle
                                    cx={x(sample.time)}
                                    cy={y(sample.moon.altitude)}
                                    r={4.5}
                                    fill={moonColor}
                                    stroke="#fff"
                                />
                                <circle
                                    cx={x(sample.time)}
                                    cy={y(sample.sun.altitude)}
                                    r={5}
                                    fill={sunColor}
                                    stroke="#fff"
                                />
                            </>
                        )}
                    </g>
                    {[-90, -60, -30, 0, 30, 60, 90].map(a => (
                        <text
                            key={a}
                            className="DayChart-label"
                            x={margin.left - 4}
                            y={y(a)}
                            textAnchor="end"
                            dominantBaseline="middle"
                        >
                            {a}°
                        </text>
                    ))}
                    {hours.map(h => (
                        <text key={h.hour} className="DayChart-label" x={h.x} y={height - 6} textAnchor="middle">
                            {formatTime(zonedTimeToInstant(date, timeZone, h.hour), timeZone, locale, hourCycle)}
                        </text>
                    ))}
                </svg>
            </div>
            <div className="DayChart-readout" aria-live="polite">
                {sample && (
                    <>
                        <div>
                            <strong>{t("chart.time")}:</strong> {formatTime(sample.time, timeZone, locale, hourCycle)}
                            {hoverIndex === null && showNow && ` (${t("chart.now")})`}
                        </div>
                        <div>
                            <span className="DayChart-swatch" style={{ background: sunColor }} />
                            <strong>{t("chart.sun")}:</strong> {describe(sample.sun)}
                        </div>
                        <div>
                            <span
                                className="DayChart-swatch DayChart-swatch-dashed"
                                style={{ borderColor: moonColor }}
                            />
                            <strong>{t("chart.moon")}:</strong>{" "}
                            <MoonPhaseIcon
                                className="DayChart-moon"
                                phaseAngle={sample.moonPhaseAngle}
                                size={18}
                                southern={southern}
                                brightLimbAngle={tilted ? sample.moonBrightLimbAngle : undefined}
                            />{" "}
                            {describe(sample.moon)}, {Math.round(sample.moonIllumination * 100)} %
                        </div>
                    </>
                )}
            </div>
            <div className="DayChart-hint">{t("chart.hint")}</div>
        </div>
    );
};

DayChart = styled(DayChart)`
    width: 100%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    .DayChart-plot {
        position: relative;
        flex: 1 1 0;
        min-height: ${minHeight}px;
    }
    .DayChart-plot > svg {
        /* Out of the flow, so the chart can shrink back when the space it is given gets smaller. */
        position: absolute;
        inset: 0;
        display: block;
        touch-action: pan-y;
        user-select: none;
    }
    .DayChart-below {
        fill: #000;
        opacity: 0.25;
    }
    .DayChart-grid {
        stroke: #fff;
        stroke-opacity: 0.25;
        stroke-width: 1;
    }
    .DayChart-horizon {
        stroke: #fff;
        stroke-opacity: 0.85;
        stroke-width: 1.5;
    }
    .DayChart-now {
        stroke: #ff4d4f;
        stroke-width: 1.5;
    }
    .DayChart-cursor {
        stroke: #fff;
        stroke-width: 1;
        stroke-dasharray: 3 3;
    }
    .DayChart-label {
        fill: var(--rs-text-secondary);
        font-size: 11px;
        font-variant-numeric: tabular-nums;
    }
    .DayChart-readout {
        margin-top: 6px;
        display: flex;
        flex-wrap: wrap;
        gap: 4px 18px;
        font-variant-numeric: tabular-nums;
        min-height: 22px;
    }
    .DayChart-swatch {
        display: inline-block;
        width: 14px;
        height: 4px;
        margin-right: 6px;
        vertical-align: middle;
        border-radius: 2px;
    }
    .DayChart-swatch-dashed {
        height: 0;
        border-top: 3px dashed;
        border-radius: 0;
    }
    .DayChart-moon {
        vertical-align: -4px;
    }
    .DayChart-hint {
        margin-top: 4px;
        font-size: 0.85em;
        color: var(--rs-text-secondary);
    }
`;

export { DayChart, twilightColors };
