import { expect, test } from '@playwright/test';
import { BrowseProductsPage } from '../pages/BrowseProductsPage';
import { ProductPage, type ProductFormData } from '../pages/ProductPage';
import testdata from '../utils/testdata.json';

const {
  baseUrl,
  browseAfterClearCount,
  browseBuyRange,
  browseCategoryFilter,
  browseCategoryFilterExpectedTitle,
  browseExpectedCount,
  browseRentRange,
  browseSearchTitle,
  browseSeedTitles,
  categories,
  clearableRequiredProductFields,
  deleteBlockedMessage,
  deleteConfirmationMessage,
  deleteProductTitles,
  detailProduct,
  doubleClickProductTitle,
  duplicateProductTitle,
  expectedMyProductCount,
  invalidPurchasePrices,
  loadMoreTimeoutMessage,
  longProductDescription,
  longProductTitle,
  multiSelectCategories,
  myProductsSeedTitles,
  negativeRentPrice,
  nonNumericPrices,
  productAddedMessage,
  productCardOccurrencesPerProduct,
  productTestTitles,
  rentedHistory,
  requiredProductFields,
  scriptMarker,
  seedUserProducts,
  soldProductState,
  specialProductText,
  updatedProduct,
  updatedSecondProductTitle,
  validEmail,
  validPassword,
  validProduct,
  validPurchasePrices,
} = testdata;

const addProductPathPattern = new RegExp(testdata.addProductPathPattern);
const editProductPathPattern = new RegExp(testdata.editProductPathPattern);
const productDetailsPathPattern = new RegExp(testdata.productDetailsPathPattern);
const protectedPagePattern = new RegExp(testdata.protectedPagePattern);
const protectedPattern = protectedPagePattern;
const [firstSeedProduct, secondSeedProduct] = seedUserProducts;
const updatedSecondProduct: ProductFormData = {...secondSeedProduct, title: updatedSecondProductTitle};

test('TC-PRD-01 create a product with valid data', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, { title: productTestTitles.valid });

  await productPage.createProduct(product);

  await productPage.expectSaved(protectedPattern, productAddedMessage, product.title);
  await productPage.expectProductCard(product.title, [
    `Categories: ${validProduct.categories.join(', ')}`,
    `Price: $${validProduct.purchasePrice}`,
    `Rent: $${validProduct.rentPrice} ${validProduct.rentDuration.toLowerCase()}`,
    product.description,
  ]);
});

for (const category of categories) {
  test(`TC-PRD-02 create a product in category: ${category}`, async ({ page }) => {
    const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
    const product = ProductPage.productWith(validProduct, { title: `${productTestTitles.categoryPrefix} ${category}`, categories: [category] });

    await productPage.createProduct(product);

    await productPage.expectSaved(protectedPattern, productAddedMessage, product.title);
    await productPage.expectProductCard(product.title, [`Categories: ${category}`]);
  });
}

test('TC-PRD-03 save multiple selected categories', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, { title: productTestTitles.multiCategory, categories: multiSelectCategories });

  await productPage.createProduct(product);

  await productPage.expectSaved(protectedPattern, productAddedMessage, product.title);
  await productPage.expectProductCard(product.title, [`Categories: ${multiSelectCategories.join(', ')}`]);
});

test('TC-PRD-04 empty form shows a required message on every field', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.openAddProductForm();
  await productPage.submitProduct();

  for (const field of requiredProductFields) {
    await expect(productPage.getFieldError(field), `${field} error`).toBeVisible();
  }
  await productPage.expectStillOnForm(addProductPathPattern);
});

for (const field of requiredProductFields) {
  test(`TC-PRD-04 omitting ${field} is rejected`, async ({ page }) => {
    const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
    let overrides: Partial<ProductFormData> = { title: `${productTestTitles.omittedFieldPrefix} ${field} ${productTestTitles.omittedFieldSuffix}` };

    if (field === 'categories') overrides.categories = [];
    if (field === 'description') overrides.description = '';
    if (field === 'purchase_price') overrides.purchasePrice = '';
    if (field === 'rent_price') overrides.rentPrice = '';
    if (field === 'rent_duration_type') overrides.rentDuration = '';
    if (field === 'title') overrides.title = '';

    await productPage.createProduct(ProductPage.productWith(validProduct, overrides));

    await expect(productPage.getFieldError(field)).toBeVisible();
    await productPage.expectStillOnForm(addProductPathPattern);
  });
}

