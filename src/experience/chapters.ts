/** Chapter order and the world-space anchor each one is filmed at. Pure data. */
export const CHAPTERS = ["dream", "envelope", "photo", "gift", "cake", "cosmic"] as const;
export type ChapterId = (typeof CHAPTERS)[number];

export const CHAPTER_LABELS: Record<ChapterId, string> = {
  dream: "A World for Roqaya",
  envelope: "The Letter",
  photo: "Her Photo",
  gift: "A Gift for Her",
  cake: "Roqaya's Birthday",
  cosmic: "A Letter for Roqaya",
};

/** Seconds after a tap before the HTML text appears (matches the 3D sequences). */
export const REVEAL_DELAY = {
  heart: 0.9,
  envelope: 4.2,
  gift: 2.8,
  chapterArrive: 2.8,
};

type Vec3 = [number, number, number];

/** Hero object position for each chapter; the camera frames it from `camOffset`. */
export const ANCHORS: Record<ChapterId, { hero: Vec3; camOffset: Vec3; lookOffset: Vec3 }> = {
  dream: { hero: [0, 1.7, 0], camOffset: [0, 0.3, 7.8], lookOffset: [0, -1.75, 0] },
  envelope: { hero: [10, 1.6, -16], camOffset: [0, 0.3, 6.6], lookOffset: [0, -1.55, 0] },
  photo: { hero: [-9, 2.1, -32], camOffset: [0, 0.1, 8.4], lookOffset: [0, -1.35, 0] },
  gift: { hero: [7, 0.9, -48], camOffset: [0, 1.6, 6.8], lookOffset: [0, -1.25, 0] },
  cake: { hero: [-6, 0.6, -64], camOffset: [0, 2.2, 6.9], lookOffset: [0, 0.25, 0] },
  cosmic: { hero: [0, 6, -86], camOffset: [0, 0, 12], lookOffset: [0, -2.6, 0] },
};

/** Secret star positions, relative to each chapter's hero (chapters 0-4). */
export const SECRET_OFFSETS: Vec3[] = [
  [-1.55, 1.15, 0.4],
  [1.55, 1.25, -0.3],
  [1.6, 1.4, 0.2],
  [-1.6, 1.7, -0.2],
  [1.7, 1.9, 0],
];
