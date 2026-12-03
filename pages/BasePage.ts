import {Page} from "@playwright/test";

export class BasePage {

    protected page:Page;

    constructor(page:Page){
        this.page = page;
    }

    static parseViews(text: string): number {
        const labeledMatch = text.match(/views?:\s*([\d,]+)/i) ?? text.match(/([\d,]+)\s+views?/i);
        if (!labeledMatch) {
            throw new Error(`View count not found in: ${text}`);
        }
        return Number(labeledMatch[1].replace(/,/g, ''));
    }

    urlFrom(baseUrl: string, urlPath: string) {
        return `${new URL(baseUrl).origin}${urlPath}`;
    }

    async navigateWithinApp(urlPath: string) {
        await this.page.evaluate((path) => {
            window.history.pushState({}, '', path);
            window.dispatchEvent(new PopStateEvent('popstate'));
        }, urlPath);
    }

}
