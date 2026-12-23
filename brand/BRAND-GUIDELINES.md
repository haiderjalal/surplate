# Surplate · Brand guidelines

Version 1.0 · Visual companion: `brand/brand-book.html`

## 1. Brand story

Good food should not end up in the bin because the clock hit closing time. Surplate connects local restaurants with neighbours who want great food for less, in a short, timed window. Every order keeps a plate out of the bin.

**Mission:** rescue good food, one evening at a time.
**Promise:** great food, after hours, at up to 80% off.

## 2. Name

**Surplate** = *surplus* + *plate*. It says what we do (surplus food) and where it lands (on your plate). It is short, easy to say in any language, and works as a verb ("I surplated tonight's pizza").

Trademark clearance is **not** done. Before launch, run a formal search in the USPTO and EUIPO databases and with local trademark counsel. A small Texas cottage-food marketplace also uses "SurPlate", which is a different business but a similar name. Candidate alternates if clearance fails: *Platewise*, *Leftly*, *Halfplate*.

## 3. Logo

### Concept
The mark is a plate seen from above. A bite is taken from the top right, which stands for surplus rescued before it is wasted. A crescent moon sits in the plate: the product sells after hours, so night is part of the identity.

### Construction
- Plate: circle, gradient from Ember (#FF6A3D) to Saffron (#FFB547), diagonal.
- Bite: circle cut-out at the top right, radius about 1/6 of the plate.
- Moon: crescent in Ink (#17142A) at the plate's centre-left.
- Wordmark: lowercase "surplate", Bricolage Grotesque ExtraBold, tracking −2.5 at 78px for the 560×140 lockup.

### Files
| File | Use |
|---|---|
| `public/brand/logo-mark.svg` | Symbol alone: app icon, avatar, social profile |
| `public/brand/logo-horizontal.svg` | Primary lockup on light backgrounds |
| `public/brand/logo-horizontal-reverse.svg` | Lockup on Ink or dusk backgrounds |
| `public/favicon.svg` | Browser tab and PWA icon |
| `public/brand/og-card.svg` | Social share card, 1200×630 |

### Clear space
Keep a margin equal to the height of the bite on every side of the logo. Never crowd it with other text or imagery.

### Minimum size
- Mark: 24 px (digital), 8 mm (print).
- Horizontal lockup: 120 px wide (digital), 30 mm (print).

### Don'ts
- Don't rotate, stretch or outline the logo.
- Don't recolour the plate outside the approved gradient or the reverse version.
- Don't place the full-colour logo on busy photography. Use the reverse version on a solid or dusk background.
- Don't add drop shadows, bevels or glows to the logo.
- Don't remove the crescent or change the bite's position.

## 4. Colour

| Name | Hex | RGB | CMYK (approx.) | Role |
|---|---|---|---|---|
| Ink | #17142A | 23 20 42 | 85 80 45 65 | Text, dark surfaces, footer |
| Night | #241B4A | 36 27 74 | 90 90 45 40 | Dusk gradient start |
| Dusk | #3B2A6B | 59 42 107 | 90 95 30 15 | Dusk gradient middle, accents |
| Ember | #FF6A3D | 255 106 61 | 0 70 80 0 | Primary action, discount badges |
| Ember Deep | #F0501F | 240 80 31 | 0 80 95 0 | Hover state, error text |
| Saffron | #FFB547 | 255 181 71 | 0 30 75 0 | Highlights, secondary accent, gradient end |
| Cream | #FFF6EC | 255 246 236 | 0 4 8 0 | Page background |
| Mint | #BFE6D0 | 191 230 208 | 20 0 15 0 | Success, dietary tags |
| Mist | #ECDCFF | 236 220 255 | 8 14 0 0 | Hover fills, soft highlights |
| Muted | #6B6680 | 107 102 128 | 60 60 35 10 | Secondary text |

### Usage ratios
Cream or white 60%, Ink and dusk 25%, Ember and Saffron 15%. Ember is for actions and discounts only, so it keeps its signal.

### Accessibility
- Ink on Cream: 14.9:1 (AAA).
- Ember on white: 3.3:1. Use only for large text, bold labels or with an icon. For small body text, use Ember Deep (4.9:1).
- Cream on Dusk: 11.2:1 (AAA).

## 5. Gradients

- **Sunset** (accents, plate, bars): 100° from Ember to Saffron.
- **Dusk** (hero and feature surfaces): 160° from Night through Dusk to a warm plum, with soft Ember and Saffron glows in the corners.

Gradients are for surfaces and graphics, not body text. The only text gradient is the single accent word in each headline.

## 6. Typography

| Role | Typeface | Weights | Use |
|---|---|---|---|
| Display | Bricolage Grotesque | 600–800 | Headlines, prices, numbers |
| Text | Inter | 400–700 | Body, UI, forms |

Both are free on Google Fonts (SIL Open Font License).

### Scale (desktop)
| Token | Size / line height | Use |
|---|---|---|
| Display XL | 96 / 88 (tracking −4%) | Hero headline |
| H1 | 48–64 / 1.05 | Page titles |
| H2 | 36–48 / 1.1 | Section titles |
| H3 | 20–24 / 1.2 | Card titles |
| Body L | 18 / 1.6 | Hero and lead text |
| Body | 15–16 / 1.6 | Default text |
| Label | 12–13 / 1.4, uppercase, +12% tracking | Eyebrows, meta |

On mobile, reduce Display XL and H1 by about 30%.

## 7. Voice and tone

We are warm, direct and a little playful. We never guilt-trip. Waste is a problem we solve together, not a reason to feel bad.

| We say | We don't say |
|---|---|
| "Great food, after hours." | "Stop wasting food!" |
| "Tonight's drops close at noon." | "Limited time only!!!" |
| "Pickup code: 482 915" | "Please remember your code" |
| "Sold out. Turn on alerts for the next drop." | "Sorry, no more food." |

Rules: short sentences. Concrete times and prices. Active verbs. No exclamation marks in system messages. Use "you" for customers and "your restaurant" for partners.

## 8. Iconography and imagery

- **Icons:** 1.5–2 px stroke, rounded caps, 24 px grid. Use the Lucide or Phosphor set.
- **Food photography:** natural light, real plates, a slightly warm grade, shot from 30–45° or overhead. Show the food as it will be served, not styled to look more than it is.
- **Placeholders:** when a restaurant has no photo, show the branded plate illustration on a gradient (built into the app). Never show stock food photos as if they were the restaurant's own.

## 9. Motion

Motion explains what changed. It never blocks a task.

| Pattern | Spec | Where |
|---|---|---|
| Reveal on scroll | Fade and 28 px rise, 700 ms, ease-out (0.22, 1, 0.36, 1), once | Sections and cards |
| Hero headline | Staggered words, 90 ms apart, 800 ms, slight rotation settle | Home hero |
| Floating cards | Spring entrance, then 7–9 s ambient float of 16 px | Hero stack |
| Card hover | Lift 8 px, image scale 1.07 over 800 ms | Drop cards |
| Progress bar | Fill from 0 to stock level over 1.1 s | Drop cards |
| Live dot | Ping pulse, 2 s | "Live" indicators |

**Reduced motion:** when the OS asks for less motion, all animation is removed and the content stays fully visible. This is handled in CSS and in Motion's `MotionConfig reducedMotion="user"`.

## 10. Components (summary)

- **Buttons:** pill-shaped. Primary (Ember, glow), Ink, Ghost, Light (on dark). Minimum 44 px tall for touch.
- **Cards:** 28 px radius, white, soft shadow, 1 px highlight line. Never nested inside another card.
- **Fields:** 16 px radius, 1.5 px border, Ember focus ring with 15% glow.
- **Badges:** Ember discount badge, white "left" pill, Ink "Sold out" overlay.

## 11. Applications

- **App icon:** the mark on Ember-to-Saffron gradient, or Ink with a cream mark.
- **Social:** the og-card, with the headline "Great food, after hours." Ink or dusk background.
- **Email:** cream background, Ink text, a single Ember button.
- **Print (posters, window stickers):** reverse lockup on Ink, with "Tonight's surplus" in Saffron.

## 12. Do's and don'ts for copy

- Do state the window and the price: "Order by 12 PM · $12.00".
- Do explain the fee once, clearly, before payment.
- Don't call food "waste" in customer-facing copy. Say "surplus" or "leftovers".
- Don't claim environmental numbers we can't back up.
