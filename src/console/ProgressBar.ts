export class ProgressBar {
    private current = 0;
    private total: number;
    private isTTY: boolean;

    constructor(total: number, isTTY: boolean) {
        this.total = total;
        this.isTTY = isTTY;
    }

    advance(n = 1): void {
        this.current = Math.min(this.current + n, this.total);
        this.render();
    }

    finish(): void {
        this.current = this.total;
        this.render();
        if (this.isTTY) process.stdout.write("\n");
    }

    private render(): void {
        if (!this.isTTY) return;
        const pct = this.total > 0 ? this.current / this.total : 1;
        const width = 30;
        const filled = Math.round(width * pct);
        const bar =
            "█".repeat(filled) + "░".repeat(Math.max(0, width - filled));
        process.stdout.write(`\r  [${bar}] ${Math.round(pct * 100)}%`);
    }
}
