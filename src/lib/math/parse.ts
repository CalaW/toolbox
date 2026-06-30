import type { Matrix3, Matrix4, QuaternionWxyz, Vec3 } from "./types";

export function parseNumbers(input: string): number[] {
  const matches = input.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g);
  if (!matches) return [];
  return matches.map(Number);
}

export function parseVec3(input: string): Vec3 {
  const values = parseNumbers(input);
  if (values.length !== 3) {
    throw new Error(`需要 3 个数值，当前解析到 ${values.length} 个。`);
  }
  return [values[0], values[1], values[2]];
}

export function parseQuaternion(input: string, order: "wxyz" | "xyzw"): QuaternionWxyz {
  const values = parseNumbers(input);
  if (values.length !== 4) {
    throw new Error(`需要 4 个数值，当前解析到 ${values.length} 个。`);
  }
  return order === "wxyz"
    ? [values[0], values[1], values[2], values[3]]
    : [values[3], values[0], values[1], values[2]];
}

export function parseMatrix3(input: string): Matrix3 {
  const values = parseNumbers(input);
  if (values.length !== 9) {
    throw new Error(`3x3 矩阵需要 9 个数值，当前解析到 ${values.length} 个。`);
  }
  return [
    [values[0], values[1], values[2]],
    [values[3], values[4], values[5]],
    [values[6], values[7], values[8]],
  ];
}

export function parseMatrix4(input: string): Matrix4 {
  const values = parseNumbers(input);
  if (values.length !== 16) {
    throw new Error(`4x4 矩阵需要 16 个数值，当前解析到 ${values.length} 个。`);
  }
  return [
    [values[0], values[1], values[2], values[3]],
    [values[4], values[5], values[6], values[7]],
    [values[8], values[9], values[10], values[11]],
    [values[12], values[13], values[14], values[15]],
  ];
}
