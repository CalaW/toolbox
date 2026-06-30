import { RotationComparisonTool, RotationConversionTool } from "./rotation/RotationTool";

export type ToolDefinition = {
  id: string;
  title: string;
  category: string;
  description: string;
  keywords: string[];
  component: React.ComponentType;
};

export const tools: ToolDefinition[] = [
  {
    id: "rotation-conversion",
    title: "旋转/变换表示转换",
    category: "空间几何",
    description: "输入任意常见旋转或齐次变换格式，输出矩阵、四元数、轴角、旋转向量和欧拉角。",
    keywords: ["rotation", "transform", "quaternion", "euler", "axis angle", "matrix", "convert", "SE3", "SO3"],
    component: RotationConversionTool,
  },
  {
    id: "rotation-comparison",
    title: "旋转/变换差异对比",
    category: "空间几何",
    description: "比较两个旋转或两个齐次变换的相对差异，并支持指定参考点计算位移差。",
    keywords: ["rotation", "transform", "difference", "compare", "relative", "matrix", "SE3", "SO3"],
    component: RotationComparisonTool,
  },
];
