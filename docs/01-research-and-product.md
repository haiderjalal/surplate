# 01 · Research, product and business model

## 1. The problem

Restaurants and bakeries regularly end the day with unsold, still-good food. Throwing it away costs them money and creates waste. Customers who want good food at a lower price have no simple way to find it at closing time.

## 2. Market research (summary)

| Player | What it does | Notes from public sources |
|---|---|---|
| Too Good To Go | Surprise bags from shops and restaurants, app-based | Company claims 120M+ users and roughly 180,000 partners across 21 countries (third-party profile, 2024-25). Partners pay an annual fee plus a per-bag commission; sources describe a tiered structure, varying by market. Check current partner terms before relying on any figure. |
| Karma | Restaurants sell leftovers online | Revenue mostly from commission per sale. |
| Flashfood | Grocery surplus, sell-by-date focus | Strongest in the US Midwest and Mid-Atlantic. |
| OLIO | Free neighbour-to-neighbour sharing | Free for users; charges businesses and subscribers. Complementary to paid marketplaces. |

Sources consulted: https://www.toogoodtogo.com/en-ca/business , https://productmint.com/too-good-to-go-business-model/ , https://productmint.com/too-good-to-go-competitors/ , https://www.cbinsights.com/company/flashfood/alternatives-competitors , https://www.cbinsights.com/company/karma1/alternatives-competitors

### What this means for Surplate

1. **The model is proven, the niche is open.** Most players sell "surprise bags" with limited control. Surplate lets restaurants publish a *specific product*, with a photo, quantity, price and a precise order window (e.g. 9 PM to noon), which is closer to how restaurants already think.
2. **Restaurant onboarding friction decides supply.** Keep listing time under two minutes, offer clear commission terms, and pay out automatically (Stripe Connect).
3. **Trust comes from pickup reliability.** Pickup codes plus restaurant confirmation give both sides a record of what happened.
4. **Commission-only revenue keeps incentives aligned.** No restaurant fee to list, a commission on sales only.

## 3. Personas

- **Maya, 27, budget-conscious professional.** Wants a good dinner for under $10 after work. Uses her phone. Turns on alerts for her city.
- **Chef Daniel, owner of a 40-seat bistro.** Hates binning prime food. Wants to publish tonight's surplus in two minutes and see payouts.
- **Priya, operations at a bakery group.** Needs reports, multiple locations and fee visibility (v2).
- **Admin (platform operator).** Approves partners, sets commission, watches volume and revenue.

## 4. Feature list

### MVP (this repository)

Customer
- Sign up (customer), sign in, email confirmation
- Browse live drops, search, filter by city
- Drop detail with photo or branded placeholder, dietary tags, order window, pickup window, live countdown
- Quantity selection, transparent price breakdown (sale price + service fee)
- Secure checkout via Stripe Checkout; stock held during checkout, released if abandoned
- Pickup code in "My orders"; order history
- Web push alerts when a restaurant adds a drop (per city or all cities)

Restaurant
- Sign up (restaurant), onboarding form, admin approval gate
- Stripe Express payout onboarding
- Publish a drop: name, description, dietary tags, photo (JPG/PNG/WebP, 5 MB), quantity, regular price, discount (10–80%), order open/close, pickup window
- Cancel a live drop
- Dashboard: live drops, ready-for-pickup orders, payout total
- Confirm pickup with the customer's six-digit code

Admin
- Approve or suspend restaurants
- Set commission and service fee (applies to new orders only)
- Release expired holds on demand

Platform
- Expiry sweep: releases abandoned reservations and closes finished listings. Triggered manually for now (admin console or external scheduler)
- Stripe webhooks for payment, expiry and Connect account status
- Demo mode with sample inventory for design review

### v2 candidates (not built)
- Native apps (React Native / Expo) sharing the Supabase backend
- Saved restaurants, reviews, "surprise me" bags with hidden contents
- Multi-location restaurant accounts and team roles
- Automatic refunds for undelivered orders, disputes flow
- Allergen fields as structured data (not only free text)
- Real-time dashboard updates via Supabase Realtime
- Geo search with PostGIS (`restaurants.location`, distance sort)
- Localisation and multi-currency
- Referral and "Saver" membership tiers
- Food waste impact statistics per restaurant

## 5. Business model

Commission on each sale, charged to the restaurant. The customer pays a small service fee on top.

Worked example (defaults: 15% restaurant commission, 5% customer service fee), for a $24.00 meal listed at 50% off:

| Line | Amount |
|---|---|
| Regular price | $24.00 |
| Sale price (50% off) | $12.00 |
| Customer service fee (5% of sale) | $0.60 |
| **Customer pays** | **$12.60** |
| Restaurant commission (15% of sale) | −$1.80 |
| **Restaurant receives** | **$10.20** |
| **Platform keeps** (commission + service fee) | **$2.40** |

Stripe processing fees are paid by the platform account and must be included in unit economics before launch. Admin can change both rates; the database stores them in basis points so changes are exact.

## 6. Compliance and food safety (must review with counsel before launch)

Selling surplus prepared food is regulated. Requirements vary by country and state. Items to review with local counsel and health authorities:

- Food business licensing and health-code requirements for resale of prepared food
- Allergen labelling and disclosure at listing and at pickup
- Temperature control rules for hot and cold food during the order-to-pickup window
- Consumer protection: accurate "regular price" claims, refund and complaint policy
- Tax treatment of the platform fee and of restaurant payouts
- Terms of service, privacy policy, partner agreement, marketplace liability terms
- Payment-card rules for marketplaces (Stripe Connect terms)
- GDPR / CCPA data rights for customers and restaurants
- Push notification consent (this app asks explicitly, and only after a click)

The in-app copy about refunds and food safety is product placeholder text. Replace it with approved policies before launch.

## 7. Success metrics

- Drops published per week per restaurant (supply health)
- Order conversion: drop views → paid orders
- Pickup completion rate (paid orders marked collected)
- Sell-through: quantity sold / quantity listed
- Median time from listing to first order
- Restaurant retention after 30 days
- Gross order volume and platform revenue
- Food rescued (kg), estimated from listing quantities and a per-item weight your team defines
