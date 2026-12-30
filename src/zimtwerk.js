import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import zw01 from './media/zimtwerk/zw01.glb';
import zw02 from './media/zimtwerk/zw02.glb';
import zw03 from './media/zimtwerk/zw03.glb';
import zw04 from './media/zimtwerk/zw04.glb';
import zw05 from './media/zimtwerk/zw05.glb';
import zw06 from './media/zimtwerk/zw06.glb';
import zw07 from './media/zimtwerk/zw07.glb';
import zw08 from './media/zimtwerk/zw08.glb';
import zw09 from './media/zimtwerk/zw09.glb';
import zw10 from './media/zimtwerk/zw10.glb';
import zw11 from './media/zimtwerk/zw11.glb';
import zw12 from './media/zimtwerk/zw12.glb';
import zw13 from './media/zimtwerk/zw13.glb';
import zw14 from './media/zimtwerk/zw14.glb';
import zw15 from './media/zimtwerk/zw15.glb';
import zw16 from './media/zimtwerk/zw16.glb';
import zw17 from './media/zimtwerk/zw17.glb';
import zw18 from './media/zimtwerk/zw18.glb';
import zw19 from './media/zimtwerk/zw19.glb';
import zw20 from './media/zimtwerk/zw20.glb';
import zw21 from './media/zimtwerk/zw21.glb';
import zw22 from './media/zimtwerk/zw22.glb';
import zw23 from './media/zimtwerk/zw23.glb';
import zw24 from './media/zimtwerk/zw24.glb';

// Design sizes use the same local scale as the rest of the bakery.
export const zwItems = {
  zw01: ['Wirbelbonbon', .38], zw02: ['Gummidrop', .29],
  zw03: ['Zuckerperle', .135], zw04: ['Zimtstern', .47],
  zw05: ['Herzkeks', .49], zw06: ['Tannenbaum', 1.53],
  zw07: ['Schokolade', .38], zw08: ['Zuckerstange', .96],
  zw09: ['Mandel', .295], zw10: ['Lebkuchenmann', .93],
  zw11: ['Fenster', .81], zw12: ['Haustür', 1.31],
  zw13: ['Schneeflocke', .48], zw14: ['Brezel', .46],
  zw15: ['Baiser', .24], zw16: ['Geleebohne', .30],
  zw17: ['Schokolinse', .24], zw18: ['Perlentaler', .35],
  zw19: ['Karamellkeks', .46], zw20: ['Butterkeks', .46],
  zw21: ['Himbeertaler', .40], zw22: ['Weiße Brezel', .46],
  zw23: ['Gummibär', .48], zw24: ['Schokokatze', .62]
};

// These palette indices serve the save-file schema. The source GLBs carry
// their own linear vertex colors, which should be left intact.
export const zwColors = {
  zw01:0, zw02:2, zw03:3, zw04:1, zw05:0, zw06:4, zw07:6, zw08:0,
  zw09:3, zw10:6, zw11:3, zw12:6, zw13:1, zw14:6, zw15:1, zw16:4,
  zw17:5, zw18:6, zw19:6, zw20:3, zw21:2, zw22:1, zw23:3, zw24:6
};

const sources = {zw01,zw02,zw03,zw04,zw05,zw06,zw07,zw08,zw09,zw10,zw11,zw12,
                 zw13,zw14,zw15,zw16,zw17,zw18,zw19,zw20,zw21,zw22,zw23,zw24};
const prototypes = new Map();
let ready;

// esbuild embeds each GLB as a Base64 data URL. Decode in memory even on
// file:// pages. All 24 supplied models are self-contained.
function decode(source) {
  const raw = atob(source.slice(source.indexOf(',')+1));
  const bytes = new Uint8Array(raw.length);
  for (let i=0; i<raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

async function prepare(key, loader) {
  const {scene} = await loader.parseAsync(decode(sources[key]), '');
  scene.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(scene, true);
  const span = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const tree = key === 'zw06';
  if (tree) center.y = bounds.min.y;
  else center.z = bounds.min.z;
  const scale = 1 / (tree ? span.y : Math.max(span.x, span.y));

  // Bake just the immutable transforms, preserving the original materials,
  // normals, triangle indices and vertex colors. The root stays at identity
  // so mounting on an inclined wall can set its position, scale and rotation.
  const template = new T.Group();
  template.name = zwItems[key][0];
  scene.traverse(node => {
    if (!node.isMesh) return;
    const g = node.geometry;
    g.applyMatrix4(node.matrixWorld);
    g.translate(-center.x, -center.y, -center.z);
    g.scale(scale, scale, scale);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    g.userData.owned = false;
    const mesh = new T.Mesh(g, node.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    template.add(mesh);
  });
  prototypes.set(key, template);
}

export async function initZimtwerk() {
  if (!ready) {
    const loader = new GLTFLoader();
    ready = Promise.all(Object.keys(sources).map(key => prepare(key, loader)));
  }
  await ready;
}

// Cloning a Three.js Group reuses geometry and material on every instance.
export function makeZimtwerk(key, color) {
  const template = prototypes.get(key);
  if (!template) throw new Error('Zimtwerk-Modell nicht geladen: ' + key);
  return template.clone();
}
