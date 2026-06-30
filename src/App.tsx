import { Calculator, Moon, Search, Sun } from "lucide-react";
import { useMemo, useState } from "react";
import { tools } from "./tools/registry";

export function App() {
  const [activeToolId, setActiveToolId] = useState(tools[0].id);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const activeTool = tools.find((tool) => tool.id === activeToolId) ?? tools[0];

  const visibleTools = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return tools;
    return tools.filter((tool) =>
      [tool.title, tool.category, tool.description, ...tool.keywords]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [query]);

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Calculator size={22} />
          </div>
          <div>
            <h1>工具箱</h1>
            <p>工程计算与格式转换</p>
          </div>
        </div>

        <button
          className="theme-toggle"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          type="button"
        >
          {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          <span>{theme === "light" ? "夜间模式" : "日间模式"}</span>
        </button>

        <label className="search-box">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索工具"
          />
        </label>

        <nav className="tool-list" aria-label="工具列表">
          {visibleTools.map((tool) => (
            <button
              key={tool.id}
              className={tool.id === activeTool.id ? "tool-link active" : "tool-link"}
              onClick={() => setActiveToolId(tool.id)}
              type="button"
            >
              <span>{tool.title}</span>
              <small>{tool.category}</small>
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-panel">
        <header className="tool-header">
          <div>
            <p className="eyebrow">{activeTool.category}</p>
            <h2>{activeTool.title}</h2>
          </div>
          <p>{activeTool.description}</p>
        </header>
        <activeTool.component />
      </main>
    </div>
  );
}
