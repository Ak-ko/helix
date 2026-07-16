import { createInterface, type Interface } from "node:readline";

export class PromptHandler {
  private rl: Interface | null = null;

  constructor(private isTTY: boolean) {}

  private getReadline(): Interface {
    if (!this.rl) {
      this.rl = createInterface({
        input: process.stdin,
        output: process.stdout,
      });
    }
    return this.rl;
  }

  close(): void {
    this.rl?.close();
    this.rl = null;
  }

  ask(question: string): Promise<string> {
    const rl = this.getReadline();
    const prompt = this.isTTY
      ? `\x1b[36m${question}\x1b[0m `
      : `${question} `;
    return new Promise((resolve) => {
      rl.question(prompt, resolve);
    });
  }

  async confirm(question: string, defaultYes = true): Promise<boolean> {
    const hint = defaultYes ? "[Y/n]" : "[y/N]";
    const answer = await this.ask(`${question} ${hint}`);
    if (answer === "") return defaultYes;
    return answer.toLowerCase() === "y";
  }

  async choice(question: string, options: string[]): Promise<number> {
    console.log(question);
    for (let i = 0; i < options.length; i++) {
      console.log(`  ${i + 1}. ${options[i]}`);
    }
    const answer = await this.ask("Enter number");
    const idx = parseInt(answer, 10) - 1;
    if (idx >= 0 && idx < options.length) return idx;
    console.warn(`Invalid choice, defaulting to 1. ${options[0]}`);
    return 0;
  }

  async select(question: string, options: string[]): Promise<number> {
    if (!this.isTTY || !process.stdin.isTTY) {
      return this.choice(question, options);
    }

    this.rl?.close();
    this.rl = null;

    const stdin = process.stdin;
    const stdout = process.stdout;
    const wasRaw = stdin.isRaw;

    const maxLen = Math.max(...options.map((o) => o.length));
    const boxWidth = Math.max(36, maxLen + 10);
    const innerWidth = boxWidth - 2;
    const pad = (s: string) =>
      s + " ".repeat(Math.max(0, innerWidth - s.length));

    let cursor = 0;
    let picked = 0;
    const totalLines = 1 + options.length + 1;

    const render = () => {
      const q = `${question}`;
      const qPad = innerWidth - q.length - 2;
      stdout.write(`\r\x1b[K┌ ${q} ${"─".repeat(Math.max(0, qPad))}┐\n`);
      for (let i = 0; i < options.length; i++) {
        const indicator = i === picked ? "●" : "○";
        const line = pad(`  ${indicator} ${options[i]}`);
        if (i === cursor) {
          stdout.write(`\r\x1b[K│\x1b[37m${line}\x1b[0m│\n`);
        } else {
          stdout.write(`\r\x1b[K│\x1b[2m${line}\x1b[0m│\n`);
        }
      }
      stdout.write(`\r\x1b[K└${"─".repeat(innerWidth)}┘\n`);
    };

    render();

    stdin.setRawMode(true);
    stdin.resume();
    stdout.write("\x1b[?25l");

    return new Promise((resolve) => {
      const cleanup = () => {
        stdin.setRawMode(wasRaw ?? false);
        stdin.pause();
        stdout.write("\x1b[?25h");
        stdin.removeListener("data", onData);
      };

      const onData = (data: Buffer) => {
        const key = data.toString();

        if (key === "\x1b[A" || key === "k") {
          cursor = Math.max(0, cursor - 1);
          stdout.write(`\x1b[${totalLines}A`);
          render();
        } else if (key === "\x1b[B" || key === "j") {
          cursor = Math.min(options.length - 1, cursor + 1);
          stdout.write(`\x1b[${totalLines}A`);
          render();
        } else if (key === " ") {
          picked = cursor;
          stdout.write(`\x1b[${totalLines}A`);
          render();
        } else if (key === "\r" || key === "\n") {
          cleanup();
          stdout.write(`\n  \x1b[37m● ${options[picked]}\x1b[0m\n`);
          resolve(picked);
        } else if (key === "\x03") {
          cleanup();
          stdout.write("\n");
          resolve(0);
        }
      };

      stdin.on("data", onData);
    });
  }

