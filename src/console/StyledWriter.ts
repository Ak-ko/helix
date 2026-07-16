export class StyledWriter {
    constructor(private isTTY: boolean) {}

    line(msg = ""): void {
        console.log(msg);
    }

    newLine(count = 1): void {
        for (let i = 0; i < count; i++) console.log("");
    }

    info(msg: string): void {
        if (this.isTTY) {
            console.log(`\x1b[32m${msg}\x1b[0m`);
        } else {
            console.log(msg);
        }
    }

    warn(msg: string): void {
        if (this.isTTY) {
            console.log(`\x1b[33m${msg}\x1b[0m`);
        } else {
            console.log(msg);
        }
    }

    error(msg: string): void {
        if (this.isTTY) {
            console.error(`\x1b[31m${msg}\x1b[0m`);
        } else {
            console.error(msg);
        }
    }

    purple(msg: string): void {
        if (this.isTTY) {
            console.log(`\x1b[35m${msg}\x1b[0m`);
        } else {
            console.log(msg);
        }
    }

    dim(msg: string): void {
        if (this.isTTY) {
            console.log(`\x1b[2m${msg}\x1b[0m`);
        } else {
            console.log(msg);
        }
    }

    banner(): void {
        const art = [
            "██╗  ██╗███████╗██╗     ██╗██╗  ██╗",
            "██║  ██║██╔════╝██║     ██║╚██╗██╔╝",
            "███████║█████╗  ██║     ██║ ╚███╔╝ ",
            "██╔══██║██╔══╝  ██║     ██║ ██╔██╗ ",
            "██║  ██║███████╗███████╗██║██╔╝ ██╗",
            "╚═╝  ╚═╝╚══════╝╚══════╝╚═╝╚═╝  ╚═╝",
        ];
        if (this.isTTY) {
            const purple = "\x1b[35m";
            const reset = "\x1b[0m";
            for (const line of art) {
                console.log(`${purple}${line}${reset}`);
            }
        } else {
            console.log("HELIX");
        }
    }

    table(headers: string[], rows: string[][]): void {
        const colWidths = headers.map((h, i) => {
            const maxData = rows.reduce(
                (max, r) => Math.max(max, (r[i] ?? "").length),
                0,
            );
            return Math.max(h.length, maxData);
        });

        const fmt = (row: string[], sep: string) =>
            sep +
            row.map((c, i) => ` ${(c ?? "").padEnd(colWidths[i])} `).join(sep) +
            sep;

        const top =
            "┌" + colWidths.map((w) => "─".repeat(w + 2)).join("┬") + "┐";
        const mid =
            "├" + colWidths.map((w) => "─".repeat(w + 2)).join("┼") + "┤";
        const bot =
            "└" + colWidths.map((w) => "─".repeat(w + 2)).join("┴") + "┘";

        console.log(top);
        console.log(fmt(headers, "│"));
        console.log(mid);
        for (const row of rows) console.log(fmt(row, "│"));
        console.log(bot);
    }
}
