import {expect, Page, Locator} from "@playwright/test";
import {BasePage} from "./BasePage";
import {LoginPage} from "./LoginPage";

export class BrowseProductsPage extends BasePage {

    private searchHeading:Locator;
    private titleInput:Locator;
    private categoryDropdown:Locator;
    private buyFilterCheckbox:Locator;
    private buyFilterLabel:Locator;
    private rentFilterCheckbox:Locator;
    private rentFilterLabel:Locator;
    private minBuyRangeInput:Locator;
    private maxBuyRangeInput:Locator;
    private minRentRangeInput:Locator;
    private maxRentRangeInput:Locator;
    private rentDurationDropdown:Locator;
    private filterButton:Locator;
    private clearButton:Locator;
    private productCards:Locator;
    private noProductsMessage:Locator;
    private loadMoreButton:Locator;
    private toast:Locator;

    constructor(page:Page){
        super(page);
        this.searchHeading = page.getByRole('heading', {name: 'SEARCH'});
        this.titleInput = page.locator('input[name="title"]');
        this.categoryDropdown = page.locator('[name="category"][role="listbox"]');
        this.buyFilterCheckbox = page.locator('input[name="is_buy_filter_turned_on"]');
        this.buyFilterLabel = page.getByText('Buy Filters', {exact: true});
        this.rentFilterCheckbox = page.locator('input[name="is_rent_filter_turned_on"]');
        this.rentFilterLabel = page.getByText('Rent Filters', {exact: true});
        this.minBuyRangeInput = page.locator('input[name="min_buy_range"]');
        this.maxBuyRangeInput = page.locator('input[name="max_buy_range"]');
        this.minRentRangeInput = page.locator('input[name="min_rent_range"]');
        this.maxRentRangeInput = page.locator('input[name="max_rent_range"]');
        this.rentDurationDropdown = page.locator('[name="rent_duration_type"][role="listbox"]').last();
        this.filterButton = page.getByRole('button', {name: 'Filter'});
        this.clearButton = page.getByRole('button', {name: 'Clear'});
        this.productCards = page.locator('.ui.container').filter({has: page.getByText(/^Categories:/)});
        this.noProductsMessage = page.getByText('No products to display');
        this.loadMoreButton = page.getByRole('button', {name: 'Load More'});
        this.toast = page.locator('.Toastify__toast');
    }

    static async openLoggedIn(
        page: Page,
        baseUrl: string,
        email: string,
        password: string,
        protectedPattern: RegExp
    ): Promise<BrowseProductsPage> {
        const loginPage = new LoginPage(page);
        await loginPage.loginAs(baseUrl, email, password, protectedPattern);
        const browsePage = new BrowseProductsPage(page);
        await browsePage.open();
        await expect(browsePage.getSearchHeading()).toBeVisible();
        return browsePage;
    }

    getSearchHeading(): Locator {
        return this.searchHeading;
    }

    getTitleInput(): Locator {
        return this.titleInput;
    }

    getCategoryDropdown(): Locator {
        return this.categoryDropdown;
    }

    getCategoryOption(category: string): Locator {
        return this.categoryDropdown.getByRole('option', {name: category, exact: true});
    }

    getBuyFilterCheckbox(): Locator {
        return this.buyFilterCheckbox;
    }

    getRentFilterCheckbox(): Locator {
        return this.rentFilterCheckbox;
    }

    getMinBuyRangeInput(): Locator {
        return this.minBuyRangeInput;
    }

    getMaxBuyRangeInput(): Locator {
        return this.maxBuyRangeInput;
    }

    getMinRentRangeInput(): Locator {
        return this.minRentRangeInput;
    }

    getMaxRentRangeInput(): Locator {
        return this.maxRentRangeInput;
    }

    getRentDurationDropdown(): Locator {
        return this.rentDurationDropdown;
    }

    getRentDurationOption(duration: string): Locator {
        return this.rentDurationDropdown.getByRole('option', {name: duration, exact: true});
    }

    getFilterButton(): Locator {
        return this.filterButton;
    }

    getClearButton(): Locator {
        return this.clearButton;
    }

    getProductCards(): Locator {
        return this.productCards;
    }

    getProductCardByExactTitle(title: string): Locator {
        return this.productCards.filter({has: this.page.getByText(title, {exact: true})});
    }

    getNoProductsMessage(): Locator {
        return this.noProductsMessage;
    }

    getLoadMoreButton(): Locator {
        return this.loadMoreButton;
    }

    getToast(): Locator {
        return this.toast;
    }

    async open() {
        await this.page.getByText('Browse Products', {exact: true}).click();
    }

    async getProductTitles(): Promise<string[]> {
        return this.productCards.evaluateAll((nodes) => nodes.map((node) => node.firstElementChild?.firstElementChild?.textContent?.trim() ?? ''));
    }

    async getViewCount(title: string): Promise<number> {
        return BasePage.parseViews(await this.getProductCardByExactTitle(title).first().innerText());
    }

    async getViewsFromCard(card: Locator): Promise<number> {
        return BasePage.parseViews(await card.innerText());
    }

    async expectOnlyTitles(expectedTitles: string[]) {
        await expect(this.productCards).toHaveCount(expectedTitles.length);
        for (const title of expectedTitles) {
            await expect(this.getProductCardByExactTitle(title)).toBeVisible();
        }
    }

    async selectCategory(category: string) {
        await this.categoryDropdown.click();
        await this.getCategoryOption(category).click();
        await this.page.keyboard.press('Escape');
    }

    async setBuyFilter(checked: boolean) {
        if (await this.buyFilterCheckbox.isChecked() !== checked) {
            await this.buyFilterLabel.click();
        }
    }

    async setRentFilter(checked: boolean) {
        if (await this.rentFilterCheckbox.isChecked() !== checked) {
            await this.rentFilterLabel.click();
        }
    }

    async setBuyRange(min: string, max: string) {
        await this.setBuyFilter(true);
        await this.minBuyRangeInput.fill(min);
        await this.maxBuyRangeInput.fill(max);
    }

    async setRentRange(min: string, max: string, duration?: string) {
        await this.setRentFilter(true);
        await this.minRentRangeInput.fill(min);
        await this.maxRentRangeInput.fill(max);
        if (duration) {
            await this.selectRentDuration(duration);
        }
    }

    async selectRentDuration(duration: string) {
        await this.rentDurationDropdown.click();
        await this.getRentDurationOption(duration).click();
        await this.page.keyboard.press('Escape');
    }

    async applyFilters() {
        await this.filterButton.click();
    }

    async clearFilters() {
        await this.clearButton.click();
    }

    async searchByTitle(title: string) {
        await this.titleInput.fill(title);
        await this.applyFilters();
    }

    async filterByCategory(category: string) {
        await this.selectCategory(category);
        await this.applyFilters();
    }

    async loadMore() {
        await this.loadMoreButton.click();
    }

    async openProduct(title: string) {
        await this.getProductCardByExactTitle(title).first().getByText(title, {exact: true}).click();
    }

}
