import { describe, expect, it } from "vitest";
import {
  computeFittedCamera,
  computeSceneFitRadius,
} from "@/components/Scene/cameraFit";
import {
  CAMERA_FOV,
  MAX_CAMERA_DISTANCE,
  MIN_CAMERA_DISTANCE,
  MOON_RADIUS,
} from "@/components/Scene/constants";
import { MOON_ORBIT_RADIUS } from "@/lib/scene/values";

describe("computeSceneFitRadius", () => {
  it("falls back to Moon's orbit radius plus Moon radius when there are no NEOs", () => {
    expect(computeSceneFitRadius([])).toBeCloseTo(
      MOON_ORBIT_RADIUS + MOON_RADIUS,
      6
    );
  });

  it("expands to include the farthest NEO plus its visual radius margin", () => {
    const radius = computeSceneFitRadius([
      { distance: 4.5, size: 0.2 },
      { distance: 13.5, size: 0.35 },
      { distance: 9.0, size: 0.4 },
    ]);

    expect(radius).toBeCloseTo(13.5 + 0.35 * 2, 6);
  });

  it("never shrinks below the Moon's orbit when all NEOs pass inside it", () => {
    const radius = computeSceneFitRadius([
      { distance: 2.2, size: 0.15 },
      { distance: 3.8, size: 0.2 },
    ]);

    expect(radius).toBeCloseTo(MOON_ORBIT_RADIUS + MOON_RADIUS, 6);
  });
});

describe("computeFittedCamera", () => {
  it("pulls the camera farther back on a portrait phone aspect so the full fitRadius stays inside horizontal bounds", () => {
    const fitRadius = 14.0;
    const desktop = computeFittedCamera({
      aspect: 1280 / 800,
      fovDeg: CAMERA_FOV,
      fitRadius,
    });
    const phone = computeFittedCamera({
      aspect: 390 / 844,
      fovDeg: CAMERA_FOV,
      fitRadius,
    });

    expect(phone.distance).toBeGreaterThan(desktop.distance);

    const halfV = (CAMERA_FOV * Math.PI) / 360;
    const halfHPhone = Math.atan(Math.tan(halfV) * (390 / 844));
    const halfHDesktop = Math.atan(Math.tan(halfV) * (1280 / 800));

    // At the computed distance, a sphere of fitRadius projects strictly inside both axes.
    expect(phone.distance * Math.sin(halfHPhone)).toBeGreaterThan(fitRadius);
    expect(phone.distance * Math.sin(halfV)).toBeGreaterThan(fitRadius);
    expect(desktop.distance * Math.sin(halfHDesktop)).toBeGreaterThan(fitRadius);
    expect(desktop.distance * Math.sin(halfV)).toBeGreaterThan(fitRadius);
  });

  it("keeps Earth and Moon's orbit framed tightly on an empty day without violating MIN_CAMERA_DISTANCE", () => {
    const emptyRadius = computeSceneFitRadius([]);
    const desktopEmpty = computeFittedCamera({
      aspect: 1280 / 800,
      fovDeg: CAMERA_FOV,
      fitRadius: emptyRadius,
    });
    const phoneEmpty = computeFittedCamera({
      aspect: 390 / 844,
      fovDeg: CAMERA_FOV,
      fitRadius: emptyRadius,
    });

    expect(desktopEmpty.distance).toBeGreaterThanOrEqual(MIN_CAMERA_DISTANCE);
    expect(phoneEmpty.distance).toBeGreaterThan(desktopEmpty.distance);

    const halfV = (CAMERA_FOV * Math.PI) / 360;
    const halfHPhone = Math.atan(Math.tan(halfV) * (390 / 844));
    expect(phoneEmpty.distance * Math.sin(halfHPhone)).toBeGreaterThan(
      MOON_ORBIT_RADIUS + MOON_RADIUS
    );
  });

  it("raises maxDistance when narrow portrait framing requires pulling past the base limit", () => {
    const phoneFar = computeFittedCamera({
      aspect: 390 / 844,
      fovDeg: CAMERA_FOV,
      fitRadius: 18.5,
    });

    expect(phoneFar.distance).toBeGreaterThan(MAX_CAMERA_DISTANCE);
    expect(phoneFar.maxDistance).toBeGreaterThan(phoneFar.distance);
  });

  it("returns position matching the computed distance along the default elevation angle", () => {
    const fitted = computeFittedCamera({
      aspect: 1280 / 800,
      fovDeg: CAMERA_FOV,
      fitRadius: 12,
    });

    const [x, y, z] = fitted.position;
    expect(x).toBe(0);
    expect(y).toBeGreaterThan(0);
    expect(z).toBeGreaterThan(y);
    expect(Math.hypot(x, y, z)).toBeCloseTo(fitted.distance, 6);
  });
});
