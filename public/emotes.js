import * as THREE from 'three';

// Build once per model. Use the first seated frame as the base for every
// track, including the hips, so no joint falls back to its standing pose.
export function createEmotes(model, idleName) {
  const idle = THREE.AnimationClip.findByName(model.animations, idleName);
  const mixer = new THREE.AnimationMixer(model.scene);
  mixer.clipAction(idle).play();
  mixer.update(0);
  model.scene.updateMatrixWorld(true);
  const base = new Map();
  model.scene.traverse(bone => {
    if (!bone.isBone) return;
    base.set(bone.name, {
      rotation: bone.quaternion.clone(),
      parent: bone.parent.getWorldQuaternion(new THREE.Quaternion()),
    });
  });
  mixer.stopAllAction();
  mixer.uncacheRoot(model.scene);

  function build(name, duration, pose) {
    const frames = Math.round(duration * 30);
    const times = Array.from({ length: frames + 1 }, (_, i) => (duration * i) / frames);
    const poses = times.map(t => pose(t, duration));
    const tracks = idle.tracks.map(track => {
      const joint = track.name.split('.')[0];
      const bone = base.get(joint);
      if (!bone || !track.name.endsWith('.quaternion') || !poses[0][joint]) {
        const fixed = track.clone();
        fixed.times = new Float32Array([0]);
        fixed.values = track.values.slice(0, track.getValueSize());
        return fixed;
      }
      // Convert character-facing axes into this bone's parent space.
      const inverse = bone.parent.clone().invert();
      const values = poses.flatMap(frame => {
        const delta = new THREE.Quaternion().setFromEuler(new THREE.Euler(...frame[joint]));
        return inverse.clone().multiply(delta).multiply(bone.parent).multiply(bone.rotation).toArray();
      });
      return new THREE.QuaternionKeyframeTrack(track.name, times, values);
    });
    return new THREE.AnimationClip(name, duration, tracks);
  }

  return [
    build('Sad', 3.2, sadPose),
    build('Happy', 2.4, happyPose),
    build('Hungry', 3.6, hungryPose),
    build('Laugh', 3.2, laughPose),
  ];
}

const smooth = THREE.MathUtils.smoothstep;

function sadPose(t) {
  const slump = smooth(t, 0, 0.75) * (1 - smooth(t, 2.42, 3.2));
  const droop = smooth(t, 0.12, 0.88) * (1 - smooth(t, 2.28, 3.12));
  const pose = {
    spine001: [0.12 * slump, 0, 0],
    spine002: [0.1 * slump, 0, 0],
    Head: [droop * (0.22 + 0.035 * Math.sin(t * 5)), 0, 0.06 * droop],
  };
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    pose['upper_arm' + side] = [0, -0.26 * sign * droop, -0.7 * sign * droop];
    pose['forearm' + side] = [0.1 * droop, 0, -0.1 * sign * droop];
    pose['Ear' + side] = [0, 0, -0.22 * sign * droop];
  }
  return pose;
}

function happyPose(t) {
  const energy = smooth(t, 0, 0.24) * (1 - smooth(t, 1.91, 2.4));
  const beat = t * Math.PI * 4 + 0.24 * Math.sin(t * 5);
  const pose = {
    spine001: [energy * (0.09 * Math.sin(beat) - 0.05), 0, 0.055 * energy * Math.sin(beat / 2)],
    Head: [0.075 * energy * Math.sin(beat - 0.65), 0, 0],
  };
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const lift = energy * (0.5 + 0.5 * Math.sin(beat + sign * 0.33));
    const kick = energy * (0.5 + 0.5 * sign * Math.sin(beat - 0.45));
    // Angle the pumps slightly outward while keeping the paws below the head.
    pose['shoulder' + side] = [0, 0, -sign * 0.26 * energy];
    pose['upper_arm' + side] = [0.5 * energy - 0.91 * lift, -sign * 0.92 * energy, 0];
    pose['forearm' + side] = [-0.26 * energy - 0.21 * lift, 0, 0];
    pose['thigh' + side] = [-0.24 * kick, 0, 0];
    pose['shin' + side] = [-0.73 * kick, 0, 0];
  }
  return pose;
}

// Reach around the belly, rub three small circles, then relax the arm.
function hungryPose(t, duration) {
  const reach = smooth(t, 0, 0.55) * (1 - smooth(t, duration - 0.55, duration));
  const progress = THREE.MathUtils.clamp((t - 0.45) / (duration - 0.9), 0, 1);
  const angle = Math.PI * 6 * progress - Math.sin(2 * Math.PI * progress);
  const across = reach * Math.cos(angle);
  const down = reach * Math.sin(angle);
  return {
    spine001: [0, 0, 0.035 * across],
    Head: [0.14 * reach + 0.035 * down, 0.06 * reach, -0.055 * reach],
    shoulderR: [0, 0.82 * reach + 0.24 * across, 0.24 * reach],
    upper_armR: [0, 0.87 * reach, 0.04 * reach + 0.32 * down],
    forearmR: [0, 0.59 * reach, -0.44 * reach],
    upper_armL: [0, -0.27 * reach, -0.44 * reach],
  };
}

// Two bursts of laughter with a short breath between them.
export function laughBeat(t) {
  const breath = 1 - 0.82 * Math.exp(-(((t - 1.54) / 0.19) ** 2));
  return breath * (0.5 + 0.5 * Math.sin(20 * t + 0.65 * Math.sin(5 * t)));
}

function laughPose(t, duration) {
  const hold = smooth(t, 0, 0.4) * (1 - smooth(t, duration - 0.48, duration));
  const lean = smooth(t, 0.16, 0.65) * (1 - smooth(t, duration - 0.65, duration));
  const bounce = lean * laughBeat(t);
  const pose = {
    // Rotate above the hips to keep the seat anchored.
    spine001: [-0.19 * lean + 0.054 * bounce, 0, 0.04 * lean * Math.sin(6 * t)],
    spine002: [-0.1 * lean + 0.035 * bounce, 0, 0],
    Head: [-0.12 * lean + 0.095 * bounce, 0, -0.045 * lean],
  };
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    // Mirror the reach so the paws rest on either side of the tummy.
    pose['shoulder' + side] = [0, -sign * 0.69 * hold, -sign * 0.23 * hold];
    pose['upper_arm' + side] = [0, -sign * 0.86 * hold, -sign * (0.02 * hold + 0.05 * bounce)];
    pose['forearm' + side] = [0, -sign * 0.55 * hold, sign * 0.43 * hold];
    const kick = lean * (0.5 + 0.5 * sign * Math.sin(13 * t + 0.45 * Math.sin(4 * t)));
    pose['thigh' + side] = [-0.12 * lean - 0.21 * kick, 0, 0];
    pose['shin' + side] = [-0.83 * kick, 0, 0];
  }
  return pose;
}
