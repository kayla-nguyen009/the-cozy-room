import { seats } from './public/seats.js';

// LiveKit stores seat numbers as strings (1-6). Keep existing assignments
// first, then fill gaps in connection order, including simultaneous joins.
export function assignSeats(participants) {
  const ordered = [...participants].sort((a, b) => {
    const time = p => Number(p.joinedAtMs) || Number(p.joinedAt) * 1000;
    return time(a) - time(b) || a.sid.localeCompare(b.sid);
  });
  const free = new Set(seats.map((_, i) => String(i + 1)));
  const assigned = new Map();
  for (const p of ordered) {
    const seat = p.attributes?.seat;
    if (free.delete(seat)) assigned.set(p.identity, seat);
  }
  for (const p of ordered) {
    if (assigned.has(p.identity) || !free.size) continue;
    const seat = free.values().next().value;
    free.delete(seat);
    assigned.set(p.identity, seat);
  }
  return assigned;
}

// Serialize only joins to the same room. LiveKit keeps the seats for late
// arrivals and frees them automatically when a participant disconnects.
const pending = new Map();
export async function seatRoom(service, room, identity) {
  const previous = pending.get(room) ?? Promise.resolve();
  const job = previous.catch(() => {}).then(async () => {
    const people = await service.listParticipants(room);
    if (!people.some(p => p.identity === identity)) return null;
    const assigned = assignSeats(people);
    await Promise.all(people.map(async p => {
      const seat = assigned.get(p.identity);
      if (seat && seat !== p.attributes?.seat) {
        await service.updateParticipant(room, p.identity, { attributes: { seat } });
      }
    }));
    return assigned.get(identity);
  });
  pending.set(room, job);
  try {
    return await job;
  } finally {
    if (pending.get(room) === job) pending.delete(room);
  }
}
