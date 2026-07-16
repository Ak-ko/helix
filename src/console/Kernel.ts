import { Command } from "./Command.js";
import { Input } from "./Input.js";
import { Output } from "./Output.js";

export class Kernel {
    private commands: Map<string, Command> = new Map();

    register(command: Command): void {
        this.commands.set(command.name, command);
    }

    registerAll(commands: Command[]): void {
        for (const cmd of commands) this.register(cmd);
    }

    getCommands(): Command[] {
        return [...this.commands.values()];
    }

    getCommand(name: string): Command | undefined {
        return this.commands.get(name);
    }

    async handle(argv: string[]): Promise<void> {
        if (argv.length === 0 || argv[0] === "list" || argv[0] === "--help") {
            this.showHelp();
            return;
        }

        const command = this.commands.get(argv[0]);

        if (command && command.name !== "run") {
            await this.runCommand(command, argv.slice(1));
            return;
        }

        const runCmd = this.commands.get("run");
        if (runCmd) {
            const runArgv = argv[0] === "run" ? argv.slice(1) : argv;
            await this.runCommand(runCmd, runArgv);
            return;
        }

        this.showHelp();
    }

    private async runCommand(command: Command, argv: string[]): Promise<void> {
        command.output = new Output();

        if (argv.includes("--help") || argv.includes("-h")) {
            this.showCommandHelp(command);
            command.output.close();
            return;
        }

        command.input = new Input(command.arguments, command.options, argv);
        await command.handle();
        command.output.close();
    }

    private showHelp(): void {
        const out = new Output();
        out.banner();
        out.newLine();

        for (const [, cmd] of this.commands) {
            const sig = cmd.name.padEnd(8);
            out.line(`  ${sig} ${cmd.description}`);
        }

        out.newLine();
        out.dim("  For more info:  helix <command> --help");
        out.newLine();
    }

    private showCommandHelp(command: Command): void {
        const out = new Output();
        out.banner();
        out.newLine();
        out.line(`${command.name} — ${command.description}`);
        out.newLine();
        out.purple("Usage:");
        out.line(`  helix ${command.name} [options] [arguments]`);
        out.newLine();

        if (command.arguments.length > 0) {
            out.purple("Arguments:");
            for (const a of command.arguments) {
                const label =
                    a.required !== false ? `<${a.name}>` : `[${a.name}]`;
                const desc = a.description ?? "";
                const def =
                    a.default !== undefined ? `(default: ${a.default})` : "";
                out.line(`  ${label.padEnd(24)} ${desc} ${def}`.trim());
            }
            out.newLine();
        }

        if (command.options.length > 0) {
            out.purple("Options:");
            for (const o of command.options) {
                const short = o.shortcut ? `-${o.shortcut}, ` : "    ";
                const label =
                    o.type === "boolean" ? `--${o.name}` : `--${o.name}=`;
                const desc = o.description ?? "";
                const def =
                    o.default !== undefined ? `(default: ${o.default})` : "";
                out.line(`  ${short}${label.padEnd(20)} ${desc} ${def}`.trim());
            }
            out.newLine();
        }
    }
}
