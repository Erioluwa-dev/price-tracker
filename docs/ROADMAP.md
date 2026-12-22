# Price Tracker: Build Checklist

Built from [PRD.md](./PRD.md). Each card is one piece of work that a single agent can finish and show working on its own. "Needs" lists only true blockers. Cards in the same wave can run in parallel (up to 3 at a time).

**Agents**
- **Worker (fast):** cards with an exact spec (Sonnet / DeepSeek Flash)
- **Worker (open):** cards that need design or judgement (Opus)
- **Checker:** re-runs the checks independently and gives a verdict; never fixes anything
- **You:** steps only a human can do (accounts, devices, store listings)

---

## Phase 0: Foundations

### Wave 1
- [x] **C1: Project setup and CI** · Worker (open) · needs: none
  - [x] Expo (React Native) app in TypeScript strict mode, using bun
  - [x] Linting, type checking and a test runner, each with one command
  - [x] Navigation shell with placeholder screens: Products, Calculator, Product detail
  - [x] GitHub Actions runs typecheck, lint and tests on every push and PR
  - [x] `.gitignore` covers env files and build output
  - **Accept:** a fresh clone runs `bun install` and then all three checks pass locally and in CI; the app opens on the Products placeholder

## Phase 1: Core logic (no UI)

### Wave 2 (parallel)
- [x] **C2: Pricing engine** · Worker (fast) · needs: C1
  - [x] Money handled in kobo (integers)
  - [x] Logistics lines summed and split by items in batch
  - [x] Caution as a % of cost or a fixed amount
  - [x] Recommended price rounded up to the next ₦50
  - [x] Discount as % or ₦, rounded up to the next ₦50
  - [x] Profit and margin for both prices; customer total with delivery
  - [x] Break-even flag and loss per item
  - **Accept:** the PRD worked example gives exact outputs; delivery changes only the customer total; a discount below base cost raises the flag with the right loss; markup 0% and batch of 1 work
- [x] **C3: Input validation and ₦ formatting** · Worker (fast) · needs: C1
  - [x] Parse typed ₦ amounts into kobo; display kobo as ₦ with thousands separators
  - [x] Rules: no negatives, required name/cost/markup, batch ≥ 1 and whole, discount ≤ 100% and ≤ recommended price, hint above 300% markup
  - **Accept:** each rule has a passing test with a clear message per field
- [x] **C4: Product storage** · Worker (fast) · needs: C1
  - [x] Save, list, search by name, get, update, delete
  - [x] Stores inputs only (logistics and other-cost lines included), plus created/updated dates
  - [x] An in-memory version with the same interface, for tests
  - **Accept:** the same test suite passes against both versions; data survives an app restart; updating changes "last updated"

### Carried into Phase 2 (small, from review)
- [x] Rollback failure must not hide the original migration error
- [x] Tests for a bad caution tag, a bad cost line, a bad delivery fee, and a migration rollback
- [x] Rename the misnamed "non-finite-looking cost" test

## Phase 2: Screens

### Wave 3 (parallel)
- [x] **C5: Calculator screen** · Worker (open) · needs: C2, C3
  - [x] Input groups: Costs, Logistics, Pricing, Delivery
  - [x] Logistics list starting with "Transportation", with quick-add suggestions and custom labels; editable other-costs list
  - [x] Toggles for caution (% / ₦) and discount (none / % / ₦); delivery on/off
  - [x] Sticky results panel that updates as you type; red break-even warning
  - **Accept:** a screen test types the worked example and sees the exact results; inline errors appear for invalid input
- [x] **C7: Products list** · Worker (fast) · needs: C4
  - [x] Name, selling price, discount price, last updated
  - [x] Search, empty state with "Price your first product", add button
  - **Accept:** screen tests with the in-memory store cover empty, filled and search results
- [x] **C8: Product detail** · Worker (fast) · needs: C2, C4
  - [x] Read-only breakdown listing each logistics and other-cost line
  - [x] Edit, and Delete with confirmation
  - **Accept:** screen test shows every line and the correct totals; delete removes the product and returns to the list

### Wave 4 (parallel)
- [x] **C6: Save and edit flow** · Worker (fast) · needs: C4, C5
  - [x] Save from the calculator creates a product; editing loads it, saves changes and updates the date; a below-break-even product can still be saved
  - **Accept:** screen test runs create → list → edit → list with the in-memory store
- [ ] **C9: Share as image** · Worker (open) · needs: C8
  - [x] A customer-facing card: name, selling price, discount price (if any), delivery
  - [x] **Never** shows cost price, profit or margin
  - [x] Opens the phone's share sheet (WhatsApp and others)
  - **Accept:** a test confirms the card has no cost/profit/margin; the share sheet opens with an image on a real device
  - [ ] Still to do: try the share sheet on a real phone

## Phase 3: Finish

### Wave 5 (parallel)
- [ ] **C10: Visual design pass** · Worker (open) + Judge · needs: C5–C9
  - [ ] Consistent colours, type, spacing and touch targets on every screen; light and dark mode
  - **Accept:** screenshots of every screen scored by a separate judge agent; minimum 44pt touch targets; text contrast meets WCAG AA
- [ ] **C12: Acceptance run** · Checker · needs: C5–C9
  - [ ] Every acceptance criterion in PRD section 8 checked against the real app, each with evidence
  - **Accept:** a report with pass/fail and evidence per criterion; failures become new cards

### Wave 6
- [ ] **C11: Release build** · Worker (fast) + You · needs: C10, C12
  - [ ] App name, icon and splash screen
  - [ ] Build config for an installable Android build (and iOS if wanted)
  - [ ] **You:** create or log in to the Expo account; install the build on your phone and try it
  - **Accept:** an installable build runs on a real phone in airplane mode

---

## Not in this checklist (from the PRD)
Accounts and sync, multiple currencies, size/quantity tiers, price history, inventory, platform fees and VAT. Export/import of saved products is the likely first follow-up after launch.