for (const price of invalidPurchasePrices) {
  test(`TC-PRD-05 purchase price ${price} is rejected`, async ({ page }) => {
    const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
    const product = ProductPage.productWith(validProduct, { title: `${productTestTitles.invalidPricePrefix} ${price}`, purchasePrice: price });

    await productPage.createProduct(product);

    await expect(productPage.getFieldError('purchase_price')).toBeVisible();
    await productPage.expectStillOnForm(addProductPathPattern);
  });
}

for (const price of validPurchasePrices) {
  test(`TC-PRD-05 purchase price ${price} is accepted`, async ({ page }) => {
    const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
    const product = ProductPage.productWith(validProduct, { title: `${productTestTitles.validPricePrefix} ${price}`, purchasePrice: price });

    await productPage.createProduct(product);

    await productPage.expectSaved(protectedPattern, productAddedMessage, product.title);
    await productPage.expectProductCard(product.title, [`Price: $${price}`]);
  });
}

for (const price of nonNumericPrices) {
  test(`TC-PRD-06 non-numeric price ${price} is rejected`, async ({ page }) => {
    const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
    const product = ProductPage.productWith(validProduct, { title: `${productTestTitles.nonNumericPricePrefix} ${price}`, purchasePrice: price });

    await productPage.createProduct(product);

    await expect(productPage.getFieldError('purchase_price')).toBeVisible();
    await productPage.expectStillOnForm(addProductPathPattern);
  });
}

test('TC-PRD-07 rent price without period is rejected', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, { title: productTestTitles.rentPriceWithoutPeriod, rentDuration: '' });

  await productPage.createProduct(product);

  await expect(productPage.getFieldError('rent_duration_type')).toBeVisible();
  await productPage.expectStillOnForm(addProductPathPattern);
});

test('TC-PRD-07 period without rent price is rejected', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, { title: productTestTitles.periodWithoutRentPrice, rentPrice: '' });

  await productPage.createProduct(product);

  await expect(productPage.getFieldError('rent_price')).toBeVisible();
  await productPage.expectStillOnForm(addProductPathPattern);
});

test('TC-PRD-07 negative rent price is rejected', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, { title: productTestTitles.negativeRentPrice, rentPrice: negativeRentPrice });

  await productPage.createProduct(product);

  await expect(productPage.getFieldError('rent_price')).toBeVisible();
  await productPage.expectStillOnForm(addProductPathPattern);
});

test('TC-PRD-08 very long title and description are handled without layout break', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, {
    title: ProductPage.repeatText(longProductTitle),
    description: ProductPage.repeatText(longProductDescription),
  });

  await productPage.createProduct(product);

  await productPage.expectSaved(protectedPattern, productAddedMessage, product.title);
  await productPage.expectProductCard(product.title, [ProductPage.repeatText(longProductTitle), ProductPage.repeatText(longProductDescription)]);
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
});

test('TC-PRD-09 special characters and script tags are saved as plain text', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const dialogs: string[] = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  const product = ProductPage.productWith(validProduct, {
    title: specialProductText,
    description: specialProductText,
  });

  await productPage.createProduct(product);

  await productPage.expectSaved(protectedPattern, productAddedMessage, product.title);
  await productPage.expectProductCard(product.title, [specialProductText]);
  expect(dialogs).toEqual([]);
  const injectedScripts = await page.locator('script').evaluateAll(
    (nodes, marker) => nodes.filter((node) => node.textContent?.includes(marker)).length,
    scriptMarker
  );
  expect(injectedScripts).toBe(0);
});

test('TC-PRD-10 duplicate title creates and displays both products', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, { title: duplicateProductTitle });

  await productPage.createProduct(product);
  await productPage.createProduct(product);

  await expect(page).toHaveURL(protectedPattern);
  await expect(productPage.getProductCard(product.title)).toHaveCount(productCardOccurrencesPerProduct * 2);
});

test('TC-PRD-11 double click on Submit creates only one product', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const product = ProductPage.productWith(validProduct, { title: doubleClickProductTitle });

  await productPage.openAddProductForm();
  await productPage.fillProductForm(product);
  await productPage.getSubmitProductButton().dblclick();
  await page.getByText('My Products', { exact: true }).click();

  await expect(productPage.getProductCard(product.title)).toHaveCount(productCardOccurrencesPerProduct);
});

