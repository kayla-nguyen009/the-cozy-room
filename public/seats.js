// Join order from Room View. Fill both ends before the center seats.
// Each seat is [x, y, z, yaw], shifted forward along the sofa normal below.
export const seats = [
  [0.72, 0.76, -2.92, 0],              // 1. Right couch, left
  [-3.35, 0.76, -0.73, Math.PI / 2],   // 2. Left couch, right
  [2.58, 0.76, -2.92, 0],              // 3. Right couch, right
  [-3.35, 0.76, 1.13, Math.PI / 2],    // 4. Left couch, left
  [1.65, 0.76, -2.92, 0],              // 5. Right couch, center
  [-3.35, 0.76, 0.2, Math.PI / 2],     // 6. Left couch, center
];
for (const seat of seats) {
  seat[0] += Math.sin(seat[3]) * 0.48;
  seat[2] += Math.cos(seat[3]) * 0.48;
}

