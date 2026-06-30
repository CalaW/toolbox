import type { Matrix3, Matrix4, Vec3 } from "./types";

export type CopyFormat = "plain" | "numpy" | "json" | "yaml" | "latex";

export type FormattedValue = {
  display: string;
  formats: Record<CopyFormat, string>;
  kind: "scalar" | "vector" | "matrix";
};

export function formatNumber(value: number, digits = 8): string {
  if (Math.abs(value) < 1e-7) return "0";
  return Number(value.toFixed(digits)).toString();
}

export function formatVec(values: number[], digits = 8): string {
  return values.map((value) => formatNumber(value, digits)).join(", ");
}

export function formatMatrix3(matrix: Matrix3, digits = 8): string {
  return matrix.map((row) => row.map((value) => formatNumber(value, digits)).join("\t")).join("\n");
}

export function formatMatrix4(matrix: Matrix4, digits = 8): string {
  return matrix.map((row) => row.map((value) => formatNumber(value, digits)).join("\t")).join("\n");
}

export function formatScalarValue(value: number, digits = 8): FormattedValue {
  const plain = formatNumber(value, digits);
  return {
    display: plain,
    kind: "scalar",
    formats: {
      plain,
      numpy: plain,
      json: plain,
      yaml: plain,
      latex: plain,
    },
  };
}

export function formatVectorValue(values: number[], digits = 8): FormattedValue {
  const formatted = values.map((value) => formatNumber(value, digits));
  const plain = formatted.join(" ");
  return {
    display: plain,
    kind: "vector",
    formats: {
      plain,
      numpy: `np.array([${formatted.join(", ")}])`,
      json: JSON.stringify(values.map((value) => Number(formatNumber(value, digits)))),
      yaml: formatted.map((value) => `- ${value}`).join("\n"),
      latex: `\\begin{bmatrix}${formatted.join(" \\\\ ")}\\end{bmatrix}`,
    },
  };
}

export function formatMatrixValue(matrix: number[][], digits = 8): FormattedValue {
  const formatted = matrix.map((row) => row.map((value) => formatNumber(value, digits)));
  const widths = formatted[0]?.map((_, column) => Math.max(...formatted.map((row) => row[column].length))) ?? [];
  const aligned = formatted.map((row) => row.map((value, column) => value.padStart(widths[column])).join("  ")).join("\n");
  const jsonValues = matrix.map((row) => row.map((value) => Number(formatNumber(value, digits))));
  return {
    display: aligned,
    kind: "matrix",
    formats: {
      plain: formatted.map((row) => row.join(" ")).join("\n"),
      numpy: `np.array([\n${formatted.map((row) => `  [${row.join(", ")}]`).join(",\n")}\n])`,
      json: JSON.stringify(jsonValues, null, 2),
      yaml: formatted.map((row) => `- [${row.join(", ")}]`).join("\n"),
      latex: `\\begin{bmatrix}\n${formatted.map((row) => row.join(" & ")).join(" \\\\\n")}\n\\end{bmatrix}`,
    },
  };
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function formatPoint(point: Vec3): string {
  return formatVec(point);
}
