---
name: Cake Studio
description: A cake decorator's piping sheet, set as a storefront.
colors:
  cocoa: "#3b2418"
  cocoa-soft: "#6b4f40"
  cream: "#fbf5ec"
  cream-deep: "#f4e9d8"
  blush: "#f3d9d4"
  blush-deep: "#e8bdb5"
  gold: "#c9a24b"
  gold-soft: "#e6cf96"
  gold-ink: "#8a6a1f"
  card: "#fffcf7"
  border: "#e9dccb"
  whatsapp: "#1f8f4e"
  destructive: "#b3261e"
typography:
  display:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontSize: "clamp(3.25rem, 7.2vw, 6rem)"
    fontWeight: 600
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontSize: "4.5rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Fraunces, ui-serif, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  body:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "\"cv11\", \"ss01\""
  label:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.3
  script:
    fontFamily: "Allura, cursive"
    fontSize: "2.25rem"
    fontWeight: 400
    lineHeight: 1
rounded:
  chip: "9999px"
  pill: "9999px"
  field: "1rem"
  panel: "2rem"
spacing:
  gutter: "20px"
  gutter-sm: "32px"
  band-y: "96px"
  band-y-lg: "128px"
  container: "80rem"
components:
  button-primary:
    backgroundColor: "{colors.cocoa}"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    padding: "0 28px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.cocoa-soft}"
  button-on-cocoa:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.cocoa}"
    rounded: "{rounded.pill}"
    height: "52px"
  button-whatsapp:
    backgroundColor: "{colors.whatsapp}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    height: "48px"
  chip-choice:
    backgroundColor: "transparent"
    textColor: "{colors.cocoa}"
    rounded: "{rounded.chip}"
    padding: "0 16px"
    height: "40px"
  chip-choice-selected:
    backgroundColor: "{colors.cocoa}"
    textColor: "{colors.cream}"
  panel:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.cocoa}"
    rounded: "{rounded.panel}"
  band-blush:
    backgroundColor: "{colors.blush}"
    textColor: "{colors.cocoa}"
  band-cocoa:
    backgroundColor: "{colors.cocoa}"
    textColor: "{colors.cream}"
  band-gold:
    backgroundColor: "{colors.gold-soft}"
    textColor: "{colors.cocoa}"
---

# Design System: Cake Studio

## Overview

**Creative North Star: "The Piping Sheet"**

The shop is the sheet a cake decorator practises on: wide fields of buttercream colour, each joined to the next by a row of piped shells, with numbered tips marking the order of the work. Every page is a stack of full-bleed bands in blush, cream, cocoa and buttercream gold. The edge where one band meets another is piped in the incoming band's colour, and it draws in from left to right when it scrolls into view. Nothing floats on glass and nothing glows. Depth comes from colour changes between bands and from a warm, soft shadow under the panels that hold things you can pick up: product cards, the quick-order panel and the order summary.

The photographs carry the appetite and the type carries the voice. Fraunces is set large, heavy and tight for headlines, and DM Sans does the working copy. Each product card takes its colour from its flavour (mango amber, pistachio green, chocolate brown), so the menu reads like a tray of sample swatches. The one ornament is piping: shell edges, wavy rules between list rows, a rosette, and a wavy underline on links. It earns its place because it is the craft being sold.

Density is relaxed on persuasion surfaces (home, about, custom cake) and tight but warm on working surfaces (menu, customiser, checkout, order tracking). The world stays the same across both.

**Key Characteristics:**
- Full-bleed colour bands joined by piped shell edges; no boxed sections on a page-wide background.
- One motion law: things pipe in as a continuous stroke from left to right.
- Numbered piping tips mark steps and option groups, and only where order matters.
- Product colour comes from the flavour, never from a fixed brand accent.
- Large Fraunces headlines, DM Sans for everything you read or tap.

## Colors

A bakery's palette: cocoa ink on buttercream fields, with gold kept for the piped details.

### Primary
- **Bitter Cocoa** (cocoa): all text on light bands, primary buttons, selected chips, and the dark band behind the bestsellers rail and the footer. Hover moves to Milk Cocoa (cocoa-soft), which also sets secondary copy on cream.

### Secondary
- **Rose Buttercream** (blush): the opening band of home and most inner pages, the order summary panel, and empty and error states. Deep Rose (blush-deep) is the text selection colour and the ridge tone inside blush shells.

