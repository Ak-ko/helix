#!/usr/bin/env node
import { Kernel } from "./console/Kernel.js";
import { InitCommand, RunCommand, ServeCommand } from "./commands.js";

async function main(): Promise<void> {
    const kernel = new Kernel();
    kernel.registerAll([
        new InitCommand(),
        new RunCommand(),
        new ServeCommand(),
    ]);
    await kernel.handle(process.argv.slice(2));
}

main().catch((err) => {
    console.error(
        err instanceof Error ? (err.stack ?? err.message) : String(err),
    );
    process.exit(1);
});