test('TC-PRD-12 My Products lists only my products', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await expect.soft(productPage.getProductCards()).toHaveCount(expectedMyProductCount);
  for (const title of myProductsSeedTitles) {
    await expect.soft(productPage.getProductCard(title)).toHaveCount(1);
  }
  await expect.soft(productPage.getProductCard(detailProduct.title)).toHaveCount(0);
});

test('TC-PRD-13 product details page shows the saved product data', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await page.getByText('Browse Products', { exact: true }).click();
  await productPage.openProductDetails(detailProduct.title);

  await expect(page).toHaveURL(productDetailsPathPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await expect(productPage.getDetailTitle()).toHaveText(detailProduct.title);
  await expect(productPage.getDetailCategories()).toContainText(detailProduct.categories.join(', '));
  await expect(productPage.getDetailPrice()).toContainText(`Purchase Price: $${detailProduct.purchasePrice}`);
  await expect(productPage.getDetailPrice()).toContainText(`Rent Price: $${detailProduct.rentPrice} ${detailProduct.rentDuration}`);
  await expect(productPage.getDetailDescription()).toHaveText(detailProduct.description);
  await expect(productPage.getDetailViews()).toHaveText(`Views: ${detailProduct.views}`);
});

test('TC-PRD-14 product opened by valid direct URL loads', async ({ page }) => {
  const productPage = new ProductPage(page);

  await page.goto(productPage.urlFrom(baseUrl, detailProduct.detailUrlPath));

  await expect(page).toHaveURL(productPage.urlFrom(baseUrl, detailProduct.detailUrlPath));
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await expect(productPage.getDetailTitle()).toHaveText(detailProduct.title);
});

test('TC-PRD-15 product opened by invalid direct URL shows not found', async ({ page }) => {
  const productPage = new ProductPage(page);

  await page.goto(productPage.urlFrom(baseUrl, detailProduct.invalidDetailUrlPath));

  await expect(page).toHaveURL(productPage.urlFrom(baseUrl, detailProduct.invalidDetailUrlPath));
  await expect(productPage.getToast()).toContainText(detailProduct.notFoundMessage);
  await expect(page.locator('body')).not.toContainText('404');
});

// Update product test cases begin

test('TC-PRD-16 edit every field and changes persist in My Products, browse list and details', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.openEditProduct(firstSeedProduct.title);
  await expect(productPage.getEditProductHeading()).toBeVisible();
  await productPage.fillEditForm(updatedProduct);
  await productPage.getUpdateProductButton().click();

  await page.getByText('My Products', { exact: true }).click();
  const cardText = [
    `Categories: ${updatedProduct.categories.join(', ')}`,
    `Price: $${updatedProduct.purchasePrice}`,
    `Rent: $${updatedProduct.rentPrice} ${updatedProduct.rentDuration.toLowerCase()}`,
    updatedProduct.description,
  ];
  await productPage.expectProductCard(updatedProduct.title, cardText);
  await expect(productPage.getProductCardByExactTitle(updatedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);

  await page.getByText('Browse Products', { exact: true }).click();
  await productPage.expectProductCard(updatedProduct.title, cardText);

  await productPage.openProductDetails(updatedProduct.title);
  await expect(page).toHaveURL(productDetailsPathPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await productPage.expectProductDetails(updatedProduct);
});

test('TC-PRD-17 edit page pre-fills all saved values', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.openEditProduct(firstSeedProduct.title);

  await productPage.expectStillOnEdit(editProductPathPattern);
  await expect(productPage.getProductTitleInput()).toHaveValue(firstSeedProduct.title);
  for (const category of firstSeedProduct.categories) {
    await expect(productPage.getCategoriesDropdown()).toContainText(category);
  }
  await expect(productPage.getDescriptionInput()).toHaveValue(firstSeedProduct.description);
  await expect(productPage.getPurchasePriceInput()).toHaveValue(firstSeedProduct.purchasePrice);
  await expect(productPage.getRentPriceInput()).toHaveValue(firstSeedProduct.rentPrice);
  await expect(productPage.getRentDurationDropdown()).toContainText(firstSeedProduct.rentDuration);
});