### Tertiary
- **Piping Gold** (gold): strokes only. Shell ridges, the wavy link underline, the hero's piped line, rosettes, and focus rings. It never sets body text.
- **Buttercream Gold** (gold-soft): a large-field band tone for "how it works" steps, the custom-cake opener and the order-placed confirmation.
- **Gold Ink** (gold-ink): the only gold dark enough for text on cream. Used for focus outlines, the caret and the rare gold label.

### Neutral
- **Cream Sheet** (cream): the default page field and the panels that sit on blush or cocoa.
- **Deep Cream** (cream-deep): skeletons and muted fills.
- **Card White** (card): popovers and plain cards.
- **Parchment Line** (border): hairline borders on inputs and dividers.
- **WhatsApp Green** (whatsapp): only on buttons that open WhatsApp.

### Flavour inks (per product, from `src/lib/cake-theme.ts`)
Each flavour theme gives a photo gradient (from → to), a surface tint, an accent pair for the card's button, a chip tint, and a `text` ink that passes 4.5:1 on cream. Prices and flavour labels use the `text` ink. Never use the pale accent for text.

### Named Rules
**The Gold Is Piped Rule.** Piping Gold appears only as a stroke (shells, rules, underlines, rosettes, focus). Gold fields use Buttercream Gold; gold text uses Gold Ink.

**The Flavour Owns The Card Rule.** A product card's colour comes from its flavour theme. The brand palette frames the page and never recolours a product.

## Typography

**Display Font:** Fraunces (with ui-serif, Georgia)
**Body Font:** DM Sans (with ui-sans-serif, system-ui)
**Script Font:** Allura, for one word at most, and rarely

**Character:** A soft, high-contrast old-style serif set heavy and tight, like a hand-lettered shop sign, over a plain, friendly sans that stays out of the way. Fraunces' optical size follows the font size.

### Hierarchy
- **Display** (600, clamp(3.25rem, 7.2vw, 6rem), 0.95, -0.02em): the home hero headline only.
- **Headline** (600, 3rem mobile → 4.5rem desktop, ~1, tight tracking): page-opening band titles (`PageBand`) and the product name. Max width about 18ch.
- **Title** (600, 1.5rem–1.875rem, 1.15): section titles, menu category rows, panel product names, form section headings.
- **Body** (400, 1rem–1.25rem, 1.6): running copy, at most 56ch on intros. Secondary copy is Milk Cocoa.
- **Label** (500–600, 0.875rem): chips, legends, prices on small cards and tip numbers. Prices use tabular figures.

### Named Rules
**The No Kicker Rule.** No small uppercase label sits above a heading. A heading stands on its own, and a tip number appears only when it numbers a real sequence.

## Layout

Each page is a vertical stack of full-bleed bands. Content sits in a centred container 80rem wide, with 20px gutters on mobile and 32px from `sm` up. Bands use about 96px of vertical padding, and 128px on large opening bands. Page-opening bands leave 112–144px at the top to clear the fixed header. The home hero uses 12 columns on desktop (7 for the headline, 5 for the quick-order panel) and stacks on mobile with the panel below the actions. The menu grid runs 1 → 2 → 3 → 4 columns (sm, lg, xl) with a 24px gap. The bestsellers rail scrolls sideways with snap points. Category rows on the home menu are typeset lists, not tiles: name, short description and a hover photo, separated by piped rules.

## Elevation & Depth

Depth comes mostly from colour, with a light warm shadow added. A change of band colour is the main way to separate sections. Two warm cocoa-tinted shadows lift objects you can hold. No section has a border and a shadow at once, and nothing uses blur as a surface.

### Shadow Vocabulary
- **Soft** (`box-shadow: 0 1px 2px rgb(59 36 24 / 0.05), 0 8px 24px -8px rgb(59 36 24 / 0.14)`): product cards at rest, the sticky menu filter bar, and small floating controls.
- **Lift** (`box-shadow: 0 2px 4px rgb(59 36 24 / 0.06), 0 20px 40px -16px rgb(59 36 24 / 0.28)`): product cards on hover, the quick-order panel and photo stacks.

### Named Rules
**The Bands Not Boxes Rule.** Group content by placing it on a band of a different colour, not by drawing a card around it. Only objects you pick up (a product, an order) get a panel and a shadow.

## Shapes

Shapes are soft and confectionery: panels and product cards round to 2rem, inputs to about 1rem, and every button and chip is a full pill. The one non-rectangular silhouette is the shell edge: a 28px-tall repeating teardrop shell, 44px wide, that curls over and trails into the next, drawn in the colour of the band it introduces. Wavy rules (a 10px-period wave at a 2px stroke) and the rosette spiral complete the piping set. Photos sit in rounded panels and are never masked into blobs.

