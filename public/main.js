import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { seats } from './seats.js';
import { setupEnvironment } from './environment.js';
import { buildRoom } from './room.js';
import { createAvatars } from './avatars.js';
import { createEmotes } from './emotes.js';
import { names, emotes, retarget, updateAvatar } from './animations.js';
import * as mic from './microphone.js';

// Unlock playback on the Join click. Effects never enter the microphone stream.
let effectsContext;
const chimes = {};
function prepareChimes() {
  if (!window.AudioContext) return;
  effectsContext ??= new AudioContext();
  effectsContext.resume().catch(() => {});
  for (const name of ['join', 'leave']) {
    chimes[name] ??= fetch('./assets/sounds/' + name + '.wav')
      .then(response => response.arrayBuffer())
      .then(bytes => effectsContext.decodeAudioData(bytes))
      .catch(() => {
        delete chimes[name];
        console.warn('Could not load the ' + name + ' sound.');
      });
  }
}

async function playChime(name = 'join') {
  const buffer = await chimes[name];
  if (!buffer || effectsContext.state !== 'running') return;
  const source = effectsContext.createBufferSource();
  source.buffer = buffer;
  source.connect(effectsContext.destination);
  source.start();
}

// Renderer and session state
const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
$('stage').append(renderer.domElement);
const stage = $('stage');
setupEnvironment(scene, stage, buildRoom(scene, renderer));

const models = {};
let local,
  room = null,
  localSpeaking = false,
  connecting = false;
const { avatars, spawn, depart, remove, voice, play, updateEffects } = createAvatars(
  scene,
  camera,
  stage,
  models,
  (a, mode) => {
    if (a === guest) updateGuestControls();
    if (a === local) {
      $('status').textContent = mode === 'Talking' ? `${a.kind} is talking` : `${a.kind} · ${mode}`;
      document
        .querySelectorAll('[data-mode]')
        .forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    }
  },
);
// Local test guest shares the avatar lifecycle but never opens an audio input.
let guest = null;
const guestId = 'local-test-guest';

function updateGuestControls() {
  $('guestControls').hidden = !guest;
  $('guestJoin').textContent = guest ? 'Remove guest' : 'Add guest';
  if (!guest) {
    $('guestState').textContent = 'Add the other character to the next seat. No audio is sent.';
    return;
  }
  const state = guest.entrance ? 'Joining' : guest.muted ? 'Muted' : guest.mode;
  $('guestState').textContent = guest.name + ' (simulated) - ' + state;
  $('guestTalk').textContent = guest.speaking ? 'Stop talking' : 'Talk';
  $('guestMute').textContent = guest.muted ? 'Unmute' : 'Mute';
  $('guestTalk').disabled = guest.entrance || guest.muted;
  for (const button of document.querySelectorAll('[data-guest]')) button.disabled = guest.entrance;
}

$('guestJoin').onclick = () => {
  if (!local || room || connecting) return;
  if (guest) {
    playChime('leave');
    depart(guest);
    guest = null;
  } else {
    // A quick rejoin can overlap the previous guest's departure cloud.
    const previous = avatars.get(guestId);
    if (previous) remove(previous);
    const other = [...$('character').options].find(option => option.value !== local.kind);
    guest = spawn(guestId, other.textContent.trim(), 1, other.value, playChime);
    guest.muted = false;
  }
  updateGuestControls();
  renderPeople();
};

$('guestTalk').onclick = () => {
  voice(guest, !guest.speaking);
  updateGuestControls();
  renderPeople();
};
$('guestMute').onclick = () => {
  guest.muted = !guest.muted;
  voice(guest, false);
  updateGuestControls();
  renderPeople();
};
for (const button of document.querySelectorAll('[data-guest]')) {
  button.onclick = () => play(guest, button.dataset.guest, true);
}

function controls(joined) {
  $('localTest').hidden = !joined || Boolean(room);
  if (!joined) $('localTest').open = false;
  updateGuestControls();
  for (const b of document.querySelectorAll('[data-mode],#mic,#view'))
    b.disabled = !joined;
  $('join').textContent = joined ? 'Leave room' : 'Join room';
  $('name').disabled = joined;
  $('room').readOnly = joined;
  $('character').disabled = joined;
}

