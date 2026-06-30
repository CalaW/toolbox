import { Copy } from "lucide-react";
import { useMemo, useState } from "react";
import {
  type CopyFormat,
  type FormattedValue,
  degToRad,
  formatMatrixValue,
  formatNumber,
  formatScalarValue,
  formatVectorValue,
  radToDeg,
} from "../../lib/math/format";
import { parseMatrix3, parseMatrix4, parseNumbers, parseQuaternion, parseVec3 } from "../../lib/math/parse";
import {
  applyTransform,
  relativeRotation,
  relativeTransform,
  rotationFromAxisAngle,
  rotationFromEulerZyx,
  rotationFromMatrix,
  rotationFromQuaternion,
  rotationFromRotvec,
  transformFromMatrix,
} from "../../lib/math/rotation";
import type { RotationState, TransformState, Vec3 } from "../../lib/math/types";

type RotationInputKind = "matrix3" | "quaternion" | "axisAngle" | "rotvec" | "eulerZyx" | "matrix4";
type CompareKind = "rotation" | "transform";
type ResultRow = [string, FormattedValue];
type InferredInput = {
  kind: RotationInputKind;
  candidates: RotationInputKind[];
  label: string;
  ambiguous: boolean;
  count: number;
};

const examples: Record<RotationInputKind, string> = {
  matrix3: "0 -1 0\n1 0 0\n0 0 1",
  quaternion: "0.70710678, 0, 0, 0.70710678",
  axisAngle: "0, 0, 1, 90",
  rotvec: "0, 0, 1.5707963268",
  eulerZyx: "90, 0, 0",
  matrix4: "0 -1 0 1\n1 0 0 2\n0 0 1 3\n0 0 0 1",
};

const compareExamples: Record<CompareKind, { a: string; b: string }> = {
  rotation: {
    a: "1 0 0\n0 1 0\n0 0 1",
    b: "0 -1 0\n1 0 0\n0 0 1",
  },
  transform: {
    a: "1 0 0 1\n0 1 0 2\n0 0 1 3\n0 0 0 1",
    b: "1 0 0 1.5\n0 1 0 2\n0 0 1 4\n0 0 0 1",
  },
};

export function RotationConversionTool() {
  const [inputOverride, setInputOverride] = useState<RotationInputKind | null>(null);
  const [angleUnit, setAngleUnit] = useState<"deg" | "rad">("deg");
  const [quatOrder, setQuatOrder] = useState<"wxyz" | "xyzw">("wxyz");
  const [input, setInput] = useState(examples.matrix3);
  const inferredInput = useMemo(() => inferInputKind(input, inputOverride), [input, inputOverride]);

  const conversion = useMemo(() => {
    try {
      return { value: parseRotationLike(inferredInput.kind, input, quatOrder, angleUnit), error: "" };
    } catch (error) {
      return { value: null, error: error instanceof Error ? error.message : String(error) };
    }
  }, [angleUnit, inferredInput.kind, input, quatOrder]);

  return (
    <div className="tool-stack">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>表示形式转换</h3>
            <p>默认主动旋转、右手系。欧拉角采用 ZYX，即 yaw–pitch–roll。</p>
          </div>
          <UnitControls angleUnit={angleUnit} setAngleUnit={setAngleUnit} />
        </div>

        <div className="control-row">
          <div className="detected-type">
            <span>自动识别</span>
            <strong>{inferredInput.label}</strong>
            <small>{inferredInput.count} 个数值</small>
          </div>
          {inferredInput.kind === "quaternion" && <QuatOrderControl quatOrder={quatOrder} setQuatOrder={setQuatOrder} />}
        </div>

        {inferredInput.ambiguous && (
          <div className="ambiguity-row">
            <span>存在歧义</span>
            <div className="segmented compact">
              {inferredInput.candidates.map((candidate) => (
                <button
                  className={candidate === inferredInput.kind ? "active" : ""}
                  key={candidate}
                  onClick={() => setInputOverride(candidate)}
                  type="button"
                >
                  {inputKindLabel(candidate)}
                </button>
              ))}
            </div>
          </div>
        )}

        <textarea
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setInputOverride(null);
          }}
          spellCheck={false}
        />
        {conversion.error && <p className="error">{conversion.error}</p>}
        {conversion.value && <ConversionResult state={conversion.value} angleUnit={angleUnit} quatOrder={quatOrder} />}
      </section>
    </div>
  );
}

