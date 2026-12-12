// Shehar ke maap. Sim coordinates: x = east, y = south (Three.js me y -> z).
export const N = 6;          // blocks per side (NxN)
export const P = 90;         // road centre se road centre tak
export const R = 14;         // road ki chaudai
export const S = 4;          // footpath ki chaudai
export const HS = 11.5;      // stop line ki doori chauraahe ke centre se
export const LANE = 3.5;     // lane centre ki doori road centre se
export const HALF = R / 2;
export const ORIGIN = -(N * P) / 2;
export const FLOOR = 3.6;    // ek manzil ki unchai
export const CURB = 0.15;    // footpath ki unchai
export const SHADOW_MAP = 2048; // sun shadow ka size; phone slow ho to 1024

// 0 east, 1 south, 2 west, 3 north
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export const lineAt = (i) => ORIGIN + i * P;
// left-hand traffic: chalne ki disha ke baayen
export const leftOf = (d) => [DIRS[d][1], -DIRS[d][0]];