let copyTimer;
function resetCopy() {
  clearTimeout(copyTimer);
  $('copyRoom').querySelector('span').textContent = 'Copy';
  $('copyStatus').textContent = '';
  $('copyRoom').disabled = !$('room').value.trim();
}
$('room').addEventListener('input', resetCopy);
$('copyRoom').onclick = async () => {
  const field = $('room');
  const code = field.value.trim();
  if (!code) return;
  resetCopy();
  try {
    await navigator.clipboard.writeText(code);
    $('copyRoom').querySelector('span').textContent = 'Copied!';
    $('copyStatus').textContent = 'Room code copied.';
    copyTimer = setTimeout(resetCopy, 2000);
  } catch {
    field.focus();
    field.setSelectionRange(field.value.indexOf(code), field.value.indexOf(code) + code.length);
    $('copyStatus').textContent = 'Code selected. Use Ctrl+C or Copy on your device.';
  }
};

// Keep the same slider element while speech indicators change, even during a drag.
const participantRows = new Map();
function createPersonRow(p, isSelf) {
  const el = document.createElement('div');
  const name = document.createElement('span');
  el.append(name);
  if (!isSelf) {
    const label = document.createElement('label');
    label.className = 'voiceVolume';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = Math.round((p.getVolume() ?? 1) * 100);
    slider.setAttribute('aria-label', 'Voice volume for ' + (p.name || p.identity));
    const percent = document.createElement('span');
    function displayVolume() {
      percent.textContent = slider.value + '%';
      slider.setAttribute('aria-valuetext', percent.textContent);
    }
    displayVolume();
    slider.oninput = () => {
      // LiveKit applies this only to the microphone playback on this client.
      p.setVolume(slider.valueAsNumber / 100);
      displayVolume();
    };
    label.append('Volume', slider, percent);
    el.append(label);
  }
  return { el, name };
}

function renderPeople() {
  const panel = $('people');
  if (room) {
    const people = [room.localParticipant, ...room.remoteParticipants.values()];
    for (const [p, row] of participantRows) {
      if (!people.includes(p)) {
        row.el.remove();
        participantRows.delete(p);
      }
    }
    for (const p of people) {
      const self = p === room.localParticipant;
      if (!participantRows.has(p)) {
        const row = createPersonRow(p, self);
        participantRows.set(p, row);
        panel.append(row.el);
      }
      const { el, name } = participantRows.get(p);
      const speaking = avatars.get(p.identity)?.speaking ?? p.isSpeaking;
      el.className = 'person' + (speaking ? ' talking' : '');
      name.textContent = (p.name || p.identity) + (self ? ' (you)' : '') +
        (speaking ? ' \u00b7 speaking' : '');
    }
    return;
  }
  participantRows.clear();
  panel.replaceChildren();
  if (local) {
    const el = document.createElement('div');
    el.className = 'person' + (localSpeaking ? ' talking' : '');
    el.textContent = local.name + ' (you)' + (localSpeaking ? ' · speaking' : '');
    panel.append(el);
    if (guest) {
      const row = document.createElement('div');
      row.className = 'person' + (guest.speaking ? ' talking' : '');
      const state = guest.muted ? ' - muted' : guest.speaking ? ' - speaking' : '';
      row.textContent = guest.name + ' (simulated)' + state;
      panel.append(row);
    }
  }
}
// Existing occupants also get entrance clouds on initial sync. Only sound new arrivals.
const arrivals = new Set();
let localSeat = null;

async function requestSeat(token) {
  // The room service can briefly lag behind the browser's connected event.
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch('/api/seat', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
    });
    if (response.status === 409 && attempt < 2) {
      await new Promise(resolve => setTimeout(resolve, 250));
      continue;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Unable to join the room.');
    return data.seat;
  }
}

function syncParticipants() {
  if (!room || !models.bear) return;
  const people = [room.localParticipant, ...room.remoteParticipants.values()];
  const present = new Set(people.map(p => p.identity));
  for (const a of avatars.values()) {
    if (present.has(a.id) || a.departing) continue;
    playChime('leave');
    depart(a);
  }

  for (const p of people) {
    const seat = p.attributes.seat ?? (p === room.localParticipant ? localSeat : null);
    const i = Number(seat) - 1;
    if (!seats[i]) continue; // Wait for the server before playing the entrance.
    let a = avatars.get(p.identity);
    if (a?.departing) {
      remove(a);
      a = null;
    }
    if (!a) {
      for (const old of avatars.values()) {
        if (old.departing && old.index === i) remove(old);
      }
      const sound = arrivals.delete(p.identity) || p === room.localParticipant;
      a = spawn(
        p.identity,
        p.name || p.identity,
        i,
        p.metadata === 'capybara' ? 'capybara' : 'bear',
        sound ? playChime : null,
      );
    } else if (a.index !== i) {
      a.index = i;
      const [x, y, z, yaw] = seats[i];
      a.group.position.set(x, y, z);
      a.group.rotation.y = yaw;
    }
    if (p === room.localParticipant) local = a;
    a.muted = !p.isMicrophoneEnabled;
    if (a.muted) voice(a, false);
  }
  renderPeople();
}

