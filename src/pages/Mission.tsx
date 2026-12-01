import { useMission } from "../state";
import { PageTitle, Panel, TextField, Badge } from "../components/UI";
import {
  Parameters,
  missionTime,
  missionDesign,
  LoadControls,
} from "../components/Parameters";
import { validateDesign } from "../engineering/validation";
export function Mission() {
  const { c, update } = useMission();
  return (
    <>
      <PageTitle
        title="Mission configuration"
        description="Set the orbital timeline and the design assumptions shared by all sizing modules."
      />
      <div className="two-cols">
        <Panel title="Mission identity">
          <div className="fields">
            <TextField
              label="Mission name"
              value={c.mission.name}
              change={(name) => update("mission", { ...c.mission, name })}
            />
            <TextField
              label="Satellite type"
              value={c.mission.satellite}
              change={(satellite) =>
                update("mission", { ...c.mission, satellite })
              }
            />
          </div>
        </Panel>
        <Panel title="Electrical design">
          <Parameters group="mission" fields={missionDesign} />
        </Panel>
      </div>
      <Panel
        title="Orbit timeline"
        action={<Badge status={validateDesign(c)[0].status} />}
        subtitle="Sunlight and eclipse together must cover one orbital period."
      >
        <Parameters group="mission" fields={missionTime} />
      </Panel>
      <Panel
        title="Spacecraft load source"
        subtitle="Manual entries are design loads and already include any mission load reserve."
      >
        <LoadControls />
      </Panel>
    </>
  );
}