export function RotationComparisonTool() {
  const [angleUnit, setAngleUnit] = useState<"deg" | "rad">("deg");
  const [quatOrder, setQuatOrder] = useState<"wxyz" | "xyzw">("wxyz");
  const [compareKind, setCompareKind] = useState<CompareKind>("rotation");
  const [compareA, setCompareA] = useState(compareExamples.rotation.a);
  const [compareB, setCompareB] = useState(compareExamples.rotation.b);
  const [referencePoint, setReferencePoint] = useState("0, 0, 0");

  const comparison = useMemo(() => {
    try {
      if (compareKind === "rotation") {
        const a = parseRotationLike("matrix3", compareA, quatOrder, angleUnit).rotation;
        const b = parseRotationLike("matrix3", compareB, quatOrder, angleUnit).rotation;
        return { value: { kind: "rotation" as const, delta: relativeRotation(a, b) }, error: "" };
      }
      const a = transformFromMatrix(parseMatrix4(compareA));
      const b = transformFromMatrix(parseMatrix4(compareB));
      const point = parseVec3(referencePoint);
      const pa = applyTransform(a, point);
      const pb = applyTransform(b, point);
      return {
        value: {
          kind: "transform" as const,
          delta: relativeTransform(a, b),
          pointA: pa,
          pointB: pb,
          pointDiff: [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]] as Vec3,
        },
        error: "",
      };
    } catch (error) {
      return { value: null, error: error instanceof Error ? error.message : String(error) };
    }
  }, [angleUnit, compareA, compareB, compareKind, quatOrder, referencePoint]);

  return (
    <div className="tool-stack">

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>差异对比</h3>
            <p>
              旋转差异为 <span className="math-inline">RΔ = R₁⁻¹R₂</span>；齐次变换同时计算参考点位移差。
            </p>
          </div>
          <UnitControls angleUnit={angleUnit} setAngleUnit={setAngleUnit} />
        </div>

        <div className="segmented">
          <button className={compareKind === "rotation" ? "active" : ""} onClick={() => setCompareMode("rotation", setCompareKind, setCompareA, setCompareB)} type="button">
            旋转矩阵
          </button>
          <button className={compareKind === "transform" ? "active" : ""} onClick={() => setCompareMode("transform", setCompareKind, setCompareA, setCompareB)} type="button">
            齐次变换
          </button>
        </div>

        <div className="compare-grid">
          <label>
            A
            <textarea value={compareA} onChange={(event) => setCompareA(event.target.value)} spellCheck={false} />
          </label>
          <label>
            B
            <textarea value={compareB} onChange={(event) => setCompareB(event.target.value)} spellCheck={false} />
          </label>
        </div>

        {compareKind === "transform" && (
          <label>
            参考点 p
            <input value={referencePoint} onChange={(event) => setReferencePoint(event.target.value)} />
          </label>
        )}

        {comparison.error && <p className="error">{comparison.error}</p>}
        {comparison.value?.kind === "rotation" && (
          <ResultBlock
            title="相对旋转"
            rows={rotationRows(comparison.value.delta, angleUnit, quatOrder)}
          />
        )}
        {comparison.value?.kind === "transform" && (
          <>
            <ResultBlock title="相对齐次变换" rows={transformRows(comparison.value.delta, angleUnit, quatOrder)} />
            <ResultBlock
              title="参考点差异"
              rows={[
                ["T₁ × p", formatVectorValue(comparison.value.pointA)],
                ["T₂ × p", formatVectorValue(comparison.value.pointB)],
                ["差值", formatVectorValue(comparison.value.pointDiff)],
                ["差值范数", formatScalarValue(Math.hypot(...comparison.value.pointDiff))],
              ]}
            />
          </>
        )}
      </section>
    </div>
  );
}