// Fixed camera views
let closeView = false;
function setView() {
  if (closeView && local) {
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    const target = local.group.position.clone().add(new THREE.Vector3(0, 0.65, 0));
    const angle = seats[local.index][3];
    camera.position
      .copy(target)
      .add(new THREE.Vector3(1.1, 1.0, 3.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle));
    camera.lookAt(target);
  } else {
    camera.position.set(10.6, 6.45, 10.6);
    camera.lookAt(0.08, 1.38, -0.08);
    // Fill the width with the side corners, leaving the foreground free to crop.
    camera.zoom = Math.min(1.46, camera.aspect * 0.84);
    camera.updateProjectionMatrix();
  }
  const view = $('view');
  const action = closeView ? 'Switch to room view' : 'Switch to character view';
  view.classList.toggle('closeView', closeView);
  view.title = action;
  view.setAttribute('aria-label', action);
}
setView();
$('view').onclick = () => {
  if (!local) return;
  closeView = !closeView;
  setView();
};

// Microphone controls shared by local preview and LiveKit. Browsers may hide names until permission is granted.
const input = $('micInput');
const info = $('micInfo');
const preferenceKey = 'theCozyRoom.micInput';
let preferredInput = '';
try {
  // Preserve the microphone selection from before the project rename.
  const saved = localStorage.getItem(preferenceKey);
  preferredInput = saved ?? localStorage.getItem('fastForward.micInput') ?? '';
  if (saved === null && preferredInput) localStorage.setItem(preferenceKey, preferredInput);
} catch {
  // Storage may be disabled. The selection still works for this session.
}

let refreshId = 0;
async function refreshInputs() {
  const id = ++refreshId;
  if (!navigator.mediaDevices?.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    if (id !== refreshId) return;
    const inputs = devices.filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default');
    input.replaceChildren(new Option('Browser default', ''));
    inputs.forEach((d, i) => input.add(new Option(d.label || 'Microphone ' + (i + 1), d.deviceId)));
    if (preferredInput && !inputs.some(d => d.deviceId === preferredInput)) {
      input.add(new Option('Saved mic (unavailable or hidden)', preferredInput));
    }
    input.value = preferredInput;
  } catch {
    // Keep the current selection if enumeration is temporarily unavailable.
  }
}

navigator.mediaDevices?.addEventListener('devicechange', refreshInputs);
refreshInputs();

input.onchange = async () => {
  preferredInput = input.value;
  try {
    localStorage.setItem(preferenceKey, preferredInput);
  } catch {
    // Use the in-memory selection.
  }
  if (room) {
    await changeLiveMic(room, true);
    return;
  }
  const restart = mic.isEnabled();
  const avatar = local;
  input.disabled = true;
  $('mic').disabled = true;
  try {
    await stopLocalMic();
    if (restart && avatar && local === avatar && !room && !connecting) await startLocalMic();
  } catch (error) {
    await handleMicError(error);
  } finally {
    input.disabled = false;
    $('mic').disabled = !local;
  }
};

async function handleMicError(error) {
  await stopLocalMic();
  info.textContent = ['NotFoundError', 'OverconstrainedError'].includes(error.name)
    ? 'Mic unavailable. Choose another input and unmute.'
    : error.message;
  refreshInputs();
}

async function stopLocalMic() {
  await mic.stop();
  resetMicIndicators();
}

function setMicButton(enabled) {
  const button = $('mic');
  const action = enabled ? 'Mute microphone' : 'Unmute microphone';
  button.classList.toggle('live', enabled);
  button.setAttribute('aria-label', action);
  button.title = action;
}

function resetMicIndicators() {
  info.textContent = 'Muted. Unmute to use the selected input.';
  localSpeaking = false;
  if (local) local.muted = true;
  $('level').value = 0;
  $('speaking').textContent = 'Quiet';
  voice(local, false);
  setMicButton(false);
  renderPeople();
}
async function startLocalMic() {
  const started = await mic.start(preferredInput, async () => {
    await stopLocalMic();
    info.textContent = 'Mic disconnected. Choose an input and unmute.';
    refreshInputs();
  });
  if (!started) return;
  info.textContent = 'Active: ' + mic.activeName();
  refreshInputs();
  if (local) local.muted = false;
  setMicButton(true);
}
function liveTrack(participant) {
  return participant.getTrackPublication('microphone')?.track?.mediaStreamTrack;
}

