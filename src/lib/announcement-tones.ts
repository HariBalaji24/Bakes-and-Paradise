// Colour treatments for announcements, shared by the admin board and the storefront.
export const ANNOUNCEMENT_TONES = {
  cocoa: { label: "Cocoa", bg: "linear-gradient(120deg, #3b2418, #6b4f40)", ink: "#fbf5ec", chip: "rgb(251 245 236 / 0.16)" },
  blush: { label: "Blush", bg: "linear-gradient(120deg, #f9c2cc, #ee8ea1)", ink: "#3b2418", chip: "rgb(255 255 255 / 0.5)" },
  gold: { label: "Gold", bg: "linear-gradient(120deg, #fbe3a6, #efab1c)", ink: "#3b2418", chip: "rgb(255 255 255 / 0.5)" },
  mint: { label: "Mint", bg: "linear-gradient(120deg, #d7e8b4, #8fbf8a)", ink: "#22300f", chip: "rgb(255 255 255 / 0.5)" },
} as const;

export type AnnouncementTone = keyof typeof ANNOUNCEMENT_TONES;
