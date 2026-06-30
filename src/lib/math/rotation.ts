import { mat3, mat4, quat, vec3 } from "gl-matrix";
import type { Matrix3, Matrix4, QuaternionWxyz, RotationState, TransformState, Vec3 } from "./types";

const EPSILON = 1e-10;

function toQuatXyzw(q: QuaternionWxyz): quat {
  return quat.fromValues(q[1], q[2], q[3], q[0]);
}

function fromQuatXyzw(q: quat): QuaternionWxyz {
  return [q[3], q[0], q[1], q[2]];
}

function normalizeQuaternion(q: QuaternionWxyz): QuaternionWxyz {
  const length = Math.hypot(...q);
  if (length < EPSILON) throw new Error("四元数长度接近 0，无法表示旋转。");
  const normalized: QuaternionWxyz = [q[0] / length, q[1] / length, q[2] / length, q[3] / length];
  return normalized[0] < 0 ? [-normalized[0], -normalized[1], -normalized[2], -normalized[3]] : normalized;
}

function mat3ToGl(matrix: Matrix3): mat3 {
  return mat3.fromValues(
    matrix[0][0],
    matrix[1][0],
    matrix[2][0],
    matrix[0][1],
    matrix[1][1],
    matrix[2][1],
    matrix[0][2],
    matrix[1][2],
    matrix[2][2],
  );
}

function glToMat3(value: mat3): Matrix3 {
  return [
    [value[0], value[3], value[6]],
    [value[1], value[4], value[7]],
    [value[2], value[5], value[8]],
  ];
}

function mat4ToGl(matrix: Matrix4): mat4 {
  return mat4.fromValues(
    matrix[0][0],
    matrix[1][0],
    matrix[2][0],
    matrix[3][0],
    matrix[0][1],
    matrix[1][1],
    matrix[2][1],
    matrix[3][1],
    matrix[0][2],
    matrix[1][2],
    matrix[2][2],
    matrix[3][2],
    matrix[0][3],
    matrix[1][3],
    matrix[2][3],
    matrix[3][3],
  );
}

function glToMat4(value: mat4): Matrix4 {
  return [
    [value[0], value[4], value[8], value[12]],
    [value[1], value[5], value[9], value[13]],
    [value[2], value[6], value[10], value[14]],
    [value[3], value[7], value[11], value[15]],
  ];
}

function matrixDiagnostics(matrix: Matrix3): string[] {
  const diagnostics: string[] = [];
  const rows = matrix;
  const rowNorms = rows.map((row) => Math.hypot(...row));
  const dot01 = rows[0][0] * rows[1][0] + rows[0][1] * rows[1][1] + rows[0][2] * rows[1][2];
  const dot02 = rows[0][0] * rows[2][0] + rows[0][1] * rows[2][1] + rows[0][2] * rows[2][2];
  const dot12 = rows[1][0] * rows[2][0] + rows[1][1] * rows[2][1] + rows[1][2] * rows[2][2];
  const determinant =
    matrix[0][0] * (matrix[1][1] * matrix[2][2] - matrix[1][2] * matrix[2][1]) -
    matrix[0][1] * (matrix[1][0] * matrix[2][2] - matrix[1][2] * matrix[2][0]) +
    matrix[0][2] * (matrix[1][0] * matrix[2][1] - matrix[1][1] * matrix[2][0]);

  if (rowNorms.some((norm) => Math.abs(norm - 1) > 1e-5)) {
    diagnostics.push("矩阵行向量长度不完全为 1。");
  }
  if ([dot01, dot02, dot12].some((dot) => Math.abs(dot) > 1e-5)) {
    diagnostics.push("矩阵行向量不完全正交。");
  }
  if (Math.abs(determinant - 1) > 1e-5) {
    diagnostics.push(`det(R) = ${determinant.toFixed(8)}，不是标准 SO(3) 旋转矩阵。`);
  }
  return diagnostics;
}

export function rotationFromQuaternion(q: QuaternionWxyz): RotationState {
  const normalized = normalizeQuaternion(q);
  const glQuat = toQuatXyzw(normalized);
  const glMatrix = mat3.create();
  mat3.fromQuat(glMatrix, glQuat);
  return rotationFromMatrix(glToMat3(glMatrix), []);
}

export function rotationFromMatrix(matrix: Matrix3, extraDiagnostics: string[] = []): RotationState {
  const diagnostics = [...matrixDiagnostics(matrix), ...extraDiagnostics];
  const glMatrix = mat3ToGl(matrix);
  const glQuat = quat.create();
  quat.fromMat3(glQuat, glMatrix);
  quat.normalize(glQuat, glQuat);
  return rotationFromUnitQuat(fromQuatXyzw(glQuat), diagnostics);
}

export function rotationFromAxisAngle(axis: Vec3, angleRad: number): RotationState {
  const length = Math.hypot(...axis);
  if (length < EPSILON) throw new Error("轴角的旋转轴长度接近 0。");
  const normalizedAxis: Vec3 = [axis[0] / length, axis[1] / length, axis[2] / length];
  const glQuat = quat.create();
  quat.setAxisAngle(glQuat, vec3.fromValues(...normalizedAxis), angleRad);
  return rotationFromQuaternion(fromQuatXyzw(glQuat));
}

