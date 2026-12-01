import { createContext, useContext, useState, type ReactNode } from "react";
import { defaults } from "./model/defaults";
import { configSchema, type Config } from "./model/schema";
const libraryKey = "eps-workbench.missions.v1";
export const readMission = (json: string): Config =>
  configSchema.parse(JSON.parse(json));
function library(): Record<string, Config> {
  const raw = JSON.parse(localStorage.getItem(libraryKey) ?? "{}");
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw new Error("The local mission library could not be read.");
  return Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, configSchema.parse(v)]),
  );
}
function useStore() {
  const [c, setConfig] = useState<Config>(() => structuredClone(defaults));
  const [notice, setNotice] = useState(""),
    [saved, setSaved] = useState(false);
  const [revision, setRevision] = useState(0);
  function replace(next: Config) {
    const checked = configSchema.safeParse(next);
    if (!checked.success) {
      setNotice(checked.error.issues[0].message);
      return false;
    }
    setConfig(checked.data);
    setSaved(false);
    return true;
  }
  function update<K extends keyof Config>(key: K, value: Config[K]) {
    return replace({ ...c, [key]: value });
  }
  function save() {
    try {
      const records = library();
      localStorage.setItem(
        libraryKey,
        JSON.stringify({ ...records, [c.mission.name]: c }),
      );
      setSaved(true);
      setRevision((v) => v + 1);
      setNotice("Mission saved on this device.");
    } catch {
      setNotice("Unable to save. Export a JSON copy from Export results.");
    }
  }
  const [loadVersion, bumpLoad] = useState(0);
  function importConfig(next: Config) {
    if (replace(next)) {
      bumpLoad((v) => v + 1);
      return true;
    }
    return false;
  }
  function load(name: string) {
    try {
      if (importConfig(library()[name])) {
        setSaved(true);
        setNotice("Saved mission loaded.");
      }
    } catch {
      setNotice("Unable to read the selected mission.");
    }
  }
  function list() {
    try {
      return Object.keys(library()).sort();
    } catch {
      return [];
    }
  }
  return {
    c,
    update,
    replace,
    save,
    load,
    list,
    revision,
    loadVersion,
    importConfig,
    saved,
    notice,
    setNotice,
  };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export function MissionProvider({ children }: { children: ReactNode }) {
  const state = useStore();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useMission() {
  const state = useContext(Context);
  if (!state) throw Error("Missing mission provider");
  return state;
}
export function navigate(id: string) {
  location.hash = id;
}
