import { useEffect, useId, useState, type ReactNode } from "react";
import {
  ChevronDown,
  Info,
  CheckCircle2,
  CircleHelp,
  TriangleAlert,
  CircleX,
  type LucideIcon,
} from "lucide-react";
import type { Status } from "../engineering/validation";
export const fmt = (v: number | null, n = 2) =>
  v === null
    ? "—"
    : v !== 0 && (Math.abs(v) < 10 ** -n || Math.abs(v) > 1e9)
      ? v.toExponential(2)
      : v.toLocaleString("en-US", { maximumFractionDigits: n });
export const fixed = (v: number, n = 1) =>
  v.toLocaleString("en-US", {
    minimumFractionDigits: n,
    maximumFractionDigits: n,
  });
export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Panel({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      <div className="panel-head">
        <div>
          <h2>
            {Icon && <Icon size={17} />} {title}
          </h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Stat({
  name,
  value,
  unit,
  detail,
  icon: Icon,
  tone = "amber",
}: {
  name: string;
  value: string;
  unit?: string;
  detail: string;
  icon: LucideIcon;
  tone?: string;
}) {
  return (
    <div className={"stat " + tone}>
      <div className="stat-label">
        <span className="stat-icon">
          <Icon size={17} />
        </span>
        {name}
      </div>
      <div className="stat-number">
        {value}
        <small>{unit}</small>
      </div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}
export function Badge({ status }: { status: Status }) {
  const Icon = {
    PASS: CheckCircle2,
    FAIL: CircleX,
    WARNING: TriangleAlert,
    UNVERIFIED: CircleHelp,
  }[status];
  return (
    <span className={"badge " + status.toLowerCase()}>
      <Icon size={13} />
      {status}
    </span>
  );
}
export function DataList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="data-list">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Calculation({ children }: { children: ReactNode }) {
  return (
    <details className="calculation">
      <summary>
        Show calculation <ChevronDown size={16} />
      </summary>
      <div>{children}</div>
    </details>
  );
}
type FieldProps = {
  label: string;
  value: number | null;
  change: (v: number | null) => boolean | void;
  unit?: string;
  min?: number;
  max?: number;
  integer?: boolean;
  optional?: boolean;
  tip?: string;
};
export function Field({
  label,
  value,
  change,
  unit,
  min = 0,
  max = 1e8,
  integer,
  optional,
  tip,
}: FieldProps) {
  const id = useId(),
    [draft, setDraft] = useState(value?.toString() ?? ""),
    [error, setError] = useState("");
  useEffect(() => {
    setDraft(value?.toString() ?? "");
    setError("");
  }, [value]);
  function edit(raw: string) {
    setDraft(raw);
    const num = Number(raw);
    if (raw === "" && optional) {
      setError(change(null) === false ? "Check related limits." : "");
      return;
    }
    if (
      !raw.trim() ||
      !Number.isFinite(num) ||
      num < min ||
      num > max ||
      (integer && !Number.isInteger(num))
    ) {
      setError(
        integer
          ? "Enter a valid whole number."
          : "Enter a value from " + fmt(min, 6) + " to " + fmt(max) + ".",
      );
      return;
    }
    setError(change(num) === false ? "Check related input limits." : "");
  }
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {tip && (
          <span title={tip} tabIndex={0} aria-label={tip}>
            <Info size={13} />
          </span>
        )}
      </label>
      <div className={"input-wrap " + (error ? "invalid" : "")}>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={draft}
          min={min}
          max={max}
          step={integer ? 1 : "any"}
          placeholder={optional ? "Unknown" : ""}
          aria-invalid={Boolean(error)}
          onChange={(e) => edit(e.target.value)}
          onBlur={() => {
            if (error) {
              setDraft(value?.toString() ?? "");
              setError("");
            }
          }}
        />
        {unit && <span>{unit}</span>}
      </div>
      {error && <small role="alert">{error} Last valid value is in use.</small>}
    </div>
  );
}
export function TextField({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <label className="field">
      {label}
      <input
        value={draft}
        maxLength={96}
        onChange={(e) => {
          setDraft(e.target.value);
          if (e.target.value.trim() && e.target.value === e.target.value.trim())
            change(e.target.value);
        }}
        onBlur={() => {
          const clean = draft.trim();
          if (clean) change(clean);
          setDraft(clean || value);
        }}
      />
    </label>
  );
}
export function Select({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: string[];
  change: (v: string) => void;
}) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