export function rotationFromRotvec(rotvec: Vec3): RotationState {
  const angle = Math.hypot(...rotvec);
  if (angle < EPSILON) return rotationFromQuaternion([1, 0, 0, 0]);
  return rotationFromAxisAngle([rotvec[0] / angle, rotvec[1] / angle, rotvec[2] / angle], angle);
}

export function rotationFromEulerZyx(yawPitchRollRad: Vec3): RotationState {
  const [yaw, pitch, roll] = yawPitchRollRad;
  const cy = Math.cos(yaw / 2);
  const sy = Math.sin(yaw / 2);
  const cp = Math.cos(pitch / 2);
  const sp = Math.sin(pitch / 2);
  const cr = Math.cos(roll / 2);
  const sr = Math.sin(roll / 2);
  return rotationFromQuaternion([
    cy * cp * cr + sy * sp * sr,
    cy * cp * sr - sy * sp * cr,
    sy * cp * sr + cy * sp * cr,
    sy * cp * cr - cy * sp * sr,
  ]);
}

function rotationFromUnitQuat(q: QuaternionWxyz, diagnostics: string[]): RotationState {
  const normalized = normalizeQuaternion(q);
  const glQuat = toQuatXyzw(normalized);
  const glMatrix = mat3.create();
  mat3.fromQuat(glMatrix, glQuat);
  const angle = 2 * Math.atan2(Math.hypot(normalized[1], normalized[2], normalized[3]), normalized[0]);
  const sinHalf = Math.sin(angle / 2);
  const axis: Vec3 =
    Math.abs(sinHalf) < EPSILON
      ? [1, 0, 0]
      : [normalized[1] / sinHalf, normalized[2] / sinHalf, normalized[3] / sinHalf];
  const rotvec: Vec3 = [axis[0] * angle, axis[1] * angle, axis[2] * angle];
  return {
    matrix: glToMat3(glMatrix),
    quaternionWxyz: normalized,
    axis,
    angleRad: angle,
    rotvec,
    eulerZyxRad: eulerZyxFromMatrix(glToMat3(glMatrix)),
    diagnostics,
  };
}

export function eulerZyxFromMatrix(matrix: Matrix3): Vec3 {
  const pitch = Math.asin(Math.max(-1, Math.min(1, -matrix[2][0])));
  const cp = Math.cos(pitch);
  if (Math.abs(cp) > 1e-8) {
    return [Math.atan2(matrix[1][0], matrix[0][0]), pitch, Math.atan2(matrix[2][1], matrix[2][2])];
  }
  return [Math.atan2(-matrix[0][1], matrix[1][1]), pitch, 0];
}

export function transformFromMatrix(matrix: Matrix4): TransformState {
  const rotationMatrix: Matrix3 = [
    [matrix[0][0], matrix[0][1], matrix[0][2]],
    [matrix[1][0], matrix[1][1], matrix[1][2]],
    [matrix[2][0], matrix[2][1], matrix[2][2]],
  ];
  return {
    rotation: rotationFromMatrix(rotationMatrix),
    translation: [matrix[0][3], matrix[1][3], matrix[2][3]],
    matrix,
  };
}

export function transformFromRotationTranslation(rotation: RotationState, translation: Vec3): TransformState {
  return {
    rotation,
    translation,
    matrix: [
      [rotation.matrix[0][0], rotation.matrix[0][1], rotation.matrix[0][2], translation[0]],
      [rotation.matrix[1][0], rotation.matrix[1][1], rotation.matrix[1][2], translation[1]],
      [rotation.matrix[2][0], rotation.matrix[2][1], rotation.matrix[2][2], translation[2]],
      [0, 0, 0, 1],
    ],
  };
}

export function relativeRotation(a: RotationState, b: RotationState): RotationState {
  const qa = toQuatXyzw(a.quaternionWxyz);
  const qb = toQuatXyzw(b.quaternionWxyz);
  const qaInv = quat.create();
  quat.invert(qaInv, qa);
  const delta = quat.create();
  quat.multiply(delta, qaInv, qb);
  return rotationFromQuaternion(fromQuatXyzw(delta));
}

export function relativeTransform(a: TransformState, b: TransformState): TransformState {
  const ma = mat4ToGl(a.matrix);
  const mb = mat4ToGl(b.matrix);
  const invA = mat4.create();
  if (!mat4.invert(invA, ma)) throw new Error("第一个齐次变换不可逆。");
  const delta = mat4.create();
  mat4.multiply(delta, invA, mb);
  return transformFromMatrix(glToMat4(delta));
}

export function applyTransform(transform: TransformState, point: Vec3): Vec3 {
  const p = vec3.fromValues(...point);
  const out = vec3.create();
  vec3.transformMat4(out, p, mat4ToGl(transform.matrix));
  return [out[0], out[1], out[2]];
}
