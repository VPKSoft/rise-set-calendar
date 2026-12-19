/** The eight compass points, clockwise from the north. */
const compassPoints = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;

/** A compass point. */
type CompassPoint = (typeof compassPoints)[number];

/**
 * Gets the nearest compass point of an azimuth and the difference from it.
 * @param azimuth The direction in degrees (0 north, 90 east).
 * @returns The point, the signed difference in degrees (-22.5–22.5) and the azimuth normalized to 0–360.
 */
const getCompassPoint = (azimuth: number) => {
    const normalized = ((azimuth % 360) + 360) % 360;
    const index = Math.round(normalized / 45) % 8;
    let difference = normalized - index * 45;
    if (difference > 180) {
        difference -= 360;
    }
    return { point: compassPoints[index] as CompassPoint, difference, azimuth: normalized };
};

export type { CompassPoint };
export { compassPoints, getCompassPoint };
