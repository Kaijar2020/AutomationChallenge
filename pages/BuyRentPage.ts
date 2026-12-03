import {expect, Page, Locator} from "@playwright/test";
import {BasePage} from "./BasePage";
import {BrowseProductsPage} from "./BrowseProductsPage";
import {LoginPage} from "./LoginPage";

export class BuyRentPage extends BasePage {

    private productDetailsHeading:Locator;
    private detailStatus:Locator;
    private rentHistory:Locator;
    private buyButton:Locator;
    private rentButton:Locator;
    private modal:Locator;
    private modalMessage:Locator;
    private cancelButton:Locator;
    private confirmBuyButton:Locator;
    private confirmRentButton:Locator;
    private startDateInput:Locator;
    private endDateInput:Locator;
    private historyLink:Locator;
    private toast:Locator;

    constructor(page:Page){
        super(page);
        this.productDetailsHeading = page.getByRole('heading', {name: 'PRODUCT DETAILS'});
        this.detailStatus = page.getByText(/^Status:/);
        this.rentHistory = page.getByText(/^Rent history:/);
        this.buyButton = page.getByRole('button', {name: 'Buy', exact: true});
        this.rentButton = page.getByRole('button', {name: 'Rent', exact: true});
        this.modal = page.locator('.ui.modal');
        this.modalMessage = this.modal.locator('.description');
        this.cancelButton = this.modal.getByRole('button', {name: 'Cancel'});
        this.confirmBuyButton = this.modal.getByRole('button', {name: 'Yes!'});
        this.confirmRentButton = this.modal.getByRole('button', {name: 'Book rent'});
        this.startDateInput = this.modal.locator('input[name="start_date"]');
        this.endDateInput = this.modal.locator('input[name="end_date"]');
        this.historyLink = page.getByText('Bought/Sold/Borrowed/Lent List', {exact: true});
        this.toast = page.locator('.Toastify__toast');
    }

    static dateFromToday(daysFromToday: number): string {
        const date = new Date();
        date.setDate(date.getDate() + daysFromToday);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    static async openLoggedIn(
        page: Page,
        baseUrl: string,
        email: string,
        password: string,
        protectedPattern: RegExp
    ): Promise<BuyRentPage> {
        const loginPage = new LoginPage(page);
        await loginPage.loginAs(baseUrl, email, password, protectedPattern);
        return new BuyRentPage(page);
    }

    static async openFromBrowse(
        page: Page,
        baseUrl: string,
        email: string,
        password: string,
        protectedPattern: RegExp,
        title: string
    ): Promise<{browsePage: BrowseProductsPage; buyRentPage: BuyRentPage}> {
        const loginPage = new LoginPage(page);
        await loginPage.loginAs(baseUrl, email, password, protectedPattern);
        const browsePage = new BrowseProductsPage(page);
        const buyRentPage = new BuyRentPage(page);
        await browsePage.open();
        await browsePage.openProduct(title);
        await expect(buyRentPage.getProductDetailsHeading()).toBeVisible();
        return {browsePage, buyRentPage};
    }

    getProductDetailsHeading(): Locator {
        return this.productDetailsHeading;
    }

    getDetailStatus(): Locator {
        return this.detailStatus;
    }

    getRentHistory(): Locator {
        return this.rentHistory;
    }

    getBuyButton(): Locator {
        return this.buyButton;
    }

    getRentButton(): Locator {
        return this.rentButton;
    }

    getModal(): Locator {
        return this.modal;
    }

    getModalMessage(): Locator {
        return this.modalMessage;
    }

    getCancelButton(): Locator {
        return this.cancelButton;
    }

    getConfirmBuyButton(): Locator {
        return this.confirmBuyButton;
    }

    getConfirmRentButton(): Locator {
        return this.confirmRentButton;
    }

    getStartDateInput(): Locator {
        return this.startDateInput;
    }

    getEndDateInput(): Locator {
        return this.endDateInput;
    }

    getToast(): Locator {
        return this.toast;
    }

    async openBuyModal() {
        await this.buyButton.click();
    }

    async cancelBuy() {
        await this.cancelButton.click();
    }

    async confirmBuy() {
        await this.confirmBuyButton.click();
    }

    async openRentModal() {
        await this.rentButton.click();
    }

    async fillRentDates(startDate: string, endDate: string) {
        await this.startDateInput.fill(startDate);
        await this.endDateInput.fill(endDate);
    }

    async confirmRent() {
        await this.confirmRentButton.click();
    }

    async cancelRent() {
        await this.cancelButton.click();
    }

    async openHistory() {
        await this.historyLink.click();
    }

}
