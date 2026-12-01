# EPS Calculator

EPS Calculator is a client-side engineering workbench for preliminary CubeSat and small-satellite electrical power subsystem sizing. Change an operating mode, orbit duration, efficiency, or cell arrangement to see the effect on array generation, battery storage, and design margins. **This is a preliminary sizing tool. It is not a flight-qualified EPS design system.**

![Mission dashboard showing orbital power, eclipse geometry, and the selected configurations](docs/screenshots/dashboard.png)

## Engineering problem and objectives

An array must support daylight loads and recover energy spent in eclipse within a finite sunlight window. The battery must supply the eclipse load after conversion loss and end-of-life capacity fade. Independently maintained worksheets can hide duplicated reserves and make it difficult to see how an updated subsystem load changes both hardware selections.

Version 1.0 connects the component inventory to both sizing calculations, shows the equations behind the results, and compares candidate cell arrangements against explicit electrical and mechanical constraints. It keeps the assumptions, selected hardware, and verification evidence available for review.

## Run locally

Use Node.js 24 and pnpm 11.25.0. From the project directory, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. To verify and preview a production build, run the following commands.

```sh
pnpm test
pnpm build
pnpm preview
```

The production artifact is the `dist/` directory. All application data and calculations stay in the browser. The example loads automatically when a new session opens. Use **Export results → Local mission library → Load** to restore a named save. Saves are scoped to the browser and site origin. JSON files transfer designs between devices or origins.

## Workbench

| Page | Engineering task |
| --- | --- |
| Dashboard | Inspect sunlight design load, required and generated watts, battery Wh, subsystem consumption, phase durations, and validation status. Switch BOL/EOL generation or select an operating mode. |
| Mission configuration | Edit mission identity, bus voltage, available area, phase durations, lifetime, and the reserve on linked loads. |
| Power budget | Add, edit, or delete components and define custom modes. Review average bus demand, converter loss, design load, and coincident peak demand. |
| Solar array sizing | Size active cell area, evaluate selected S/P hardware, inspect individual strings in the diagram, and expand substituted equations. |
| Battery sizing | Size eclipse storage and check a selected pack's voltage window, charge demand, usable energy, and cell-only mass. |
| Configuration comparison | Add candidate topologies, compare them on the same mission, and apply a candidate to the active design. |
| EPS energy balance | Switch sunlight/eclipse or vary SOC to inspect available bus watts, charge or discharge power, unused surplus, and unserved demand. |
| Design validation | Filter checks by PASS, FAIL, WARNING, or UNVERIFIED and inspect their engineering basis. |
| Export results | Save or restore a named local mission, import/export versioned JSON, download calculated CSV, reset the working design, or print an engineering summary. |
| Methodology | Read the model assumptions and download the cell-level workbook audit. |

## Calculation methodology

Use hours for energy calculations, watts for instantaneous power, watt-hours for storage, and fractions for efficiencies inside equations. Editable percentages run from 0 to 100. Display rounding never feeds the calculation chain.

### Power budget

For each active component, per-unit nominal power is the entered wattage when supplied, otherwise voltage × current. Average bus watts equal quantity × nominal watts × duty / converter efficiency. Converter loss is bus watts minus device watts. Sum active rows, then apply the mission load margin once. Coincident peak assumes all enabled, nonzero-duty components reach peak together. Missing peak values use nominal power as a screening estimate and leave the linked hardware current check unverified unless a known violation already fails it.

Manual design loads feed both sizing modules directly. They already include any intended mission reserve. Separate array and battery margins are explicit hardware sizing choices and default to zero.

### Solar array

Let `Ps` and `Pe` be sunlight and eclipse design loads, and `ts` and `te` their durations in hours.

```text
E_sun = Ps × ts                            E_eclipse = Pe × te
P_required = (E_sun / ηdirect + E_eclipse / ηeclipsePath) / ts × (1 + array margin)
D_initial = cos(incidence) × initial derating factor
D_life = (1 − annual degradation)^years
Density_EOL = irradiance × efficiency × D_initial × D_life
Active area = P_required / Density_EOL
```

The eclipse energy path lumps the array-to-storage and storage-to-load losses. Battery efficiencies describe the separate pack and charge-interface calculations. Avoid multiplying those efficiencies into the lumped eclipse path a second time.

Selected array reference watts equal series × parallel × Vmp × Imp. Scale this reference by irradiance / 1,367 W/m², then apply the same initial and life factors as the density model. Reference currents and voltages describe the rated electrical topology. The simple irradiance scaling assumes approximately constant operating voltage. The cell count minimum rounds up the larger requirement from the optical and electrical estimates. A relative disagreement above 5% triggers a warning.

Installed panel footprint equals installed cell count × active cell area / packing factor. The physical margin reserves extra envelope area. It contributes zero watts. Solar voltage clearance requires cell Vmp at the qualified hot extreme, cell Voc at the qualified cold extreme, and the converter operating lower and safe upper input limits.

### Battery

```text
Withdrawn energy = Pe × te / ηdischarge
Required nominal Wh = withdrawn energy × (1 + battery margin) / (DoD × retention)
Bus-equivalent Ah = required nominal Wh / nominal bus voltage
Selected BOL Wh = series × nominal cell voltage × parallel × cell Ah
Usable EOL bus Wh = selected BOL Wh × retention × DoD × ηdischarge
Average recharge input W = withdrawn energy / (ηcharge × ts)
Average pack charge A = recharge input W × ηcharge / nominal pack voltage
```