function setCompareMode(
  mode: CompareKind,
  setCompareKind: (mode: CompareKind) => void,
  setCompareA: (value: string) => void,
  setCompareB: (value: string) => void,
) {
  setCompareKind(mode);
  setCompareA(compareExamples[mode].a);
  setCompareB(compareExamples[mode].b);
}

function inferInputKind(input: string, override: RotationInputKind | null): InferredInput {
  const count = parseNumbers(input).length;
  const lower = input.toLowerCase();
  let candidates: RotationInputKind[] = [];

  if (count === 16) candidates = ["matrix4"];
  else if (count === 9) candidates = ["matrix3"];
  else if (count === 4) candidates = lower.includes("axis") || lower.includes("angle") ? ["axisAngle", "quaternion"] : ["quaternion", "axisAngle"];
  else if (count === 3) candidates = lower.includes("euler") || lower.includes("yaw") || lower.includes("zyx") ? ["eulerZyx", "rotvec"] : ["rotvec", "eulerZyx"];
  else candidates = ["matrix3"];

  const kind = override && candidates.includes(override) ? override : candidates[0];
  return {
    kind,
    candidates,
    label: inputKindLabel(kind),
    ambiguous: candidates.length > 1,
    count,
  };
}

function inputKindLabel(kind: RotationInputKind): string {
  const labels: Record<RotationInputKind, string> = {
    matrix3: "旋转矩阵 3x3",
    matrix4: "齐次矩阵 4x4",
    quaternion: "四元数",
    axisAngle: "轴角",
    rotvec: "旋转向量",
    eulerZyx: "欧拉角 ZYX",
  };
  return labels[kind];
}

function parseRotationLike(
  kind: RotationInputKind,
  input: string,
  quatOrder: "wxyz" | "xyzw",
  angleUnit: "deg" | "rad",
): { rotation: RotationState; transform?: TransformState } {
  const toRad = (value: number) => (angleUnit === "deg" ? degToRad(value) : value);
  if (kind === "matrix3") return { rotation: rotationFromMatrix(parseMatrix3(input)) };
  if (kind === "matrix4") {
    const transform = transformFromMatrix(parseMatrix4(input));
    return { rotation: transform.rotation, transform };
  }
  if (kind === "quaternion") return { rotation: rotationFromQuaternion(parseQuaternion(input, quatOrder)) };
  if (kind === "rotvec") return { rotation: rotationFromRotvec(parseVec3(input)) };
  const values = input.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g)?.map(Number) ?? [];
  if (kind === "axisAngle") {
    if (values.length !== 4) throw new Error(`轴角需要 4 个数值，当前解析到 ${values.length} 个。`);
    return { rotation: rotationFromAxisAngle([values[0], values[1], values[2]], toRad(values[3])) };
  }
  if (values.length !== 3) throw new Error(`欧拉角需要 3 个数值，当前解析到 ${values.length} 个。`);
  return { rotation: rotationFromEulerZyx([toRad(values[0]), toRad(values[1]), toRad(values[2])]) };
}

