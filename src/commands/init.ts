import { Command } from "../console/Command.js";
import { init, listPresets } from "../init.js";

export class InitCommand extends Command {
    readonly name = "init";
    readonly description =
        "Scaffold a .helix/ directory in the current project";

    options = [
        {
            name: "preset",
            shortcut: "p",
            type: "string" as const,
            description: "Stack preset",
        },
        {
            name: "force",
            shortcut: "f",
            type: "boolean" as const,
            description: "Overwrite existing config",
        },
        {
            name: "list",
            shortcut: "l",
            type: "boolean" as const,
            description: "List available presets",
        },
    ];

    async handle(): Promise<void> {
        const list = this.input.option("list") as boolean | undefined;
        const presetOpt = this.input.option("preset") as string | undefined;

        if (list) {
            try {
                init({ list: true });
            } catch (err) {
                this.output.error(
                    err instanceof Error ? err.message : String(err),
                );
            }
            return;
        }

        const force = this.input.option("force") as boolean | undefined;
        if (presetOpt) {
            try {
                init({ presets: [presetOpt], force });
            } catch (err) {
                this.output.error(
                    err instanceof Error ? err.message : String(err),
                );
            }
            return;
        }

        const presets = listPresets();
        const indices = await this.output.multiselect(
            "Select presets:",
            presets,
        );
        if (indices.length === 0) {
            this.output.error("No presets selected. Aborting.");
            return;
        }
        try {
            init({
                presets: indices.map((i) => presets[i]),
                force,
            });
        } catch (err) {
            this.output.error(err instanceof Error ? err.message : String(err));
        }
    }
}
