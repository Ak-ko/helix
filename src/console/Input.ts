import type { CommandArgument, CommandOption } from "./types.js";

export class Input {
    private args: Map<string, string | undefined> = new Map();
    private opts: Map<string, string | boolean | undefined> = new Map();
    private restArgs: string[] = [];

    constructor(
        argDefs: CommandArgument[],
        optDefs: CommandOption[],
        argv: string[],
    ) {
        let argIndex = 0;

        for (let i = 0; i < argv.length; i++) {
            const a = argv[i];

            if (a.startsWith("--")) {
                const eqIdx = a.indexOf("=");
                let key: string;
                let value: string | undefined;

                if (eqIdx !== -1) {
                    key = a.slice(2, eqIdx);
                    value = a.slice(eqIdx + 1);
                } else {
                    key = a.slice(2);
                }

                const optDef = optDefs.find((o) => o.name === key);
                if (optDef) {
                    if (optDef.type === "boolean") {
                        this.opts.set(key, true);
                    } else {
                        this.opts.set(key, value ?? argv[++i]);
                    }
                } else {
                    this.opts.set(key, value ?? true);
                }
            } else if (
                a.startsWith("-") &&
                !a.startsWith("--") &&
                a.length === 2
            ) {
                const short = a.slice(1);
                const optDef = optDefs.find((o) => o.shortcut === short);
                if (optDef) {
                    if (optDef.type === "boolean") {
                        this.opts.set(optDef.name, true);
                    } else {
                        this.opts.set(optDef.name, argv[++i]);
                    }
                }
            } else {
                if (argIndex < argDefs.length) {
                    this.args.set(argDefs[argIndex].name, a);
                    argIndex++;
                } else {
                    this.restArgs.push(a);
                }
            }
        }

        for (const argDef of argDefs) {
            if (!this.args.has(argDef.name) && argDef.default !== undefined) {
                this.args.set(argDef.name, argDef.default);
            }
        }

        for (const optDef of optDefs) {
            if (!this.opts.has(optDef.name) && optDef.default !== undefined) {
                this.opts.set(optDef.name, optDef.default);
            }
        }
    }

    argument(name: string): string | undefined {
        return this.args.get(name);
    }

    hasArgument(name: string): boolean {
        return this.args.has(name);
    }

    option(name: string): string | boolean | undefined {
        return this.opts.get(name);
    }

    hasOption(name: string): boolean {
        return this.opts.has(name);
    }

    rest(): string[] {
        return this.restArgs;
    }
}
