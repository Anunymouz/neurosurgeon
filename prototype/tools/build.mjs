// Throwaway spike: BodyParts3D OBJ parts -> one compressed GLB with named, grouped meshes.
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, simplify, quantize, meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const DL = process.argv[2];
const OUT = process.argv[3];
const OBJ = `${DL}/bp/partof_BP3D_4.0_obj_99`;

const rows = fs.readFileSync(`${DL}/partof_element_parts.txt`, 'utf8').trim().split('\n').slice(1).map(l => l.split('\t'));
const els = new Map(); const names = new Map();
for (const [c, n, f] of rows) { (els.get(c) || els.set(c, []).get(c)).push(f); names.set(c, n); }

function leafConcepts(rootIds) {
  const files = new Set(rootIds.flatMap(r => els.get(r) || []));
  const best = new Map();
  for (const [c, fs_] of els) for (const f of fs_) if (files.has(f) && (!best.has(f) || fs_.length < els.get(best.get(f)).length)) best.set(f, c);
  const byConcept = new Map();
  for (const [f, c] of best) (byConcept.get(c) || byConcept.set(c, []).get(c)).push(f);
  return byConcept;
}

const RENAME = { 'occipital part of head': 'occipital bone', 'ethmoid': 'ethmoid bone' };
function groupOf(name) {
  if (/arter/.test(name)) return 'Arteries';
  if (/bone/.test(name)) return 'Skull';
  if (/ventricle|aqueduct/.test(name)) return 'Ventricles';
  if (/midbrain|pons|medulla|colliculus/.test(name)) return 'Brainstem';
  if (/cerebellum/.test(name)) return 'Cerebellum';
  if (/gyrus|lobule|occipital lobe|insula/.test(name)) return 'Cerebral cortex';
  return 'Deep structures';
}

function readObj(file) {
  const v = [], idx = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (line.startsWith('v ')) { const [, x, y, z] = line.trim().split(/\s+/); v.push(+x, +z, -y); } // Z-up -> Y-up
    else if (line.startsWith('f ')) { const p = line.trim().split(/\s+/).slice(1).map(s => parseInt(s) - 1); for (let i = 1; i < p.length - 1; i++) idx.push(p[0], p[i], p[i + 1]); }
  }
  return { v, idx };
}

const doc = new Document();
const buf = doc.createBuffer();
const scene = doc.createScene('anatomy');
const parts = [];
const brain = leafConcepts(['FMA50801']);
const skull = leafConcepts(['FMA53672', 'FMA52736']);
const ART = process.argv[4] === 'arteries' ? leafConcepts(['FMA50454','FMA3949','FMA4062','FMA50082','FMA50029','FMA50030','FMA50542','FMA50584','FMA50585']) : new Map();
for (const [c, files] of [...brain, ...skull, ...ART]) {
  let name = names.get(c); name = RENAME[name] || name;
  const pos = [], idx = [];
  for (const f of files) { const o = readObj(`${OBJ}/${f}.obj`); const base = pos.length / 3; pos.push(...o.v); idx.push(...o.idx.map(i => i + base)); }
  const group = groupOf(name);
  const side = /^left /.test(name) ? 'left' : /^right /.test(name) ? 'right' : 'midline';
  const id = name.replace(/[^a-z0-9]+/gi, '-');
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buf));
  const mesh = doc.createMesh(id).addPrimitive(prim);
  scene.addChild(doc.createNode(id).setMesh(mesh).setExtras({ name, group, side, fma: c }));
  parts.push({ id, name, group, side, fma: c });
}

await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
doc.createExtension(KHRMeshQuantization);
await doc.transform(
  dedup(), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.5, error: 0.0008 }),
  quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }), prune(),
);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(OUT, doc);
console.log(parts.length, 'parts', (fs.statSync(OUT).size / 1024 / 1024).toFixed(2), 'MB');
console.log([...new Set(parts.map(p => p.group))].map(g => g + ': ' + parts.filter(p => p.group === g).length).join(', '));
