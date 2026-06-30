export type Vec3 = [number, number, number];
export type QuaternionWxyz = [number, number, number, number];
export type Matrix3 = [[number, number, number], [number, number, number], [number, number, number]];
export type Matrix4 = [
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number],
];

export type RotationState = {
  matrix: Matrix3;
  quaternionWxyz: QuaternionWxyz;
  axis: Vec3;
  angleRad: number;
  rotvec: Vec3;
  eulerZyxRad: Vec3;
  diagnostics: string[];
};

export type TransformState = {
  rotation: RotationState;
  translation: Vec3;
  matrix: Matrix4;
};
