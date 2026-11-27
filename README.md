# AutomationChallenge

End-to-end UI tests for the TeeBay buggy default app, written with Playwright + TypeScript.

## Test scenarios covered

| Area | Test file | Coverage |
| --- | --- | --- |
| Login / session | `tests/loginpage.spec.ts` | Valid login, wrong password, unregistered email, required fields, invalid email formats, masked password, whitespace/injection inputs, logout and browser-back protection. |
| Products | `tests/product.spect.ts` | Create/edit/delete products, required-field and price validation, multiple categories, long/special text, duplicates, double submit, direct detail URLs, persistence across My Products, Browse and details. |
| Browse / details | `tests/browseproduct.spec.ts` | Seeded products, view-count behavior, title search, category filters, combined filters, clear filters, graceful handling of missing pagination/sorting, data consistency between pages. |
| Buy | `tests/buy.spec.ts` | Buying another user's product, sold status, buyer/seller history, cancelling confirmation, hiding buy/rent actions for own and sold products. |
| Rent | `tests/rent.spec.ts` | Booking with valid future dates, borrowed/lent history, past dates, reversed dates, missing dates, overlapping rentals, cancelling confirmation, hiding rent action for own products. |

Test data (base URL, test account, expected messages and seeded products) lives in `utils/testdata.json`. Page objects are in `pages/`.

## Requirements

- Node.js 20 or newer (verified with Node 22) and npm
- Internet access to the application URL configured in `utils/testdata.json`
- Chromium browser installed by Playwright

## Setup on a new machine

```bash
git clone https://github.com/Kaijar2020/AutomationChallenge.git
cd AutomationChallenge
npm ci
npx playwright install chromium
```

On Linux, system browser dependencies may also be needed:

```bash
npx playwright install-deps chromium
```


## Run the tests

```bash
npx playwright test
npx playwright test --headed
```

Useful variants:

```bash
npx playwright test tests/loginpage.spec.ts
npx playwright test --grep "TC-BUY"
npx playwright test --project=chromium
```

Results are printed in the terminal. To generate and open the HTML report:

```bash
npx playwright test --reporter=html
npx playwright show-report
```