test('TC-PRD-18 edit saves to the right product only', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.openEditProduct(secondSeedProduct.title);
  await expect(productPage.getProductTitleInput()).toHaveValue(secondSeedProduct.title);
  await productPage.fillEditForm(updatedSecondProduct);
  await productPage.getUpdateProductButton().click();

  await page.getByText('My Products', { exact: true }).click();
  await expect(productPage.getProductCardByExactTitle(updatedSecondProductTitle)).toHaveCount(productCardOccurrencesPerProduct);
  await expect(productPage.getProductCardByExactTitle(secondSeedProduct.title)).toHaveCount(0);
  await productPage.expectProductCard(firstSeedProduct.title, [
    `Categories: ${firstSeedProduct.categories.join(', ')}`,
    `Price: $${firstSeedProduct.purchasePrice}`,
    `Rent: $${firstSeedProduct.rentPrice} ${firstSeedProduct.rentDuration.toLowerCase()}`,
    firstSeedProduct.description,
  ]);
});

test('TC-PRD-19 edit applies the same required-field validation as create', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  for (const field of clearableRequiredProductFields) {
    await page.getByText('My Products', { exact: true }).click();
    await productPage.openEditProduct(firstSeedProduct.title);
    await productPage.clearProductField(field);
    await productPage.getUpdateProductButton().click();

    await expect.soft(productPage.getFieldError(field), `${field} error`).toBeVisible();
    await expect.soft(page).toHaveURL(editProductPathPattern);
    await expect.soft(productPage.getEditProductHeading()).toBeVisible();
  }
});

test('TC-PRD-20 edit rejects zero and negative prices like create', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  for (const price of invalidPurchasePrices) {
    await page.getByText('My Products', { exact: true }).click();
    await productPage.openEditProduct(firstSeedProduct.title);
    await productPage.getPurchasePriceInput().fill(price);
    await productPage.getUpdateProductButton().click();

    await expect(productPage.getFieldError('purchase_price'), `purchase price ${price} error`).toBeVisible();
    await productPage.expectStillOnEdit(editProductPathPattern);
  }

  for (const price of invalidPurchasePrices) {
    await page.getByText('My Products', { exact: true }).click();
    await productPage.openEditProduct(firstSeedProduct.title);
    await productPage.getRentPriceInput().fill(price);
    await productPage.getUpdateProductButton().click();

    await expect(productPage.getFieldError('rent_price'), `rent price ${price} error`).toBeVisible();
    await productPage.expectStillOnEdit(editProductPathPattern);
  }
});

test('TC-PRD-21 cancelling an edit leaves the saved values unchanged', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.openEditProduct(firstSeedProduct.title);
  await productPage.getProductTitleInput().fill(productTestTitles.cancelledEdit);
  await page.getByText('My Products', { exact: true }).click();

  await expect(productPage.getProductCard(productTestTitles.cancelledEdit)).toHaveCount(0);
  await productPage.expectProductCard(firstSeedProduct.title, [
    firstSeedProduct.title,
    `Categories: ${firstSeedProduct.categories.join(', ')}`,
    `Price: $${firstSeedProduct.purchasePrice}`,
    `Rent: $${firstSeedProduct.rentPrice} ${firstSeedProduct.rentDuration.toLowerCase()}`,
    firstSeedProduct.description,
  ]);
});

test('TC-PRD-22 delete confirmation removes the product from My Products and Browse Products', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await page.getByText('Browse Products', { exact: true }).click();
  await expect.soft(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(1);
  await page.getByText('My Products', { exact: true }).click();

  await productPage.openDeleteConfirmation(firstSeedProduct.title);
  await expect(productPage.getDeleteModal()).toBeVisible();
  await expect(productPage.getDeleteConfirmationMessage()).toHaveText(deleteConfirmationMessage);
  await productPage.confirmDelete();

  await expect(productPage.getDeleteModal()).toBeHidden();
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);
  await page.getByText('Browse Products', { exact: true }).click();
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);
});

test('TC-PRD-23 cancelling delete keeps the product', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.openDeleteConfirmation(firstSeedProduct.title);
  await expect(productPage.getDeleteModal()).toBeVisible();
  await productPage.cancelDelete();

  await expect(productPage.getDeleteModal()).toBeHidden();
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
});

