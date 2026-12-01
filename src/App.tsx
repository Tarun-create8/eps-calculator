import { useEffect, useState } from "react";
import {
  Activity,
  BatteryCharging,
  BookOpen,
  Check,
  ChevronRight,
  Columns3,
  Download,
  FileChartColumn,
  GitCompareArrows,
  Grid2X2,
  LayoutDashboard,
  Menu,
  Moon,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { useMission } from "./state";
import { Dashboard } from "./pages/Dashboard";
import { Mission } from "./pages/Mission";
import { Budget } from "./pages/Budget";
import { Solar, Battery } from "./pages/Sizing";
import { Compare } from "./pages/Compare";
import { Balance } from "./pages/Balance";
import { Validation } from "./pages/Validation";
import { ExportPage, PrintReport } from "./pages/Export";
import { About } from "./pages/About";
const routes = [
  {
    group: "Workspace",
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    page: Dashboard,
  },
  {
    group: "Workspace",
    id: "mission",
    label: "Mission configuration",
    icon: SlidersHorizontal,
    page: Mission,
  },
  {
    group: "Engineering",
    id: "budget",
    label: "Power budget",
    icon: Zap,
    page: Budget,
  },
  {
    group: "Engineering",
    id: "solar",
    label: "Solar array sizing",
    icon: Grid2X2,
    page: Solar,
  },
  {
    group: "Engineering",
    id: "battery",
    label: "Battery sizing",
    icon: BatteryCharging,
    page: Battery,
  },
  {
    group: "Engineering",
    id: "compare",
    label: "Configuration comparison",
    icon: GitCompareArrows,
    page: Compare,
  },
  {
    group: "Engineering",
    id: "balance",
    label: "EPS energy balance",
    icon: Activity,
    page: Balance,
  },
  {
    group: "Engineering",
    id: "validation",
    label: "Design validation",
    icon: ShieldCheck,
    page: Validation,
  },
  {
    group: "Reporting",
    id: "export",
    label: "Export results",
    icon: Download,
    page: ExportPage,
  },
  {
    group: "Reporting",
    id: "about",
    label: "Methodology",
    icon: BookOpen,
    page: About,
  },
];
function readPref(key: string) {
  try {
    return localStorage.getItem("eps.ui." + key);
  } catch {
    return null;
  }
}
function pref(key: string, value: string) {
  try {
    localStorage.setItem("eps.ui." + key, value);
  } catch {
    /* Preferences are optional in private browsing. */
  }
}
export default function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || "dashboard"),
    [collapsed, setCollapsed] = useState(
      () => readPref("collapsed") === "true",
    ),
    [mobile, setMobile] = useState(false),
    [light, setLight] = useState(() => readPref("theme") === "light");
  const { c, save, notice, setNotice, saved, loadVersion } = useMission(),
    r = routes.find((x) => x.id === route) ?? routes[0],
    Page = r.page;
  useEffect(() => {
    const change = () => {
      setRoute(location.hash.slice(1));
      setMobile(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = light ? "light" : "dark";
    pref("theme", light ? "light" : "dark");
  }, [light]);
  useEffect(() => {
    document.title = r.label + " · EPS Calculator";
  }, [r.label]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5500);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") setMobile(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      <div
        className={
          "app-shell " +
          (collapsed ? "collapsed " : "") +
          (mobile ? "nav-open" : "")
        }
      >
        <a
          className="skip"
          href="#main"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("main")?.focus();
          }}
        >
          Skip to content
        </a>
        {mobile && (
          <button
            className="scrim"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
        )}
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-symbol">
              <Orbit size={30} />
            </span>
            <div>
              <strong>EPS Calculator</strong>
              <small>Engineering Workbench</small>
            </div>
            <button
              className="mobile-close icon-btn"
              aria-label="Close menu"
              onClick={() => setMobile(false)}
            >
              <X />
            </button>
          </div>
          <nav aria-label="Main navigation">
            {["Workspace", "Engineering", "Reporting"].map((group) => (
              <div className="nav-group" key={group}>
                <div className="nav-caption">{group}</div>
                {routes
                  .filter((x) => x.group === group)
                  .map((x) => (
                    <a
                      href={"#" + x.id}
                      key={x.id}
                      onClick={() => setMobile(false)}
                      aria-current={x.id === r.id ? "page" : undefined}
                      title={x.label}
                    >
                      <x.icon size={18} />
                      <span>{x.label}</span>
                    </a>
                  ))}
              </div>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="release">
              <span className="release-icon">
                <FileChartColumn size={17} />
              </span>
              <div>
                EPS Calculator<small>Version 1.0.0</small>
              </div>
            </div>
            <button
              className="collapse-btn"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => {
                setCollapsed(!collapsed);
                pref("collapsed", String(!collapsed));
              }}
            >
              {collapsed ? (
                <PanelLeftOpen size={17} />
              ) : (
                <PanelLeftClose size={17} />
              )}
              <span>Collapse sidebar</span>
            </button>
          </div>
        </aside>
        <div className="content-shell">
          <header className="topbar">
            <button
              className="mobile-toggle icon-btn"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu />
            </button>
            <div className="crumb">
              <Columns3 size={15} />
              <span>Workbench</span>
              <ChevronRight size={13} />
              <b>{r.label}</b>
            </div>
            <div className="top-actions">
              <button
                className="icon-btn"
                title={light ? "Switch to dark mode" : "Switch to light mode"}
                aria-label={
                  light ? "Switch to dark mode" : "Switch to light mode"
                }
                onClick={() => setLight(!light)}
              >
                {light ? <Moon size={18} /> : <Sun size={18} />}
              </button>
              <i />
              <button className="btn primary" onClick={save}>
                {saved ? <Check /> : <Save />}
                {saved ? "Saved locally" : "Save mission"}
              </button>
            </div>
          </header>
          <main id="main" tabIndex={-1} key={loadVersion}>
            <Page />
          </main>
          <footer>
            <span>
              <Orbit size={13} />
              EPS Calculator
            </span>
            <span>Preliminary engineering analysis</span>
          </footer>
        </div>
        {notice && (
          <div className="toast" role="status">
            {notice}
            <button
              className="icon-btn"
              aria-label="Dismiss notification"
              onClick={() => setNotice("")}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
      <PrintReport key={c.version} />
    </>
  );
}