async function changeLiveMic(current, switching) {
  const participant = current.localParticipant;
  input.disabled = $('mic').disabled = true;
  try {
    if (switching) {
      // The SDK defers device changes on muted tracks until the next unmute.
      const ok = await current.switchActiveDevice('audioinput', preferredInput || 'default', !!preferredInput);
      if (!ok && preferredInput) throw new Error('Could not select that input.');
    } else {
      const options = preferredInput ? { deviceId: { exact: preferredInput } } : {};
      await participant.setMicrophoneEnabled(!participant.isMicrophoneEnabled, options);
    }
    if (room !== current) return;
    info.textContent = participant.isMicrophoneEnabled
      ? 'Active: ' + (liveTrack(participant)?.label || 'Selected input')
      : 'Muted. Unmute to use the selected input.';
  } catch (error) {
    if (room !== current) return;
    const active = participant.isMicrophoneEnabled && liveTrack(participant);
    info.textContent = error.message + (active ? ' Active: ' + active.label : ' Choose another input.');
  } finally {
    refreshInputs();
    if (room === current) {
      setMicButton(participant.isMicrophoneEnabled);
    }
    input.disabled = false;
    $('mic').disabled = !local;
  }
}

$('mic').onclick = async () => {
  if (room) return changeLiveMic(room, false);
  input.disabled = true;
  $('mic').disabled = true;
  try {
    if (mic.isEnabled()) {
      mic.mute();
      resetMicIndicators();
    } else {
      await startLocalMic();
    }
  } catch (e) {
    await handleMicError(e);
  } finally {
    input.disabled = false;
    $('mic').disabled = !local;
  }
};
function checkMic() {
  const reading = mic.measure(Number($('threshold').value), localSpeaking);
  if (!reading) return;
  const { level, speaking } = reading;
  $('level').value = level;
  if (speaking !== localSpeaking) {
    localSpeaking = speaking;
    voice(local, speaking);
    $('speaking').textContent = speaking ? 'Speaking' : 'Quiet';
    renderPeople();
  }
}

// LiveKit is optional: local mode does not need a cloud account.
let configured = false;
fetch('/api/config')
  .then((r) => r.json())
  .then((c) => {
    configured = c.multiplayer;
    $('config').textContent = configured
      ? 'Enter a shared room code to connect.'
      : 'Join locally to test your microphone. Add LiveKit keys for multiplayer.';
    $('join').disabled = !models.bear || !models.capybara;
  })
  .catch(() => ($('config').textContent = 'Run npm start to enable the voice-room backend.'));
