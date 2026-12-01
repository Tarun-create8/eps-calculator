import { useRef, useState } from "react";
import {
  Download,
  Printer,
  Upload,
  FileJson,
  FileSpreadsheet,
  Save,
  FolderOpen,
  RotateCcw,
} from "lucide-react";
import { useMission, readMission } from "../state";
import { defaults } from "../model/defaults";
import { PageTitle, Panel, DataList, fmt, Badge } from "../components/UI";
import { reportCsv, reportRows } from "../engineering/report";
import { overall, validateDesign } from "../engineering/validation";
export function ExportPage() {
  const { c, importConfig, save, load, list, setNotice } = useMission(),
    files = useRef<HTMLInputElement>(null),
    names = list(),
    [choice, setChoice] = useState(""),
    selected = names.includes(choice) ? choice : (names[0] ?? "");
  function download(data: string, type: string, ext: string) {
    const url = URL.createObjectURL(new Blob([data], { type })),
      a = document.createElement("a");
    a.href = url;
    a.download =
      (c.mission.name.replace(/[^\w-]/g, "-") || "mission") + "-eps." + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return (
    <>
      <PageTitle
        title="Export results"
        description="Save this mission on your device or share its calculations and configuration."
      />
      <div className="export-grid">
        <Panel
          title="Calculation results"
          icon={FileSpreadsheet}
          subtitle="Full-precision inputs, outputs, candidate results, and validation checks."
        >
          <button
            className="btn"
            onClick={() =>
              download(reportCsv(c), "text/csv;charset=utf-8", "csv")
            }
          >
            <Download />
            Export CSV
          </button>
        </Panel>
        <Panel
          title="Mission configuration"
          icon={FileJson}
          subtitle="Portable JSON containing the complete editable design."
        >
          <div className="actions">
            <button
              className="btn"
              onClick={() =>
                download(JSON.stringify(c, null, 2), "application/json", "json")
              }
            >
              <Download />
              Export JSON
            </button>
            <button className="btn" onClick={() => files.current?.click()}>
              <Upload />
              Import
            </button>
          </div>
          <input
            hidden
            type="file"
            ref={files}
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 3_000_000) throw Error("File exceeds 3 MB.");
                const v = readMission(await file.text());
                if (importConfig(v)) setNotice("Configuration imported.");
              } catch {
                setNotice(
                  "Import rejected. Check the version 1 JSON format, field limits, and component modes.",
                );
              }
            }}
          />
        </Panel>
        <Panel
          title="Engineering summary"
          icon={Printer}
          subtitle="Print the current design assumptions, sizing results, and validation report."
        >
          <button className="btn" onClick={() => window.print()}>
            <Printer />
            Print summary
          </button>
        </Panel>
      </div>
      <Panel
        title="Local mission library"
        subtitle="Saving an existing mission name updates its local copy."
      >
        <div className="actions">
          <button className="btn primary" onClick={save}>
            <Save />
            Save mission
          </button>
          <select
            aria-label="Saved mission"
            value={selected}
            onChange={(e) => setChoice(e.target.value)}
          >
            {names.length ? (
              names.map((n) => <option key={n}>{n}</option>)
            ) : (
              <option value="">No saved missions</option>
            )}
          </select>
          <button
            className="btn"
            disabled={!selected}
            onClick={() => load(selected)}
          >
            <FolderOpen />
            Load
          </button>
          <button
            className="btn"
            onClick={() => {
              if (
                window.confirm(
                  "Replace the working configuration with the example mission? Saved missions stay in your library.",
                )
              ) {
                importConfig(structuredClone(defaults));
                setNotice("Example mission restored.");
              }
            }}
          >
            <RotateCcw />
            Reset working mission
          </button>
        </div>
      </Panel>
      <Panel
        title="Summary preview"
        action={<Badge status={overall(validateDesign(c))} />}
      >
        <DataList
          rows={reportRows(c)
            .filter(
              (r) =>
                [
                  "Name",
                  "Satellite",
                  "Sunlight design load",
                  "Eclipse design load",
                  "Required power",
                  "EOL generation",
                  "Nominal energy required",
                  "Nominal energy",
                ].includes(r[1]) && !r[0].includes("candidate"),
            )
            .map((r) => [
              r[1],
              (typeof r[2] === "number" ? fmt(r[2]) : r[2]) + " " + r[3],
            ])}
        />
      </Panel>
    </>
  );
}
export function PrintReport() {
  const { c } = useMission();
  return (
    <article className="print-report">
      <h1>{c.mission.name} · EPS engineering summary</h1>
      <p>
        {c.mission.satellite} · EPS Calculator v1.0 · Preliminary sizing only.
        Flight qualification requires independent hardware analysis and testing.
      </p>
      <table>
        <thead>
          <tr>
            <th>Section</th>
            <th>Parameter</th>
            <th>Value</th>
            <th>Unit / description</th>
          </tr>
        </thead>
        <tbody>
          {reportRows(c).map(([section, name, v, u], i) => (
            <tr key={i}>
              <td>{section}</td>
              <td>{name}</td>
              <td>{typeof v === "number" ? fmt(v, 5) : (v ?? "—")}</td>
              <td>{u}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
