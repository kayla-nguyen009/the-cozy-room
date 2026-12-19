import 'dotenv/config';
import express from 'express';
import { AccessToken, RoomConfiguration, RoomServiceClient, TokenVerifier } from 'livekit-server-sdk';
import { seats } from './public/seats.js';
import { seatRoom } from './seating.js';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
// Render routes requests to the container. Keep local previews on loopback.
const host = process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1';
const app = express();
app.get('/healthz', (_req, res) => res.sendStatus(200));
app.use(express.json({ limit: '4kb' }));
app.use('/vendor/three', express.static(path.join(root, 'node_modules/three')));
app.use('/vendor/livekit', express.static(path.join(root, 'node_modules/livekit-client/dist')));
app.get('/api/config', (req, res) =>
  res.json({
    multiplayer: Boolean(
      process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET,
    ),
  }),
);
app.post('/api/token', async (req, res) => {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET)
    return res.status(503).json({ error: 'Add LiveKit credentials to .env first.' });
  const name =
    String(req.body.name || 'Guest')
      .trim()
      .slice(0, 32) || 'Guest';
  const room = String(req.body.room || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(room))
    return res
      .status(400)
      .json({ error: 'Room code must contain only letters, numbers, underscores or hyphens.' });
  try {
    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: randomUUID(),
      name,
      metadata: req.body.character === 'capybara' ? 'capybara' : 'bear',
      ttl: '1h',
    });
    token.roomConfig = new RoomConfiguration({ maxParticipants: seats.length });
    token.addGrant({
      room,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });
    res.set('Cache-Control', 'no-store').json({ url: LIVEKIT_URL, token: await token.toJwt() });
  } catch {
    res.status(500).json({ error: 'Token creation failed.' });
  }
});
// Only allocate after connection: abandoned token requests never reserve a seat.
app.post('/api/seat', async (req, res) => {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return res.sendStatus(503);
  const verifier = new TokenVerifier(LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
  const token = req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  const claims = token && await verifier.verify(token).catch(() => null);
  if (!claims?.video?.roomJoin || !claims.video.room || !claims.sub) return res.sendStatus(401);
  try {
    const service = new RoomServiceClient(LIVEKIT_URL.replace(/^wss:/, 'https:'), LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
    const seat = await seatRoom(service, claims.video.room, claims.sub);
    if (seat === null) return res.status(409).json({ error: 'Still connecting to the room.' });
    if (!seat) return res.status(403).json({ error: 'All seats are taken.' });
    res.json({ seat });
  } catch {
    res.status(503).json({ error: 'Could not assign a seat. Please rejoin.' });
  }
});

app.use(express.static(path.join(root, 'public')));
app.listen(port, host, () =>
  console.log('The Cozy Room listening on ' + host + ':' + port),
);