async function leave() {
  arrivals.clear();
  localSeat = null;
  const old = room;
  room = null;
  liveMeters?.close();
  liveMeters = null;
  if (old) await old.disconnect();
  await stopLocalMic();
  document.querySelectorAll('[data-remote-audio]').forEach((el) => el.remove());
  // Leaving clears every avatar, but represents only one departure for this listener.
  if (local && !local.departing) playChime('leave');
  for (const a of [...avatars.values()]) depart(a);
  guest = null;
  local = null;
  closeView = false;
  setView();
  controls(false);
  $('connection').textContent = 'Local preview';
  $('status').textContent = 'Ready to join';
  $('audio').hidden = true;
  renderPeople();
}
$('join').onclick = async () => {
  if (connecting) return;
  connecting = true;
  $('join').disabled = true;
  try {
    if (local || room) {
      await leave();
      return;
    }
    prepareChimes();
    if (!configured) {
      for (const a of [...avatars.values()]) if (a.departing) remove(a);
      local = spawn('local', $('name').value.trim() || 'Guest', 0, $('character').value, playChime);
      controls(true);
      $('connection').textContent = 'Local room';
      $('status').textContent = 'Joined · microphone muted';
      renderPeople();
      return;
    }
    await stopLocalMic();
    const { Room, RoomEvent, Track } = await import('/vendor/livekit/livekit-client.esm.mjs');
    $('room').value = $('room').value.trim();
    $('room').readOnly = true;
    const response = await fetch('/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: $('name').value,
        room: $('room').value,
        character: $('character').value,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    const next = new Room();
    liveMeters = new mic.LiveMeters();
    room = next;
    next
      .on(RoomEvent.ParticipantAttributesChanged, syncParticipants)
      .on(RoomEvent.Reconnected, syncParticipants)
      .on(RoomEvent.ParticipantConnected, (p) => {
        if (room !== next) return;
        arrivals.add(p.identity);
        syncParticipants();
      })
      .on(RoomEvent.ParticipantDisconnected, (p) => {
        if (room !== next) return;
        arrivals.delete(p.identity);
        syncParticipants();
      })
      .on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          el.dataset.remoteAudio = 'true';
          document.body.append(el);
        }
      })
      .on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()))
      .on(RoomEvent.AudioPlaybackStatusChanged, () => {
        $('audio').hidden = next.canPlaybackAudio;
      })
      .on(RoomEvent.Disconnected, () => {
        if (room === next) leave();
      });
    await next.connect(data.url, data.token);
    const seat = await requestSeat(data.token);
    if (room !== next) return;
    localSeat = seat;
    syncParticipants();
    controls(true);
    $('connection').textContent = 'Live · ' + $('room').value;
    $('join').textContent = 'Leave voice room';
    $('audio').hidden = next.canPlaybackAudio;
    await next.startAudio().catch(() => {});
    $('audio').hidden = next.canPlaybackAudio;
  } catch (e) {
    if (room) await leave();
    $('status').textContent = e.message;
  } finally {
    connecting = false;
    $('room').readOnly = Boolean(local || room);
    $('join').disabled = !models.bear || !models.capybara;
  }
};
$('audio').onclick = () => room?.startAudio().catch((e) => ($('status').textContent = e.message));
function reaction(mode) {
  if (!local || local.entrance) return;
  play(local, mode, true);
  if (room)
    room.localParticipant
      .publishData(new TextEncoder().encode(mode), { reliable: true, topic: 'reaction' })
      .catch(console.warn);
}
document.querySelectorAll('[data-mode]').forEach(
  (b) =>
    (b.onclick = () => {
      if (!local || local.entrance) return;
      emotes.includes(b.dataset.mode)
        ? reaction(b.dataset.mode)
        : play(local, b.dataset.mode, true);
    }),
);
// Register reaction messages for remote users when a room is connected.
let wiredRoom;
function wireReactions() {
  if (room && room !== wiredRoom) {
    wiredRoom = room;
    room.on('dataReceived', (payload, participant, kind, topic) => {
      if (topic !== 'reaction') return;
      const mode = new TextDecoder().decode(payload);
      if (emotes.includes(mode))
        play(avatars.get(participant?.identity), mode, true);
    });
  }
}

// Load both characters before enabling join.
const loader = new GLTFLoader();
Promise.all([
  loader.loadAsync('./assets/characters/bearFinal.glb'),
  loader.loadAsync('./assets/characters/capybara.glb'),
])
  .then(([bear, capy]) => {
    capy.animations = retarget(bear, capy);
    for (const model of [bear, capy]) {
      model.animations.push(...createEmotes(model, names.Idle));
    }
    Object.assign(models, { bear, capybara: capy });
    controls(false);
    $('status').textContent = 'Ready to join — choose your animal';
    $('join').disabled = false;
    renderPeople();
  })
  .catch((e) => {
    $('status').textContent = 'Character loading failed: ' + e.message;
    console.error(e);
  });

// Resize, frame updates and cleanup
new ResizeObserver(() => {
  const w = $('stage').clientWidth,
    h = $('stage').clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  setView();
}).observe($('stage'));
let liveMeters = null;

function updateLiveVoice(a, p) {
  a.muted = !p.isMicrophoneEnabled;
  if (a === local && $('mic').classList.contains('live') === a.muted) setMicButton(!a.muted);
  const threshold = a === local ? Number($('threshold').value) : 0.004;
  const reading = liveMeters.measure(a.id, a.muted ? null : liveTrack(p), threshold, a.speaking);
  const speaking = !a.muted && (reading?.speaking ?? p.isSpeaking);
  if (a === local) {
    $('level').value = a.muted ? 0 : (reading?.level ?? p.audioLevel * 0.15);
    $('speaking').textContent = speaking ? 'Speaking' : 'Quiet';
  }
  if (speaking !== a.speaking) {
    voice(a, speaking);
    renderPeople();
  }
}

let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(),
    dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!room) checkMic();
  wireReactions();
  for (const a of avatars.values()) {
    updateAvatar(a, dt);
    if (room) {
      const p = a === local ? room.localParticipant : room.remoteParticipants.get(a.id);
      if (p && !a.departing) updateLiveVoice(a, p);
      else liveMeters.release(a.id);
    }
    updateEffects(a, dt);
  }
  renderer.render(scene, camera);
});
window.addEventListener('pagehide', () => {
  liveMeters?.close();
  void mic.stop();
  room?.disconnect();
});
