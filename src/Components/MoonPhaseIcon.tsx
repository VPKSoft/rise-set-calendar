import classNames from "classnames";
import { styled } from "styled-components";
import type { BaseProps } from "../Types/BaseTypes.ts";

/** The props for the {@link MoonPhaseIcon} component. */
type MoonPhaseIconProps = {
    /** The phase angle in degrees: 0 new moon, 90 first quarter, 180 full moon, 270 last quarter. */
    phaseAngle: number;
    /** The size in pixels. */
    size?: number;
    /** Mirrors the moon as it is seen from the southern hemisphere (waxing lit from the left). */
    southern?: boolean;
    /**
     * Tilts the moon as it is seen in the sky: the angle of the middle of the bright limb from "up",
     * counterclockwise in degrees (from {@link getMoonBrightLimbZenithAngle}). Overrides `southern`.
     */
    brightLimbAngle?: number;
    /** The accessible label; the icon is decorative without one. */
    title?: string;
} & BaseProps;

/**
 * Gets the SVG path of the lit part of the moon disc centered at (r, r). The lit part is bounded by half of the
 * disc's edge and the terminator, a half ellipse whose horizontal radius is r·|cos(phase)|.
 */
const getLitPath = (phaseAngle: number, r: number) => {
    const angle = ((phaseAngle % 360) + 360) % 360;
    const waxing = angle < 180;
    const gibbous = Math.cos((angle * Math.PI) / 180) < 0;
    const rx = Math.abs(r * Math.cos((angle * Math.PI) / 180));
    // SVG sweep flag 1 draws clockwise on the screen. The edge goes from the top to the bottom along the lit side,
    // the terminator back to the top through the lit (gibbous) or the dark (crescent) half.
    const edgeSweep = waxing ? 1 : 0;
    const terminatorSweep = waxing === gibbous ? 1 : 0;
    return `M ${r} 0 A ${r} ${r} 0 0 ${edgeSweep} ${r} ${2 * r} A ${rx} ${r} 0 0 ${terminatorSweep} ${r} 0 Z`;
};

/**
 * Gets the SVG transform of the moon drawing. Unrotated, the bright limb of a waxing moon points right (270°
 * counterclockwise from up) and of a waning moon left (90°); SVG rotates clockwise.
 */
const getMoonTransform = (phaseAngle: number, southern: boolean, brightLimbAngle?: number) => {
    if (brightLimbAngle !== undefined) {
        const unrotated = ((phaseAngle % 360) + 360) % 360 < 180 ? 270 : 90;
        return `rotate(${(unrotated - brightLimbAngle).toFixed(1)} 50 50)`;
    }
    return southern ? "translate(100 0) scale(-1 1)" : undefined;
};

/** Draws the moon in a phase. */
let MoonPhaseIcon = ({
    className,
    phaseAngle,
    size = 32,
    southern = false,
    brightLimbAngle,
    title,
}: MoonPhaseIconProps) => {
    const r = 50;
    return (
        <svg
            className={classNames(MoonPhaseIcon.name, className)}
            width={size}
            height={size}
            viewBox="-2 -2 104 104"
            role={title ? "img" : undefined}
            aria-label={title}
            aria-hidden={title ? undefined : true}
        >
            {title && <title>{title}</title>}
            <g transform={getMoonTransform(phaseAngle, southern, brightLimbAngle)}>
                <circle className="MoonPhaseIcon-dark" cx={r} cy={r} r={r} />
                <path className="MoonPhaseIcon-lit" d={getLitPath(phaseAngle, r)} />
                <circle className="MoonPhaseIcon-edge" cx={r} cy={r} r={r} />
            </g>
        </svg>
    );
};

MoonPhaseIcon = styled(MoonPhaseIcon)`
    flex-shrink: 0;
    .MoonPhaseIcon-dark {
        fill: #2b3140;
    }
    .MoonPhaseIcon-lit {
        fill: #f4f1de;
    }
    .MoonPhaseIcon-edge {
        fill: none;
        stroke: #8a93a6;
        stroke-width: 2;
    }
`;

export { getLitPath, getMoonTransform, MoonPhaseIcon };
