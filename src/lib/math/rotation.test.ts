import { describe, expect, it } from "vitest";
import { degToRad, radToDeg } from "./format";
import {
  applyTransform,
  relativeRotation,
  relativeTransform,
  rotationFromEulerZyx,
  rotationFromMatrix,
  rotationFromQuaternion,
  transformFromMatrix,
} from "./rotation";

const closeTo = (received: number, expected: number, digits = 5) => {
  expect(received).toBeCloseTo(expected, digits);
};

describe("rotation conversions", () => {
  it("converts identity matrix", () => {
    const rotation = rotationFromMatrix([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(rotation.quaternionWxyz).toEqual([1, 0, 0, 0]);
    closeTo(rotation.angleRad, 0);
  });

  it("converts a z-axis 90 degree quaternion to matrix and euler ZYX", () => {
    const rotation = rotationFromQuaternion([Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
    closeTo(rotation.matrix[0][0], 0);
    closeTo(rotation.matrix[0][1], -1);
    closeTo(rotation.matrix[1][0], 1);
    closeTo(radToDeg(rotation.eulerZyxRad[0]), 90);
  });

  it("round-trips ZYX yaw pitch roll", () => {
    const rotation = rotationFromEulerZyx([degToRad(30), degToRad(20), degToRad(10)]);
    closeTo(radToDeg(rotation.eulerZyxRad[0]), 30);
    closeTo(radToDeg(rotation.eulerZyxRad[1]), 20);
    closeTo(radToDeg(rotation.eulerZyxRad[2]), 10);
  });

  it("computes relative rotation", () => {
    const a = rotationFromEulerZyx([0, 0, 0]);
    const b = rotationFromEulerZyx([degToRad(90), 0, 0]);
    const delta = relativeRotation(a, b);
    closeTo(radToDeg(delta.angleRad), 90);
  });
});

describe("transform operations", () => {
  it("computes relative transform and reference point delta", () => {
    const a = transformFromMatrix([
      [1, 0, 0, 1],
      [0, 1, 0, 2],
      [0, 0, 1, 3],
      [0, 0, 0, 1],
    ]);
    const b = transformFromMatrix([
      [1, 0, 0, 2],
      [0, 1, 0, 2],
      [0, 0, 1, 4],
      [0, 0, 0, 1],
    ]);
    const delta = relativeTransform(a, b);
    expect(delta.translation).toEqual([1, 0, 1]);
    expect(applyTransform(b, [0, 0, 0])).toEqual([2, 2, 4]);
  });
});
