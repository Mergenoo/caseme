import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "three/examples/jsm/libs/fflate.module.js";

const build = mkdtempSync(join(tmpdir(), "mecase-lab-test-"));
process.once("exit", () => rmSync(build, { recursive: true, force: true }));
symlinkSync(resolve("node_modules"), join(build, "node_modules"), "junction");
const compile = spawnSync(process.execPath, [
  "node_modules/typescript/bin/tsc", "--target", "es2020", "--module", "commonjs",
  "--moduleResolution", "node", "--strict", "--skipLibCheck", "--outDir", build,
  "lib/lab/audio.ts", "lib/lab/export.ts", "lib/lab/physics.ts", "lib/lab/storage.ts",
], { stdio: "inherit" });
if (compile.status !== 0) process.exit(compile.status ?? 1);
const require = createRequire(import.meta.url);
const { createDNA, readDNA, revise, population, breed } = require(join(build, "lab/dna.js"));
const { dimensions, makeMesh, validateTriangles } = require(join(build, "lab/mesh.js"));
const { analyzeAudio, audioDefaults, demoAudio } = require(join(build, "lab/audio.js"));
const { connected, lifeLayer, reliefField } = require(join(build, "lab/layers.js"));
const { balanced, optimize, stressAt } = require(join(build, "lab/physics.js"));
const { stl, threeMF } = require(join(build, "lab/export.js"));
const { readLab, emptyLab } = require(join(build, "lab/storage.js"));

const first = createDNA();
const quantized = (v) => Math.round(v * 1e6);
const sameVertices = (a, b) => Buffer.from(a.buffer).equals(Buffer.from(b.buffer));

test("versioned DNA round trips, is deterministic, and rejects unsupported, malformed or edited recipes", () => {
  const decoded = readDNA(JSON.parse(JSON.stringify(first)));
  assert.deepEqual(decoded, first);
  assert.ok(sameVertices(makeMesh(decoded).vertices, makeMesh(first).vertices));
  assert.throws(() => readDNA({ ...first, generatorVersion: "future" }), /version/);
  assert.throws(() => readDNA({ ...first, genes: { ...first.genes, depth: 3 } }), /out-of-range/);
  assert.throws(() => readDNA({ ...first, seed: 5176 }), /checksum/);
  assert.throws(() => readDNA({ ...first, audio: null }), /sound layer/);
});

test("both models retain connected, oriented solids at both mesh resolutions across safe extremes", () => {
  for (const phoneModel of ["iphone16pro", "iphone15"]) {
    for (const thickness of [0, 0.44, 1]) {
      for (const quality of ["draft", "final"]) {
        const dna = revise(first, { phoneModel, structure: { ...first.structure, wall: thickness, back: thickness,
          edge: thickness, corner: 1 - thickness, ribs: thickness, camera: 1, grip: 1 } });
        const mesh = makeMesh(dna, quality);
        assert.deepEqual(mesh.issues, [], `${phoneModel} ${thickness} ${quality}`);
        assert.equal(mesh.components, 1); assert.equal(mesh.edgeErrors, 0);
        assert.ok(mesh.minWall >= 0.7 && mesh.volume > 0);
        const { profile, phone } = dimensions(dna);
        const solid = (x, y, z) => {
          // Ray cast along +Z through triangle interiors at a slightly offset sample point.
          let intersections = 0;
          const { vertices, triangles } = mesh;
          for (let i = 0; i < triangles.length; i += 3) {
            const offset = [triangles[i]*3, triangles[i+1]*3, triangles[i+2]*3];
            const [a,b,c] = offset;
            const ux = vertices[b]-vertices[a], uy = vertices[b+1]-vertices[a+1];
            const vx = vertices[c]-vertices[a], vy = vertices[c+1]-vertices[a+1];
            const determinant = ux*vy - uy*vx;
            if (!determinant) continue;
            const qx = x-vertices[a], qy = y-vertices[a+1];
            const u = (qx*vy-qy*vx)/determinant, v = (ux*qy-uy*qx)/determinant;
            if (u > 0 && v > 0 && u+v < 1 && vertices[a+2] + u*(vertices[b+2]-vertices[a+2]) + v*(vertices[c+2]-vertices[a+2]) > z) intersections++;
          }
          return !!(intersections % 2);
        };
        assert.equal(solid(profile.cameraX + 0.001, profile.cameraY + 0.0015, 0.01), false, "camera bore");
        assert.equal(solid(0.0013, 0.0027, 0.055), false, "phone cavity");
        assert.equal(solid(0.0013, 0.0027, profile.phoneBack + 0.010), true, "backplate");
        const railX = phone.width / 2 + 0.0135, portY = -phone.height / 2 - 0.0143;
        assert.equal(solid(railX, 0.3174, 0.041), false, "side control opening");
        assert.equal(solid(0.0022, portY, 0.041), false, "charging opening");
      }
    }
  }
  assert.ok(validateTriangles(Float32Array.of(0,0,0,1,0,0,0,1,0), Uint32Array.of(0,1,2)).edgeErrors);
});

