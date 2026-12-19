import * as THREE from 'three';
import { laughBeat } from './emotes.js';

// Animation clips verified directly against bearFinal.glb.
export const names = {
  Idle: 'Bear_Seated_Idle_V7',
  Talking: 'Bear_Seated_Talking_V7_Fast_1.2x',
  Waving: 'Bear_Seated_Wave_V11_Fast_1.2x',
  Surprised: 'Bear_Seated_Surprised_V10_Fast_1.2x',
};
export const emotes = ['Waving', 'Surprised', 'Sad', 'Happy', 'Hungry', 'Laugh'];
export const facial = 'Bear_Face_Expressive_Talking.011_Fast_1.2x';
function morph(a, name, value) {
  a.model.traverse((o) => {
    const i = o.morphTargetDictionary?.[name];
    if (i !== undefined) o.morphTargetInfluences[i] = value;
  });
}
export function updateAvatar(a, dt) {
  a.mixer.update(dt);
  if (!a.action) return;
  // LoopOnce actions clamp at the end. Switch only after the mixer has
  // finished writing its bindings, since play() samples the next pose.
  if (a.action.clampWhenFinished && a.action.time >= a.action.getClip().duration) {
    a.onActionFinished();
  }
  const u = a.action.time / a.action.getClip().duration;
  const pulse = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.65;
  if (a.mode === 'Surprised') {
    const shock = Math.min(1, u * 15) * Math.max(0, 1 - (u - 0.3) * 1.45);
    morph(a, 'Eyes_Wide', Math.max(0, Math.min(1, shock)));
    morph(a, 'Eyebrows_Up', Math.max(0, Math.min(1, shock)));
    morph(a, 'Mouth_Open', 0.85 * Math.max(0, Math.min(1, shock)));
  } else if (a.mode === 'Sad') {
    morph(a, 'Eyebrows_Up', pulse * 0.62);
  } else if (a.mode === 'Laugh') {
    morph(a, 'Mouth_Open', pulse * (0.36 + 0.64 * laughBeat(a.action.time)));
    morph(a, 'Eyebrows_Up', pulse * 0.72);
  } else if (a.mode === 'Hungry') {
    morph(a, 'Mouth_Open', pulse * 0.36);
    morph(a, 'Eyebrows_Up', pulse * 0.55);
  } else if (a.mode === 'Happy') {
    morph(a, 'Mouth_Open', pulse * 0.68);
    morph(a, 'Eyebrows_Up', pulse * 0.45);
  } else if (a.mode === 'Waving') morph(a, 'Mouth_Open', 0.35 * pulse);
}
// Retarget the bear's four seated motions at runtime. Keep the capybara's
// rest bone lengths and orientations; copy rotation and translation deltas.
export function retarget(source, target) {
  return Object.values(names).map((name) => {
    const original = THREE.AnimationClip.findByName(source.animations, name);
    if (!original) throw new Error('Missing source animation: ' + name);
    const tracks = [];
    for (const track of original.tracks) {
      const dot = track.name.lastIndexOf('.');
      const nodeName = track.name.slice(0, dot),
        property = track.name.slice(dot + 1);
      const from = source.scene.getObjectByName(nodeName),
        to = target.scene.getObjectByName(nodeName);
      if (!from?.isBone || !to?.isBone) continue;
      const copy = track.clone();
      if (property === 'quaternion') {
        const inverse = from.quaternion.clone().invert(),
          q = new THREE.Quaternion();
        for (let i = 0; i < copy.values.length; i += 4) {
          q.fromArray(copy.values, i);
          q.premultiply(inverse).premultiply(to.quaternion).normalize().toArray(copy.values, i);
        }
      } else if (property === 'position') {
        // Copy only the hip movement; preserve all other bone offsets.
        if (nodeName !== 'spine') continue;
        for (let i = 0; i < copy.values.length; i += 3) {
          copy.values[i] += to.position.x - from.position.x;
          copy.values[i + 1] += to.position.y - from.position.y;
          copy.values[i + 2] += to.position.z - from.position.z;
        }
      } else continue;
      tracks.push(copy);
    }
    if (!tracks.length) throw new Error('No matching capybara bones for ' + name);
    return new THREE.AnimationClip(name, original.duration, tracks);
  });
}
export { morph };
