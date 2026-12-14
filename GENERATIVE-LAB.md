# Mecase Generative Design Lab

Run `npm ci` and `npm run dev`, then open `http://localhost:3000/design-lab`. The existing artwork workflow and PNG export remain at `/case-simulator`. Links to the lab are available from the home page and artwork studio.

## Demonstration

| Workspace | Try it |
| --- | --- |
| Design Studio | Choose a supported phone and a pattern family. Adjust density or relief depth and orbit the solid. Toggle Wireframe or Final resolution. The latter shows the same tessellation used for STL and 3MF downloads. |
| Evolution Lab | Inspect the six starting specimens. Mark two as parents, choose a mutation strength, lock any genes to the first parent, and breed six offspring. Compare or save an offspring. Use the population selector to revisit generations and click a parent in Family tree to inspect that recipe. |
| Sound Lab | Load either original demo sample, upload a browser-supported audio file, or use Record microphone on localhost or HTTPS. Select and play a segment, choose one of the four geometry modes, and apply the sound relief. The analysis panel shows the waveform, onset markers and spectrum. |
| Connected Cases | Generate a Duo with the two default device models. Switch between assembled and individual previews. Try a landscape or puzzle composition, reorder participants, rotate one by 180°, or switch to a grid. Export an active case or the assembled multi-object 3MF. |
| Life Timeline | Add a walk, place or milestone and select which events are active. Generate a version, change the selection, and generate another. Compare, restore or export previous versions from the timeline. Restore a version before exporting its STL or 3MF. |
| Physics Lab | Select a material and scenario, turn on the estimated load heatmap, and adjust the five priorities. Optimize the case, then compare against the baseline. Run results are available after reload. |
| Saved Designs | Save the active design, export its Case DNA, or import a Case DNA JSON file. The library supports restoring, comparing, removing, and exporting recipes. |

For a cross-lab example, apply a sound layer, generate a life version from the active case, then use it as one of the two parents in Evolution Lab. Optimize a selected offspring and export the resulting case. Select parents with the same phone profile. Two distinct sound layers need to be resolved before breeding. Detach a connected case before breeding it.

## Event JSON import

Import an array of up to 32 events. Valid `kind` values are Walking, Place, Date, Milestone, Mood, Memory, Activity, and Travel. `date` takes an ISO calendar date or an empty string. Walking uses kilometers and mood uses a 0–10 scale. Use zero for categories that have no numeric input.

```json
[
  {"kind":"Walking","label":"Weekend hike","date":"2026-12-12","amount":24,"enabled":true},
  {"kind":"Milestone","label":"Finished my first design","date":"2026-12-13","amount":0}
]
```

Raw event entries live in browser storage. Case DNA stores normalized motifs and a salted seed-derived identifier. The exported recipe contains no event labels, exact locations, dates, or original audio. Delete raw event entries from Life Timeline. Clear Local Lab Data removes this browser's generative library, timeline, results and active recordings. Previously downloaded files are independent of browser storage.

## Architecture and algorithms

- Next.js and React host both workspaces. Three.js and React Three Fiber draw the solid in the lab. The generative engine reuses `PHONES`, the case profile and camera bounds, and the artwork viewer's shared control coordinates. Fabric and the existing artwork draft format retain their original entry points.
- A checksummed, versioned Case DNA recipe defines the specimen, phone model, genes, derived layers, material and ancestry. Seeded random generation drives relief fields and genetic crossover. Continuous genes blend, the pattern family follows categorical inheritance, and bounded mutations honor locks. Parent recipes stay accessible through local population history and favorites. A DNA file carries lineage IDs for ancestors whose full recipes may live in a different library.
- The solid generator discretizes the fitted shell on an XY grid. Four depth bands establish the open front, side cutouts, rail and backplate. The generator emits only exposed cell faces. Shared indices and a positive-height back relief make one solid with camera, button and port clearance. Final tessellation uses a 0.7 mm grid. The draft grid uses 1.3 mm.
- Life events become seeded paths, nodes, rings and peaks. Sound uses local mono PCM, a Hann-windowed 1024-point FFT, logarithmic spectral bands, short-window amplitude, spectral flux onset detection and median onset spacing for an approximate tempo. The source waveform and per-mode controls drive relief height. Raw audio is held in memory and is released when forgotten, reset, or when the workspace closes.
- Connected cases sample one deterministic field in master coordinates. Placement and 180° rotations are part of each recipe. Sequence and grid placement preserve the shared coordinate system. Physical camera openings and the gaps between fitted shells interrupt the visible design.
- Mesh, audio, optimization and export jobs run in workers. Draft geometry is debounced, stale jobs are cancelled, and a bounded in-memory cache avoids rebuilding common previews. Three.js geometries are disposed when specimens change.
- STL files use a millimeter convention. 3MF archives declare millimeters and contain separate mesh objects. Both formats use the validated final tessellation. Geometry checks include edge incidence and winding, degeneracy, component count, signed volume and a conservative minimum wall estimate.

## Physics model

Material volume is calculated from signed triangle volumes. Estimated mass is volume times the selected nominal density. Minimum wall is a conservative bound from shell dimensions, rail bands and the sampling allowance. It is reported alongside the mesh quality.

Each scenario has a deterministic spatial load kernel. The displayed relative load divides local demand by nominal cross-section and reinforcement. The score combines normalized protection, rigidity and grip estimates with weights of 0.67, 0.23 and 0.10. Rigidity uses cross-section depth cubed as a proxy. Coordinate search regenerates candidates at two step sizes, scores user-weighted protection, rigidity and grip against mass and material penalties, then checks the final mesh against the original objective.

## Verification and limitations

Run `npm run lint`, `npx tsc --noEmit`, `node --test tests/run-lab.mjs` and `npm run build`. The lab test on Node 22+ covers both phones and both grid resolutions, sampled functional openings, mesh topology, checksummed imports, evolution, sound modes, private motifs, group seams, physics and export contents.

The shell uses the existing illustrative device measurements and button placement. CAD calibration, measured tolerances, physical fit and usability checks, and print trials are needed before manufacturing. The solid has discretized edges and uses exterior ribs where reinforcement is needed. It has no internal lattice, independent general-purpose mesh intersection solver, validated finite element model, or certified protection rating. Tempo is approximate for noisy clips and speech. The app supports the two device profiles already in the catalog and stores projects locally in the current browser. Group rotation is limited to 180° to keep row or grid margins predictable.
