import { RotationTool } from "./rotation/RotationTool";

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
    id: "rotation-transform",
    title: "旋转与齐次变换",
    category: "空间几何",
    description: "转换常见旋转表示，并比较旋转或齐次变换之间的差异。",
    keywords: ["rotation", "transform", "quaternion", "euler", "axis angle", "matrix", "SE3", "SO3"],
    component: RotationTool,
  },
];