## Components

### Buttons
Confident, round and edible.
- **Shape:** full pill (9999px).
- **Primary:** Bitter Cocoa with Cream Sheet text, semibold, 48–52px tall, 20–28px side padding. On a cocoa band the colours invert (cream fill, cocoa text).
- **Hover / Focus:** the fill eases to Milk Cocoa, an arrow icon moves 2px to the right, and pressing scales to 0.98. Focus is a 2px Gold Ink outline at a 2px offset.
- **WhatsApp:** WhatsApp Green with white text, only for actions that open WhatsApp.
- **Text link (pipe-link):** plain text. A gold wavy underline pipes in from the left on hover and stays drawn on the current page.

### Chips
- **Style:** pill, 40px minimum height, transparent with a 20% cocoa hairline. In the customiser, unselected chips sit on a 35% blush tint.
- **State:** selected is a solid cocoa fill with cream text. Single-choice groups behave as radio groups.

### Cards / Containers
- **Product card:** a 2rem radius on the flavour surface tint, a photo on the flavour gradient, tag chips in the flavour chip tint, a price in the flavour ink, and a pill button filled with the flavour accent pair. Soft shadow at rest; on hover it lifts 4px and moves to the Lift shadow.
- **Panels:** the quick-order panel and the order summary use a 2rem radius on cream or blush, with 20–24px padding.

### Inputs / Fields
- **Style:** a rounded field (about 1rem) on cream with a Parchment Line border. Search and filters on the menu are 40%-blush pills.
- **Focus:** Piping Gold ring.
- **Error:** Destructive red text under the field.

### Navigation
- **Header:** a solid Cream Sheet bar fixed at the top, with a flipped shell edge hanging below it. The wordmark is set in Fraunces semibold. Nav links are pills that fill with Rose Buttercream (blush) on hover and stay tinted on the current page, with no underline. "Order a cake" is the primary pill. On mobile a full-screen list opens in Fraunces at 30px.
- **Announcement bar:** an optional 40px strip above the header in the announcement's chosen tone. It can be dismissed.
- **Footer:** a cocoa band with gold Fraunces column headings, cream pipe-links and a WhatsApp action.

### Shell Edge (signature)
The piped border that joins two bands. It is absolutely positioned 28px above the band it belongs to and drawn in that band's colour and ridge tone. It reveals from left to right with a clip-path over 1.4s on the out-expo ease, once per view. Flipped, it hangs below the header.

### Tip Badge (signature)
A small drawn piping nozzle followed by a number (#1M, #2D, #104, or 1…n). It numbers checkout sections, customiser option groups, "how it works" steps and the quick-order size choice. Never use it as decoration.

### Piped Rule and Rosette
A wavy rule that draws from left to right (pathLength, 1.2s) between list rows and before the customiser. The rosette is a gold spiral that draws itself in, used where the hero's piped line ends on the panel photo and on the 404 page.

### Motion
One law: piped draw-on. Shell edges, rules, rosettes, link underlines and the hero line all draw in as continuous strokes from left to right on `cubic-bezier(0.16, 1, 0.3, 1)`. Photos in the quick-order panel reveal with the same left-to-right clip. Lists stagger in on scroll. With reduced motion, strokes appear already drawn.

## Do's and Don'ts

### Do:
- **Do** separate sections with full-bleed bands and a shell edge in the incoming band's colour.
- **Do** use the flavour theme's `text` ink for prices and flavour labels on cream; the pale accents fail contrast.
- **Do** keep gold to strokes; use Buttercream Gold (#e6cf96) for gold fields and Gold Ink (#8a6a1f) for gold text.
- **Do** number with tip badges only where the user moves through steps or option groups in order.
- **Do** animate by drawing a stroke from left to right; respect reduced motion by showing the finished stroke.

### Don't:
- **Don't** use glass panels, backdrop blur surfaces, gradient text, or glowing gradients.
- **Don't** put eyebrow or kicker labels above headings, or show stat tiles or invented counts.
- **Don't** show testimonials, ratings or order numbers that are not real.
- **Don't** recolour product cards with the brand palette; their colour belongs to the flavour.
- **Don't** add new typefaces; Fraunces, DM Sans and Allura are the owner's set.
- **Don't** use Allura for more than a single word.
