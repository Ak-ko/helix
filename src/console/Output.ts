import { StyledWriter } from "./StyledWriter.js";
import { PromptHandler } from "./PromptHandler.js";
import { ProgressBar } from "./ProgressBar.js";

export { ProgressBar } from "./ProgressBar.js";

export class Output {
    private writer: StyledWriter;
    private prompts: PromptHandler;
    private isTTY: boolean;

    constructor() {
        this.isTTY = process.stdout.isTTY ?? false;
        this.writer = new StyledWriter(this.isTTY);
        this.prompts = new PromptHandler(this.isTTY);
    }

    close(): void {
        this.prompts.close();
    }

    line(msg = ""): void {
        this.writer.line(msg);
    }

    newLine(count = 1): void {
        this.writer.newLine(count);
    }

    info(msg: string): void {
        this.writer.info(msg);
    }

    warn(msg: string): void {
        this.writer.warn(msg);
    }

    error(msg: string): void {
        this.writer.error(msg);
    }

    table(headers: string[], rows: string[][]): void {
        this.writer.table(headers, rows);
    }

    ask(question: string): Promise<string> {
        return this.prompts.ask(question);
    }

    confirm(question: string, defaultYes = true): Promise<boolean> {
        return this.prompts.confirm(question, defaultYes);
    }

    choice(question: string, options: string[]): Promise<number> {
        return this.prompts.choice(question, options);
    }

    select(question: string, options: string[]): Promise<number> {
        return this.prompts.select(question, options);
    }

    multiselect(question: string, options: string[]): Promise<number[]> {
        return this.prompts.multiselect(question, options);
    }

    progress(total: number): ProgressBar {
        return new ProgressBar(total, this.isTTY);
    }

    banner(): void {
        this.writer.banner();
    }

    purple(msg: string): void {
        this.writer.purple(msg);
    }

    dim(msg: string): void {
        this.writer.dim(msg);
    }
}
