# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Local customers ordering cakes and desserts for their own celebrations, mostly on a phone.
- People in the same city sending a cake as a gift to friends or family (recipient's address and a message on the cake matter).
- The owner (single admin) managing orders, menu prices and custom requests, often from a phone between bakes.

## Product Purpose

Online ordering for Cake Studio, a home bakery. Customers browse the menu, customise an item, pick a delivery or pickup slot, and pay online (Razorpay) or by cash on delivery. Success: an order arrives with everything the baker needs, priced correctly, without a WhatsApp back-and-forth.

## Positioning

Baked to order in a home kitchen. Every item is customisable per category (weight, egg/eggless, filling, design, toppings, box size, flavour), and each choice carries its own price that the owner can edit.

## Operating Context

- Orders need a lead time (default 24 h) and can be blocked for chosen dates.
- WhatsApp is the existing channel; it stays one tap away everywhere.
- Custom cakes start as a request with a reference photo, then get quoted manually.

## Capabilities and Constraints

- Catalogue (fixed by the owner): Birthday Cakes (Classic, Premium, Fruity), Brownies, Regular (Tea) Cakes, Celebration & Mini.
- Birthday cakes: weight, egg/eggless, filling, design, toppings (multi-select), message on cake (max 30 chars), candles, other notes.
- All prices are placeholders the owner edits in the admin panel; prices are always recalculated on the server.
- Prices in INR.

## Brand Commitments

- Name "Cake Studio" (placeholder, configurable in one file).
- Palette and type pinned by the owner: cream #FBF5EC, cocoa #3B2418, gold #C9A24B, blush #F3D9D4; Playfair Display headings, Inter body.

## Evidence on Hand

- No real product photography yet: illustrated placeholders are used and must be replaced before launch.
- No real customer reviews yet: testimonial slots are clearly marked as placeholders and must not be presented as real.
- Hero video (/public/hero.mp4) to be supplied by the owner.

## Product Principles

1. Price is never a surprise: the live price updates with every choice and the server total matches it.
2. Phone-first: every step works one-handed on a small screen.
3. One tap to a human: WhatsApp is always available.
4. The owner's time is scarce: admin screens favour speed and scanability.

## Accessibility & Inclusion

WCAG 2.1 AA. Respect prefers-reduced-motion (hero video and scroll animations).
