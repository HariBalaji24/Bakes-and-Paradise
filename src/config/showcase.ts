// Photos already in /public/images/menu, used for marquees, collages and the gallery wall.
const files = [
  "ferrero-rocher", "strawberry", "biscoff", "black-forest", "mango", "choco-truffle", "rasmalai", "blueberry",
  "kitkat-cake", "butterscotch", "oreo-cookie-cream", "classic-vanilla", "tiramisu", "bento-cake", "cake-pops",
  "jar-cakes", "nutella-brownie", "fudgy-chocolate-brownie", "biscoff-brownie", "blondie", "brookie",
  "marble-cake", "banana-cake", "coffee-cake", "white-forest", "gulab-jamun-cake", "chocolate-overload", "plum-cake",
] as const;

const label = (f: string) => f.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const SHOWCASE = files.map((f) => ({ src: `/images/menu/${f}.webp`, name: label(f) }));

export const pick = (...names: (typeof files)[number][]) => names.map((n) => SHOWCASE.find((s) => s.src.includes(`/${n}.webp`))!);