  async multiselect(question: string, options: string[]): Promise<number[]> {
    if (!this.isTTY || !process.stdin.isTTY) {
      console.log(question);
      for (let i = 0; i < options.length; i++) {
        console.log(`  ${i + 1}. ${options[i]}`);
      }
      const answer = await this.ask("Enter numbers (comma-separated)");
      const indices = answer
        .split(",")
        .map((s) => parseInt(s.trim(), 10) - 1)
        .filter((i) => i >= 0 && i < options.length);
      return indices.length > 0 ? [...new Set(indices)] : [];
    }

    this.rl?.close();
    this.rl = null;

    const stdin = process.stdin;
    const stdout = process.stdout;
    const wasRaw = stdin.isRaw;

    const maxLen = Math.max(...options.map((o) => o.length));
    const boxWidth = Math.max(36, maxLen + 10);
    const innerWidth = boxWidth - 2;

    let cursor = 0;
    const selected = new Set<number>();
    const totalLines = 1 + options.length + 1;

    const render = () => {
      const q = `${question}`;
      const qPad = innerWidth - q.length - 2;
      stdout.write(`\r\x1b[K┌ ${q} ${"─".repeat(Math.max(0, qPad))}┐\n`);
      for (let i = 0; i < options.length; i++) {
        const checked = selected.has(i) ? "[x]" : "[ ]";
        const line = `  ${checked} ${options[i]}`;
        const padding = " ".repeat(Math.max(0, innerWidth - line.length));
        const isCursor = i === cursor;
        const isSel = selected.has(i);

        if (isSel && isCursor) {
          stdout.write(`\r\x1b[K│\x1b[37m${line}\x1b[0m${padding}│\n`);
        } else if (isSel) {
          stdout.write(`\r\x1b[K│\x1b[37m  ${checked}\x1b[0m \x1b[2m${options[i]}\x1b[0m${padding}│\n`);
        } else if (isCursor) {
          stdout.write(`\r\x1b[K│\x1b[2m  ${checked}\x1b[0m \x1b[37m${options[i]}\x1b[0m${padding}│\n`);
        } else {
          stdout.write(`\r\x1b[K│\x1b[2m${line}\x1b[0m${padding}│\n`);
        }
      }
      stdout.write(`\r\x1b[K└${"─".repeat(innerWidth)}┘\n`);
    };

    render();

    stdin.setRawMode(true);
    stdin.resume();
    stdout.write("\x1b[?25l");

    return new Promise((resolve) => {
      const cleanup = () => {
        stdin.setRawMode(wasRaw ?? false);
        stdin.pause();
        stdout.write("\x1b[?25h");
        stdin.removeListener("data", onData);
      };

      const onData = (data: Buffer) => {
        const key = data.toString();

        if (key === "\x1b[A" || key === "k") {
          cursor = Math.max(0, cursor - 1);
          stdout.write(`\x1b[${totalLines}A`);
          render();
        } else if (key === "\x1b[B" || key === "j") {
          cursor = Math.min(options.length - 1, cursor + 1);
          stdout.write(`\x1b[${totalLines}A`);
          render();
        } else if (key === " ") {
          if (selected.has(cursor)) {
            selected.delete(cursor);
          } else {
            selected.add(cursor);
          }
          stdout.write(`\x1b[${totalLines}A`);
          render();
        } else if (key === "\r" || key === "\n") {
          cleanup();
          const result = [...selected].sort();
          stdout.write(
            `\n  ${result.map((i) => `\x1b[37m[x] ${options[i]}\x1b[0m`).join("\n  ")}\n`,
          );
          resolve(result);
        } else if (key === "\x03") {
          cleanup();
          stdout.write("\n");
          resolve([]);
        }
      };

      stdin.on("data", onData);
    });
  }
}
