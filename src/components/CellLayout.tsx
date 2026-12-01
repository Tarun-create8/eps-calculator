import { useState } from "react";
import type { Topology } from "../model/schema";
export function CellLayout({ layout }: { layout: Topology }) {
  const [focus, setFocus] = useState(0);
  const columns = Math.min(layout.series, 32),
    rows = Math.min(layout.parallel, 12),
    active = Math.min(focus, rows - 1);
  return (
    <div className="array-layout">
      <div className="cell-grid" aria-label="Solar array strings">
        {Array.from({ length: rows }, (_, r) => (
          <button
            key={r}
            title={"Inspect string " + (r + 1)}
            aria-pressed={r === active}
            onClick={() => setFocus(r)}
            style={{ gridTemplateColumns: "repeat(" + columns + ", 1fr)" }}
          >
            {Array.from({ length: columns }, (_, col) => (
              <i key={col} />
            ))}
          </button>
        ))}
      </div>
      <div className="footnote">
        String {active + 1} · {layout.series} cells in series ·{" "}
        {layout.parallel} parallel strings
        {columns < layout.series || rows < layout.parallel
          ? " · diagram cropped to " + columns + " × " + rows
          : ""}
      </div>
    </div>
  );
}
