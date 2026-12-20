# Price Tracker: Product Requirements (MVP)

## 1. Summary

A mobile app (iOS and Android) that helps a small seller price a product. The seller enters what the product cost them, plus logistics, other costs and a damage buffer ("caution"). The app recommends a selling price with a markup, an optional discount price, and the customer total with delivery. Products are saved on the phone so the seller can come back to them and update them later.

## 2. Users and problem

**User:** an individual small seller (online or physical: Instagram/WhatsApp vendors, shop owners). Each install belongs to one seller. There are no shared or community features.

**Problem:** sellers price by gut feel. They forget logistics or damage losses, mix up markup with margin, and give discounts that wipe out their profit without noticing.

**Goal:** in under a minute, a seller knows what to charge, what they actually make per item, and how low a discount can go before it loses money.

## 3. Scope

### In the MVP
- Price calculator with live results
- Per-product discount (each product has its own discount, or none)
- Optional delivery fee shown as a separate line
- Save, list, search, edit and delete products
- Share a product's price breakdown as an image
- Works fully offline; data stays on the device

### Not in the MVP
- Accounts, login, cloud sync, backup
- Multiple currencies or exchange rates (Naira only)
- Size, variant or quantity-tier pricing
- Price history over time (only "last updated" is stored)
- Inventory, sales tracking, analytics
- Platform or payment fees (Paystack, marketplace commission), VAT

## 4. Calculation

### Inputs

| Field | Required | Default | Notes |
|---|---|---|---|
| Product name | Yes | | |
| Cost price (per item) | Yes | | ₦ |
| Logistics | No | none | Zero or more named lines, each a ₦ total for the batch. Starts with one empty "Transportation" line. Quick-add suggestions: Loading/offloading, Storage, Customs/clearing. The seller can also type their own label |
| Items in batch | No | 1 | Spreads the logistics total across the items. Whole number ≥ 1 |
| Other costs | No | none | Zero or more named lines per item, e.g. "Packaging ₦500" |
| Caution (damage buffer) | No | 5% | Toggle: % of cost price, or a fixed ₦ amount per item |
| Markup | Yes | 30% | % |
| Discount | No | none | Toggle: % or ₦ off the recommended price |
| Delivery fee | No | none | ₦, only shown when the seller turns on delivery |

### Formulas

```
logistics total    = sum(logistics lines)
logistics per item = logistics total ÷ items in batch
caution            = cost price × caution %        (or the fixed ₦ amount)
base cost          = cost price + logistics per item + sum(other costs) + caution
recommended price  = roundUp50(base cost × (1 + markup %))
discount price     = roundUp50(recommended price − discount)
profit             = selling price − base cost
margin             = profit ÷ selling price
customer total     = selling price + delivery fee
```

- `roundUp50` rounds **up** to the next ₦50, so rounding never reduces profit.
- The delivery fee is **never** marked up or discounted. It is a pass-through cost.
- Profit and margin are shown for both the recommended price and the discount price.

### Worked example

| Item | ₦ |
|---|---|
| Cost price | 10,000 |
| Logistics: transportation 2,000 + loading 1,000 = 3,000 ÷ 2 items | 1,500 |
| Packaging | 500 |
| Caution 5% of cost | 500 |
| **Base cost** | **12,500** |
| Recommended (30% markup) | 16,250 (profit 3,750, margin 23.1%) |
| Discount 10% | 14,625 → **14,650** (profit 2,150, margin 14.7%) |
| Delivery | 2,000 |
| Customer total | 18,250 recommended / 16,650 discounted |

### Rules and edge cases
- **Below break-even:** if the discount price is below base cost, show a clear red warning with the loss per item. The seller can still save the product (for example, a clearance sale).
- Negative numbers are not allowed in any field. A discount cannot go above 100% or above the recommended price.
- Markup can be 0%. Markup has no upper cap, but values over 300% show a "check this" hint.
- Money is stored and calculated in **kobo (integers)** to avoid floating-point errors. Values are displayed as ₦ with thousands separators.
- Results update as the seller types. Nothing needs a "calculate" button.

## 5. Screens

1. **Products (home):** a list of saved products showing name, selling price, discount price (if any) and last updated. Has search by name, an empty state with a "Price your first product" button, and an add button.
2. **Calculator (new or edit):** the inputs from section 4, grouped as Costs, Logistics, Pricing and Delivery. Logistics and other costs are editable lists: add a line, rename it, remove it, with a sticky results panel (base cost, recommended price, discount price, profit, margin, customer total). Has Save, plus Delete when editing.
3. **Product detail:** a read-only breakdown with Edit, Share as image and Delete (with confirmation).

## 6. Data model (on the device)

```
Product
  id, name
  costPriceKobo, batchQuantity
  logistics: [{ label, amountKobo }]
  otherCosts: [{ label, amountKobo }]
  cautionType: "percent" | "fixed", cautionValue
  markupPercent
  discountType: "none" | "percent" | "fixed", discountValue
  deliveryEnabled, deliveryFeeKobo
  createdAt, updatedAt
```

Only the inputs are stored. Results are always recalculated, so changing the formula later updates every product.

## 7. Technical approach

- Expo (React Native) + TypeScript (strict), using bun
- Storage: `expo-sqlite`
- The calculation lives in a pure, framework-free module with unit tests covering the worked example, rounding, the break-even warning and input validation
- Sharing: render the breakdown card to an image (`react-native-view-shot`) and open the system share sheet (`expo-sharing`)
- No backend and no network calls

## 8. Acceptance criteria

- [ ] Entering the worked example inputs gives exactly the worked example outputs
- [ ] A discount below base cost shows the loss warning, and the product can still be saved
- [ ] Logistics can be entered as several named lines (e.g. transportation, loading). The results panel shows the logistics total and the per-item share, and the detail screen lists each line
- [ ] The delivery fee changes the customer total only; it does not change profit, margin or the discount
- [ ] Saved products survive closing and reopening the app, and work in airplane mode
- [ ] Editing a product updates its "last updated" date
- [ ] The shared image shows the product name, selling price, discount price (if any) and delivery, and **does not** show cost price, profit or margin
- [ ] Invalid input (negative numbers, empty required fields) is blocked with an inline message

## 9. Open questions (decided for the MVP; revisit later)

- **Default markup (30%) and caution (5%):** should the seller be able to change these defaults in settings? For now the defaults are fixed and only changed per product.
- **Rounding step:** ₦50 is fixed for now. Should it become a setting (₦10 / ₦50 / ₦100)?
- **Data loss:** with no backup, a lost phone means lost products. An export/import option is the likely first follow-up.