test('TC-PRD-24 deleting the middle product removes only that product', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const [firstExtraTitle, middleTitle, lastExtraTitle] = deleteProductTitles;

  for (const title of deleteProductTitles) {
    await productPage.createProduct(ProductPage.productWith(validProduct, { title }));
  }

  await page.getByText('My Products', { exact: true }).click();
  await productPage.deleteProduct(middleTitle);

  await expect(productPage.getProductCardByExactTitle(middleTitle)).toHaveCount(0);
  for (const title of [firstExtraTitle, lastExtraTitle, firstSeedProduct.title, secondSeedProduct.title]) {
    await expect(productPage.getProductCardByExactTitle(title)).toHaveCount(productCardOccurrencesPerProduct);
  }
});

test('TC-PRD-25 deleted product old URL shows not found', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.deleteProduct(firstSeedProduct.title);
  await productPage.navigateWithinApp(firstSeedProduct.detailUrlPath);

  await expect(page).toHaveURL(protectedPattern);
  await expect(productPage.getToast()).toContainText(detailProduct.notFoundMessage);
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);
});

test('TC-PRD-26 deleting a sold product is blocked', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.patchUserProducts([{id: firstSeedProduct.id, data: soldProductState}], baseUrl, protectedPattern);
  await productPage.deleteProduct(firstSeedProduct.title);

  await expect.soft(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
  await expect.soft(productPage.getToast()).toContainText(deleteBlockedMessage);
});

test('TC-PRD-27 deleting a rented product is blocked', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await productPage.patchUserProducts([{id: secondSeedProduct.id, data: {rent_history: rentedHistory}}], baseUrl, protectedPattern);
  await productPage.deleteProduct(secondSeedProduct.title);

  await expect.soft(productPage.getProductCardByExactTitle(secondSeedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
  await expect.soft(productPage.getToast()).toContainText(deleteBlockedMessage);
});

test('TC-PRD-28 browse page lists the seeded products', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await expect(browsePage.getProductCards()).toHaveCount(browseExpectedCount);
  expect(await browsePage.getProductTitles()).toEqual(browseSeedTitles);
});

test('TC-PRD-29 search filters products by title', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.searchByTitle(browseSearchTitle);

  await expect(browsePage.getProductCards()).toHaveCount(1);
  await expect(browsePage.getProductCardByExactTitle(browseSearchTitle)).toBeVisible();
});

test('TC-PRD-30 category filter shows only matching products', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.filterByCategory(browseCategoryFilter);

  await expect(browsePage.getProductCards()).toHaveCount(1);
  await expect(browsePage.getProductCardByExactTitle(browseCategoryFilterExpectedTitle)).toBeVisible();
});

test('TC-PRD-31 buy price filter shows only products in range', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.setBuyRange(browseBuyRange.min, browseBuyRange.max);
  await browsePage.applyFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseBuyRange.expectedTitles.length);
  for (const title of browseBuyRange.expectedTitles) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('TC-PRD-32 rent filter and duration show only matching products', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.setRentRange(browseRentRange.min, browseRentRange.max, browseRentRange.duration);
  await browsePage.applyFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseRentRange.expectedTitles.length);
  for (const title of browseRentRange.expectedTitles) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('TC-PRD-33 clearing filters restores all products', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.filterByCategory(browseCategoryFilter);
  await expect(browsePage.getProductCards()).toHaveCount(1);

  await browsePage.clearFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseAfterClearCount);
  for (const title of browseSeedTitles) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('TC-PRD-34 load more reports timeout and adds no products', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const initialCount = await browsePage.getProductCards().count();

  await browsePage.loadMore();

  await expect(browsePage.getToast()).toHaveText(loadMoreTimeoutMessage, {timeout: 10000});
  expect(await browsePage.getProductCards().count()).toBe(initialCount);
});

test('TC-PRD-35 opening details increments the browse view count', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const productPage = new ProductPage(page);
  const title = detailProduct.title;
  const viewsBefore = await browsePage.getViewCount(title);

  await browsePage.openProduct(title);

  await expect(page).toHaveURL(productDetailsPathPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await browsePage.open();
  expect(await browsePage.getViewCount(title)).toBe(viewsBefore + 1);
});
