// Picks a colour theme for a product card from its name, so each cake
// gets a backdrop that matches its flavour (chocolate → cocoa, mango → amber…).

export type CakeTheme = {
  /** image panel gradient */
  from: string;
  to: string;
  /** soft surface tint behind the text */
  surface: string;
  /** price + button colours */
  accent: string;
  accentTo: string;
  accentInk: string;
  /** tag chip background */
  chip: string;
  /** flavour colour dark enough for text on cream (4.5:1+) */
  text: string;
};

const themes = {
  chocolate: { from: "#c58b62", to: "#8a5636", surface: "#fbf3ec", accent: "#b9774c", accentTo: "#8a5636", accentInk: "#fff8f1", chip: "#f3e3d6", text: "#7a4528" },
  vanilla: { from: "#fbe3a6", to: "#f3c766", surface: "#fffaf0", accent: "#f7c64f", accentTo: "#efab1c", accentInk: "#4a3510", chip: "#fbefd2", text: "#7d5f12" },
  strawberry: { from: "#f9c2cc", to: "#ee8ea1", surface: "#fff5f6", accent: "#f08da0", accentTo: "#e06a82", accentInk: "#fff7f8", chip: "#fbe0e5", text: "#a8324f" },
  mango: { from: "#ffd27a", to: "#ffa832", surface: "#fff8ec", accent: "#ffb347", accentTo: "#f58f12", accentInk: "#4a2a05", chip: "#ffead0", text: "#9a5200" },
  blueberry: { from: "#c7c4f2", to: "#8d87dc", surface: "#f7f6ff", accent: "#8f88e0", accentTo: "#6c63cf", accentInk: "#fbfaff", chip: "#e6e4fa", text: "#4b44a8" },
  caramel: { from: "#f3cf95", to: "#d99a4c", surface: "#fdf6ec", accent: "#e0a456", accentTo: "#c47f2e", accentInk: "#3e2508", chip: "#f6e3c8", text: "#80521a" },
  pistachio: { from: "#d7e8b4", to: "#a9c97a", surface: "#f8fbf1", accent: "#9fc26c", accentTo: "#7ea54b", accentInk: "#22300f", chip: "#e8f1d6", text: "#46621f" },
  coffee: { from: "#d8b79a", to: "#9a7154", surface: "#faf4ee", accent: "#a77b5a", accentTo: "#80583c", accentInk: "#fff8f1", chip: "#efe1d4", text: "#6b4a33" },
  cream: { from: "#f6e6cf", to: "#e6c99f", surface: "#fffaf3", accent: "#d9b27a", accentTo: "#c49556", accentInk: "#3b2418", chip: "#f4e9d8", text: "#7d5f12" },
} satisfies Record<string, CakeTheme>;

// First match wins, so more specific flavours come first.
const rules: [RegExp, keyof typeof themes][] = [
  [/strawberr|red velvet|rose|gulab|black forest|cherry/i, "strawberry"],
  [/blueberr|berry|plum/i, "blueberry"],
  [/mango|pineapple|tutti|fruit|orange|banana/i, "mango"],
  [/pista|rasmalai|matcha|kiwi|nuts/i, "pistachio"],
  [/coffee|mocha|espresso|tiramisu/i, "coffee"],
  [/butterscotch|caramel|biscoff|lotus|blondie/i, "caramel"],
  [/choc|truffle|brownie|oreo|kitkat|ferrero|nutella|brookie|cocoa/i, "chocolate"],
  [/vanilla|white forest|honey|lemon/i, "vanilla"],
];

export function cakeTheme(name: string): CakeTheme {
  for (const [re, key] of rules) if (re.test(name)) return themes[key];
  return themes.cream;
}
