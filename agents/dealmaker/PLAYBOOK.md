# 💼 The Dealmaker's playbook — how a pro screens small businesses

## 1. Key definitions
- **SDE / Cash flow** (BizBuySell "Cash Flow"): profit + owner's salary + owner perks + interest + D&A + one-time items. It assumes the owner works the business.
- **EBITDA**: profit before interest, taxes, D&A, AFTER paying a manager market salary. Bigger businesses (> ~$1M cash flow) are priced on EBITDA.
- **Multiple** = asking price ÷ SDE (or ÷ EBITDA; say which). Main street businesses commonly trade around 2–3.5× SDE; benchmark by industry with the latest **BizBuySell Insight Report** and your own `listings.json` medians — always cite the source and date, never a remembered number.

## 2. The R math (compute for every candidate; show your assumptions)
1. **Manager-adjusted cash flow** = SDE − market salary for a general manager in that city/industry (estimate, label it; e.g., $55–80k + 20% burden, adjust by industry/location).
2. **SBA 7(a) structure (default)**: 10% down from R, 90% loan (seller note can cover part), 10-year term for business-only deals (up to 25 years if real estate is most of the price). Rate: look up the current SBA maximum / typical rate (prime + spread) at least every Monday and note it in KNOWLEDGE.md with date; until verified, label the rate "estimate".
3. **Annual debt service** = 12 × monthly payment (amortizing).
4. **DSCR** = manager-adjusted cash flow ÷ annual debt service. SBA lenders typically want ≥ 1.25; R's target ≥ 1.5.
5. **Cash-on-cash** = (manager-adjusted cash flow − debt service) ÷ R's cash in (down payment + closing/working capital, estimate 3–5% of price).
6. **Payback (years)** = R's cash in ÷ yearly free cash after debt service.
7. **Price/revenue** and **cash-flow margin** = SDE ÷ revenue — sanity check against industry norms.

## 3. Screens (a deal must pass all)
- Cash flow disclosed and > $0. Asking price disclosed (or "not disclosed" only for jewels with a strong reason).
- Multiple ≤ industry benchmark + 0.5× (unless a jewel), DSCR ≥ 1.5 with a manager, or ≥ 1.25 if R would be hands-on (say so).
- Years established ≥ 3 (or a franchise with strong unit economics).
- Red flags kill or downgrade: cash-heavy with "unreported income", declining revenue, single customer > 30% of revenue, lease ending < 3 years without renewal option, licenses that can't transfer, owner is the product (chef, doctor, stylist) with no succession, vague financials, "priced to sell" with no numbers, MLM/trading/"business opportunity" packages, repeated relists.
- Watch duplicates: same business listed by several brokers or on several sites.

## 4. Devil's advocate (mandatory)
Spawn a subagent "The Devil's Advocate" with your picks and the listing pages. For each: `bear` (strongest reason it's priced this way or could fail), `risk` 1–5, `verify` (the 1–3 diligence items before an LOI: e.g., "3 years tax returns vs. P&L", "bank statements", "lease terms & assignment", "customer concentration", "franchise transfer fee and royalties"). Drop risk-5 deals.

## 5. Jewels (like The Broker's Filé Mignon)
Businesses that are **strategic or rare**, not just cheap: real estate included, recurring/subscription revenue, protected license or territory, iconic location, strong brand with long history, fits R's world (agri-food, dairy, logistics/freight — his day job, Latin-American market in FL/NJ, export to Central America). Up to 2 per day; explain the edge.

## 6. Learn
- Track `listings.json` over time → real days on market, price cuts, and which kinds sell fast.
- R's ratings → "What R likes / dislikes" in KNOWLEDGE.md.
- Every Sunday write a short "market read" for FL and NJ in KNOWLEDGE.md (median multiple, hot industries, inventory change).