test("evolution produces six distinct solids, preserves locks and lineage, and keeps existing layers", () => {
  const parents = population(first, 9);
  assert.equal(new Set(parents.map((p) => p.genes.family)).size, 6);
  const a = revise(parents[0], { life: [{ id: "ab", kind: "ridge", x: 0.4, y: 0.4, weight: 0.8 }] });
  const children = breed(a, parents[1], 881, 0.9, ["family", "rotation"]);
  assert.equal(children.length, 6);
  assert.equal(new Set(children.map((c) => c.id)).size, 6);
  for (const child of children) {
    assert.equal(child.genes.family, a.genes.family);
    assert.equal(child.genes.rotation, a.genes.rotation);
    assert.deepEqual(child.parents, [a.id, parents[1].id]);
    assert.deepEqual(child.life, a.life);
    assert.equal(child.generation, 2);
    assert.deepEqual(makeMesh(readDNA(JSON.parse(JSON.stringify(child))), "draft").issues, []);
  }
  assert.throws(() => breed(a, a, 1, 0.2, []), /different parents/);
  assert.throws(() => breed(a, createDNA("iphone15"), 1, 0.2, []), /same phone/);
});

test("audio FFT and segments are reproducible, modes alter mesh, silence is rejected", () => {
  const alpha = demoAudio("Soft pulse"), beta = demoAudio("Glass percussion");
  const sound = analyzeAudio(alpha.pcm, alpha.rate, 0, 8);
  assert.deepEqual(analyzeAudio(alpha.pcm, alpha.rate, 0, 8), sound);
  const different = analyzeAudio(beta.pcm, beta.rate, 0, 8);
  assert.notEqual(sound.dominant, different.dominant);
  assert.notDeepEqual(sound, analyzeAudio(alpha.pcm, alpha.rate, 0.3, 5));
  const signatures = ["Waveform", "Frequency", "Rhythm", "Organic"].map((mode) =>
    quantized(makeMesh(revise(first, { audio: { ...sound, ...audioDefaults, mode } }), "draft").volume));
  assert.equal(new Set(signatures).size, 4);
  assert.throws(() => analyzeAudio(new Float32Array(8000), 8000, 0, 1), /silent/);
});

test("personal events contribute only seeded motifs and layer with sound through evolution", () => {
  const entry = { key: "test", kind: "Walking", label: "Private location", date: "2026-12-12", amount: 45, enabled: true };
  const lit = lifeLayer([entry], 0.8, "salt");
  const dna = revise(first, { life: lit });
  assert.deepEqual(lifeLayer([entry], 0.8, "salt"), lit);
  assert.deepEqual(lifeLayer([{ ...entry, enabled: false }], 1, "salt"), []);
  assert.ok(!JSON.stringify(dna).includes(entry.label));
  assert.ok(!JSON.stringify(dna).includes(entry.date));
  assert.notEqual(makeMesh(dna, "draft").volume, makeMesh(first, "draft").volume);
});

test("a rotated mixed-device group samples one master field across the seam", () => {
  const participants = [{ phone: "iphone16pro", rotation: 0 }, { phone: "iphone15", rotation: 180 }];
  const group = connected(first, "Landscape", participants, "row", 331);
  const a = reliefField(group[0]), b = reliefField(group[1]);
  assert.equal(group[1].phoneModel, "iphone15");
  // At x = 0.5 both local points meet because the second specimen is rotated 180°.
  assert.ok(Math.abs(a(0.5, 0, 0, 0) - b(0.5, 0, 0, 0)) < 1e-12);
  group.forEach((dna) => assert.deepEqual(makeMesh(readDNA(JSON.parse(JSON.stringify(dna))), "draft").issues, []));
});

test("optimization searches full geometry and produces calculated, scenario-dependent metrics", () => {
  const result = optimize(first, "Corner impact", { ...balanced, Weight: 1, Material: 1 });
  assert.ok(result.iterations > 10);
  assert.notEqual(result.before.id, result.after.id);
  assert.notEqual(result.initial.volume, result.updated.volume);
  assert.notEqual(stressAt(first, "Corner impact", 0.38, 0.75, 0.12), stressAt(first, "Compression", 0.38, 0.75, 0.12));
  assert.deepEqual(makeMesh(result.after).issues, []);
  assert.equal(readLab(JSON.stringify({ ...emptyLab, results: [result] })).results[0].after.id, result.after.id);
});

test("binary STL and multi-object 3MF contain the validated final mesh at mm scale", () => {
  const mesh = makeMesh(first), data = stl(mesh), view = new DataView(data);
  assert.equal(view.getUint32(80, true), mesh.triangles.length/3);
  assert.equal(data.byteLength, 84 + 50 * mesh.triangles.length/3);
  assert.ok(Math.abs(view.getFloat32(96, true) - mesh.vertices[mesh.triangles[0]*3]*100) < 0.0001);
  assert.throws(() => stl({ ...mesh, issues: ["validation test"] }), /validation test/);
  const archive = unzipSync(new Uint8Array(threeMF([{ mesh, x: 0, y: 0, angle: 0 }, { mesh, x: 0.9, y: 0, angle: Math.PI }])));
  assert.ok(archive["_rels/.rels"]);
  const model = strFromU8(archive["3D/3dmodel.model"]);
  assert.match(model, /unit="millimeter"/);
  assert.match(model, /objectid="2"/);
  assert.equal((model.match(/<triangle /g) ?? []).length, mesh.triangles.length/3 * 2);
});