function ConversionResult({
  state,
  angleUnit,
  quatOrder,
}: {
  state: { rotation: RotationState; transform?: TransformState };
  angleUnit: "deg" | "rad";
  quatOrder: "wxyz" | "xyzw";
}) {
  return (
    <>
      {state.rotation.diagnostics.length > 0 && (
        <div className="warning">
          {state.rotation.diagnostics.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}
      <ResultBlock title="旋转表示" rows={rotationRows(state.rotation, angleUnit, quatOrder)} />
      {state.transform && <ResultBlock title="齐次变换" rows={transformRows(state.transform, angleUnit, quatOrder)} />}
    </>
  );
}

function rotationRows(rotation: RotationState, angleUnit: "deg" | "rad", quatOrder: "wxyz" | "xyzw"): ResultRow[] {
  const angle = angleUnit === "deg" ? radToDeg(rotation.angleRad) : rotation.angleRad;
  const euler = angleUnit === "deg" ? rotation.eulerZyxRad.map(radToDeg) : rotation.eulerZyxRad;
  const q = rotation.quaternionWxyz;
  const shownQuat = quatOrder === "wxyz" ? q : [q[1], q[2], q[3], q[0]];
  return [
    ["旋转矩阵", formatMatrixValue(rotation.matrix)],
    [`四元数 ${quatOrder}`, formatVectorValue(shownQuat)],
    ["轴角 axis", formatVectorValue(rotation.axis)],
    [`轴角 angle (${angleUnit})`, formatScalarValue(angle)],
    ["旋转向量 (rad)", formatVectorValue(rotation.rotvec)],
    [`欧拉角 ZYX (${angleUnit})`, formatVectorValue(euler)],
    [`旋转角差 (${angleUnit})`, formatScalarValue(angle)],
  ];
}

function transformRows(transform: TransformState, angleUnit: "deg" | "rad", quatOrder: "wxyz" | "xyzw"): ResultRow[] {
  return [
    ["齐次矩阵", formatMatrixValue(transform.matrix)],
    ["平移", formatVectorValue(transform.translation)],
    ...rotationRows(transform.rotation, angleUnit, quatOrder),
  ];
}

function ResultBlock({ title, rows }: { title: string; rows: ResultRow[] }) {
  const [formats, setFormats] = useState<Record<string, CopyFormat>>({});
  return (
    <div className="result-block">
      <h4>{title}</h4>
      <div className="result-table">
        {rows.map(([label, value]) => (
          <div className="result-row" key={label}>
            <dt>{label}</dt>
            <dd>
              <pre className={value.kind === "matrix" ? "matrix-output" : ""}>{value.display}</pre>
              <div className="copy-control">
                <button
                  type="button"
                  aria-label={`复制 ${label}`}
                  onClick={() => navigator.clipboard?.writeText(value.formats[formats[label] ?? "plain"])}
                >
                  <Copy size={15} />
                </button>
                <select
                  aria-label={`${label} 复制格式`}
                  value={formats[label] ?? "plain"}
                  onChange={(event) => setFormats({ ...formats, [label]: event.target.value as CopyFormat })}
                >
                  <option value="plain">plain</option>
                  <option value="numpy">numpy</option>
                  <option value="json">json</option>
                  <option value="yaml">yaml</option>
                  <option value="latex">latex</option>
                </select>
              </div>
            </dd>
          </div>
        ))}
      </div>
    </div>
  );
}

function UnitControls({
  angleUnit,
  setAngleUnit,
}: {
  angleUnit: "deg" | "rad";
  setAngleUnit: (value: "deg" | "rad") => void;
}) {
  return (
    <div className="segmented compact">
      <button className={angleUnit === "deg" ? "active" : ""} onClick={() => setAngleUnit("deg")} type="button">
        deg
      </button>
      <button className={angleUnit === "rad" ? "active" : ""} onClick={() => setAngleUnit("rad")} type="button">
        rad
      </button>
    </div>
  );
}

function QuatOrderControl({
  quatOrder,
  setQuatOrder,
}: {
  quatOrder: "wxyz" | "xyzw";
  setQuatOrder: (value: "wxyz" | "xyzw") => void;
}) {
  return (
    <label>
      四元数顺序
      <select value={quatOrder} onChange={(event) => setQuatOrder(event.target.value as "wxyz" | "xyzw")}>
        <option value="wxyz">w, x, y, z</option>
        <option value="xyzw">x, y, z, w</option>
      </select>
    </label>
  );
}