The sizing estimate rounds series cells up from nominal bus voltage / cell voltage. It rounds parallel strings up to meet energy and known charge/discharge current constraints, with a minimum of one string. Compare the selected pack's full voltage range with independently entered interface ratings. Battery discharge current uses minimum pack voltage. The charge limit uses mean cell-side current at nominal voltage. The operator must enter a bounding load when using manual mode to evaluate peak current.

### Instantaneous balance and validation

Sunlight bus generation equals EOL array watts × direct-path efficiency. Eclipse generation is zero. Subtract the selected phase load to obtain signed net bus watts. Positive balance can charge the battery until the cell-current or full-SOC limit. Negative balance can be supplied down to the allowed DoD floor. Missing current limits leave deliverable power unverified. The SOC slider specifies a single instant.

FAIL takes priority over WARNING, then UNVERIFIED, then PASS. The orbit closure tolerance is 0.001 min. Input guards require finite numbers, positive efficiencies, positive integer array/pack counts, consistent hardware ranges, and valid mode references. Invalid numeric drafts retain the last valid model value. Import validates the entire design before replacing the working mission.

## Workbook audit and regression cases

The numerical basis comes from the power-budget, solar-array, and battery sheets of the user-supplied reference workbook. The public example **Asteria-1** has a synthetic subsystem inventory. The workbook's manual 37 W reference case is intentionally available separately from that linked inventory. The audit documents source cells, incorrect references, reserve conventions, missing parameters, and unit conversions. [Read the workbook audit](docs/workbook-audit.md).

To reproduce the control, restore the example, select **Manual design loads** in Mission configuration, keep both phases at 37 W, and select the **16S5P solar array** and **8S2P battery** in Configuration comparison. The orbit has 63.5 min sunlight and 35.5 min eclipse.

| Quantity | Independent reference |
| --- | ---: |
| Eclipse energy at bus | 21.89166667 Wh |
| Required array output | 80.72506562 W |
| 16S5P reference / BOL / EOL | 120.84 / 85.32950533 / 82.98294393 W |
| 16S5P footprint / reserved envelope | 0.32888889 / 0.36177778 m² |
| Required nominal battery energy | 152.02546296 Wh |
| Required capacity at 28.8 V | 5.27866191 Ah |
| Selected pack BOL / usable EOL bus energy | 201.6 / 29.0304 Wh |
| Average recharge input power | 25.53708564 W |

Vitest checks these controls plus one-time quantity and margin application, irradiance scaling, current-driven string counts, zero eclipse, zero load, zero mission life, exact power balance, SOC boundaries, unknown hardware, invalid input, and export precision. Browser verification covered page navigation, live sizing, candidate selection, component editing, JSON and CSV transfer, local save/load, printed content, and mobile layout.

## Architecture and technology

React and TypeScript own the interface and typed configuration. Vite builds the static site. Tailwind CSS and shared theme variables style the shell, Recharts plots orbital power, and Lucide provides interface icons. Zod validates configuration data at edit and import boundaries. Vitest runs the engineering regressions.

```text
src/
  model/          Versioned configuration schema and synthetic defaults
  engineering/    Power budget, solar, battery, balance, validation, report and tests
  components/     Shared controls, sizing parameters and interactive diagrams
  pages/          Mission, sizing, comparison, balance, validation and export views
  state.tsx       Working mission and browser-local library
  App.tsx         Responsive navigation, theme and print entry point
docs/
  workbook-audit.md
  screenshots/
.github/workflows/pages.yml
```

The data flow runs from a validated configuration through pure engineering functions to views and reports. The selected hardware and candidate comparisons reuse the same sizing functions. JSON stores editable inputs and selections. CSV and the print view derive their results from the current configuration. The application has no runtime service dependencies.

## Screenshots

| Solar sizing in light mode | Mobile dashboard |
| --- | --- |
| <img src="docs/screenshots/solar-sizing.png" alt="Solar sizing assumptions and calculated results in light mode" width="680"> | <img src="docs/screenshots/mobile-dashboard.png" alt="Responsive dashboard and orbital charts" width="205"> |

## Deployment

For GitHub Pages, copy the project into a repository, enable **Settings → Pages → Build and deployment → GitHub Actions**, and push the source and lockfile to `main`. The included workflow installs locked dependencies, runs tests and the production build, and deploys `dist/`. It also supports manual dispatch. Relative asset URLs and hash navigation support repository subpaths. [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

For another static host, run `pnpm build` and publish the contents of `dist/` with `index.html` at the site entry point. Use `pnpm preview` to inspect the built files locally. [Vite static deployment guide](https://vite.dev/guide/static-deploy.html).

## Known limitations

- Two constant operating phases approximate one orbit. Attitude variation, partial shading, temperature transients, MPPT dynamics, and battery voltage sag need separate models.
- Temperature-qualified PV ratings and power-interface limits require hardware evidence. The synthetic example leaves unknown hardware fields blank.
- Current checks use estimated coincident peak discharge and average recharge. Cell balancing, inrush, taper, BMS behavior, qualification, and structural mass require further engineering.
- The power-flow snapshot clips instantaneous watts at the assumed SOC. It does not integrate battery state over a time step or predict multi-orbit SOC.
- Local mission data belongs to the current browser origin. Export JSON to move or back up a design.

For background on the effects of array degradation, orbit conditions, and battery lifetime, see NASA's small-spacecraft power subsystem survey. [NASA State-of-the-Art of Small Spacecraft Technology, Power](https://www.nasa.gov/smallsat-institute/sst-soa/power-subsystems/).

## Development roadmap

Future versions can add a time-stepped orbit and attitude profile, multi-orbit SOC propagation, detailed recharge-time estimates, validated component libraries, thermal and converter models, and constrained hardware selection. Each extension can consume the versioned mission model and report engineering results independently of the interface.

