// Local audio stays in the browser. Only leaving or stopping releases the device.
let track, context, analyser, samples;
let lastVoice = 0;
let session = 0;

export function isEnabled() {
  return track?.readyState === 'live' && track.enabled;
}

export function mute() {
  if (track) track.enabled = false;
  lastVoice = 0;
}

export async function stop() {
  // Invalidate permission requests that might resolve after the user leaves.
  session++;
  mute();
  track?.stop();
  track = analyser = samples = null;
  const previous = context;
  context = null;
  if (previous && previous.state !== 'closed') await previous.close();
}

export function activeName() {
  return track?.label || 'Selected input';
}

export async function start(deviceId, onEnded) {
  if (track?.readyState === 'live') {
    if (context.state === 'suspended') await context.resume();
    if (!track) return false;
    track.enabled = true;
    return true;
  }

  if (track) await stop();
  if (!navigator.mediaDevices?.getUserMedia)
    throw new Error('Microphone requires localhost or HTTPS.');

  const request = session;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  if (request !== session) {
    stream.getTracks().forEach((t) => t.stop());
    return false;
  }

  [track] = stream.getAudioTracks();
  track.addEventListener('ended', () => {
    if (session === request) onEnded();
  }, { once: true });
  context = new AudioContext();
  await context.resume();
  if (request !== session) return false;
  analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  samples = new Float32Array(analyser.fftSize);
  context.createMediaStreamSource(stream).connect(analyser);
  return true;
}

export function measure(threshold, localSpeaking) {
  if (!analyser || !isEnabled()) return;
  const reading = readLevel(analyser, samples, threshold, localSpeaking, lastVoice);
  lastVoice = reading.lastVoice;
  return reading;
}

function readLevel(analyser, samples, threshold, localSpeaking, lastVoice) {
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const v of samples) sum += v * v;
  const level = Math.sqrt(sum / samples.length);
  const now = performance.now();
  if (level > (localSpeaking ? threshold * 0.55 : threshold)) lastVoice = now;
  const speaking = lastVoice > 0 && now - lastVoice < 650;
  return { level, speaking, lastVoice };
}

// Observe the SDK-owned tracks without capturing again or routing audio to speakers.
export class LiveMeters {
  context = new AudioContext();
  meters = new Map();

  measure(id, track, threshold, speaking) {
    let meter = this.meters.get(id);
    if (meter && meter.track !== track) {
      this.release(id);
      meter = null;
    }
    if (!track || track.readyState !== 'live' || this.context.state !== 'running') return;
    if (!meter) {
      const source = this.context.createMediaStreamSource(new MediaStream([track]));
      const analyser = this.context.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      meter = { track, source, analyser, samples: new Float32Array(analyser.fftSize), lastVoice: 0 };
      this.meters.set(id, meter);
    }
    const reading = readLevel(meter.analyser, meter.samples, threshold, speaking, meter.lastVoice);
    meter.lastVoice = reading.lastVoice;
    return reading;
  }

  release(id) {
    this.meters.get(id)?.source.disconnect();
    this.meters.delete(id);
  }

  close() {
    for (const id of this.meters.keys()) this.release(id);
    if (this.context.state !== 'closed') void this.context.close();
  }
}
