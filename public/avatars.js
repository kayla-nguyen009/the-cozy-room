import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { names, facial, morph, emotes } from './animations.js';

import { seats } from './seats.js';

const emotionSymbols = { Surprised: '\u2049', Waving: '\u{1F44B}', Happy: '\u2665', Sad: '\u2602', Hungry: '\u{1F35E}', Laugh: '\u{1F602}' };

export function createAvatars(scene, camera, stage, models, onModeChange) {
  const avatars = new Map();
  const overlay = document.createElement('div');
  overlay.className = 'avatar-overlay';
  stage.append(overlay);
  function labelFor(a) {
    const el = document.createElement('div');
    el.className = 'avatar-label';
    const icons = document.createElement('div');
    icons.className = 'avatar-icons';
    const bubble = document.createElement('span');
    bubble.className = 'speech';
    bubble.textContent = '•••';
    bubble.hidden = true;
    const mute = document.createElement('span');
    mute.className = 'muted-icon';
    mute.title = 'Microphone muted';
    mute.setAttribute('aria-label', 'Microphone muted');
    mute.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8M2 2l20 20"/></svg>';
    const name = document.createElement('span');
    name.className = 'avatar-name';
    name.textContent = a.name;
    const emotion = document.createElement('span');
    emotion.className = 'emotion';
    emotion.hidden = true;
    icons.append(bubble, mute, emotion);
    a.emotion = emotion;
    el.append(icons, name);
    overlay.append(el);
    a.label = el;
    a.bubble = bubble;
    a.mute = mute;
  }
  const cloudMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1,
    depthWrite: false,
  });
  function poof(a, leaving = false) {
    if (a.cloud) {
      a.group.remove(a.cloud.g);
      for (const { m } of a.cloud.particles) {
        m.geometry.dispose();
        m.material.dispose();
      }
    }
    const g = new THREE.Group();
    a.group.add(g);
    g.position.y = 0.55;
    const particles = [];
    for (let i = 0; i < 13; i++) {
      const angle = (i * Math.PI * 2) / 13;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.37, 12, 8), cloudMaterial.clone());
      g.add(m);
      particles.push({ m, angle });
    }
    a.cloud = { g, particles, t: 0, leaving };
    a.model.visible = leaving;
    a.label.hidden = true;
  }
  function updateEffects(a, dt) {
    if (a.cloud) {
      const c = a.cloud;
      c.t += dt;
      const u = Math.min(1, c.t / 0.85);
      for (const { m, angle } of c.particles) {
        m.position.set(
          Math.cos(angle) * (0.22 + u * 1.45),
          Math.sin(angle) * (0.25 + u * 0.85),
          Math.sin(angle * 2) * 0.45,
        );
        m.scale.setScalar(0.65 + u * 0.7);
        m.material.opacity = 1 - u;
      }
      if (c.leaving && u > 0.16) a.model.visible = false;
      if (!c.leaving && u > 0.2 && !a.model.visible) {
        a.model.visible = true;
        a.label.hidden = false;
        a.onAppear?.();
        a.onAppear = null;
        play(a, 'Surprised', true);
      }
      if (u === 1) {
        a.group.remove(c.g);
        for (const { m } of c.particles) {
          m.geometry.dispose();
          m.material.dispose();
        }
        a.cloud = null;
        if (c.leaving) {
          remove(a);
          return;
        }
      }
    }
    const pos = a.group.getWorldPosition(new THREE.Vector3());
    pos.y += a.labelHeight || 1.5;
    pos.project(camera);
    a.label.style.left = ((pos.x + 1) * stage.clientWidth) / 2 + 'px';
    a.label.style.top = ((1 - pos.y) * stage.clientHeight) / 2 + 'px';
    a.label.style.visibility = pos.z >= -1 && pos.z <= 1 ? 'visible' : 'hidden';
    a.bubble.hidden = !a.speaking || a.muted;
    a.mute.hidden = !a.muted;
    const reaction = a.model.visible && emotes.includes(a.mode) && !a.departing;
    a.emotion.hidden = !reaction;
    if (reaction) {
      a.emotion.textContent = emotionSymbols[a.mode];
      a.emotion.classList.toggle('happy', a.mode === 'Happy');
      a.emotion.classList.toggle('sad', a.mode === 'Sad');
      a.emotion.classList.toggle('shock', a.mode === 'Surprised');
    }
  }
  function play(a, mode, force = false) {
    if (!a || (!force && a.mode === mode)) return;
    const clip = THREE.AnimationClip.findByName(a.clips, names[mode] ?? mode);
    if (!clip) return;
    a.mixer.stopAllAction();
    for (const n of ['Mouth_Open', 'Eyebrows_Down', 'Eyebrows_Up', 'Eyes_Wide']) morph(a, n, 0);
    const once = emotes.includes(mode);
    a.action = a.mixer
      .clipAction(clip)
      .reset()
      .setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    a.action.clampWhenFinished = once;
    a.action.play();
    a.mode = mode;
    if (mode === 'Talking' && a.kind === 'bear') {
      const f = THREE.AnimationClip.findByName(a.clips, facial);
      if (f)
        a.mixer
          .clipAction(f)
          .reset()
          .setEffectiveTimeScale(f.duration / clip.duration)
          .play();
    }
    // A switch can happen after this frame's mixer tick. Apply the seated
    // pose immediately so the restored bind pose never reaches the renderer.
    a.mixer.update(0);
    onModeChange(a, mode);
  }
  function spawn(id, name, index, kind = 'bear', onAppear = null) {
    const chosen = models[kind] || models.bear;
    const group = new THREE.Group(),
      model = clone(chosen.scene);
    group.add(model);
    scene.add(group);
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const a = {
      id,
      name,
      index,
      kind,
      clips: chosen.animations,
      group,
      model,
      mixer: new THREE.AnimationMixer(model),
      speaking: false,
      muted: true,
      entrance: true,
      onAppear,
    };
    avatars.set(id, a);
    play(a, 'Idle');
    group.updateMatrixWorld(true);
    const hip = model.getObjectByName('spine');
    if (hip) {
      const p = group.worldToLocal(hip.getWorldPosition(new THREE.Vector3()));
      model.position.set(-p.x, -p.y + 0.18, -p.z);
    }
    const [x, y, z, r] = seats[index];
    group.position.set(x, y, z);
    group.rotation.y = r;
    group.scale.setScalar(0.55);
    group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model, true);
    a.labelHeight = bounds.max.y - group.position.y + 0.18;
    labelFor(a);
    poof(a);
    a.onActionFinished = () => {
      if (a.departing) return;
      if (a.entrance && a.mode === 'Surprised') {
        play(a, 'Waving', true);
      } else {
        a.entrance = false;
        play(a, a.speaking ? 'Talking' : 'Idle');
      }
    };
    return a;
  }
  function depart(a) {
    if (a.departing) return;
    a.departing = true;
    a.speaking = false;
    poof(a, true);
  }
  function remove(a) {
    a.label?.remove();
    if (a.cloud)
      for (const { m } of a.cloud.particles) {
        m.geometry.dispose();
        m.material.dispose();
      }
    a.mixer.stopAllAction();
    a.mixer.uncacheRoot(a.model);
    scene.remove(a.group);
    if (avatars.get(a.id) === a) avatars.delete(a.id);
  }
  function voice(a, speaking) {
    if (!a || a.departing) return;
    a.speaking = speaking && !a.muted;
    if (!a.entrance && !emotes.includes(a.mode))
      play(a, a.speaking ? 'Talking' : 'Idle');
  }
  return { avatars, spawn, depart, remove, voice, play, updateEffects };
}
