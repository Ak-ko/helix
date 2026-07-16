import { resolve } from "node:path";
import { Command } from "../console/Command.js";
import type { Output } from "../console/Output.js";
import { dim, green, yellow, red } from "../console/format.js";
import { loadConfig } from "../config.js";
import { resolveModelRef } from "../config/env.js";
import { runIssue, type EngineDeps } from "../engine/engine.js";
import { EventStream } from "../engine/eventStream.js";
import { attachConsoleLogger } from "../engine/consoleLogger.js";
import { OpenRouterProvider } from "../providers/openrouter.js";
import { loadSpecialists, findHelixDir } from "../agents/loader.js";
import { PiSpecialistSessionFactory } from "../agents/session.js";
import { loadWorkflow } from "../orchestrator/workflow.js";
import { LlmOrchestrator } from "../orchestrator/driver.js";
import { GitHubTrigger } from "../triggers/github.js";
import { inlineIssue } from "../triggers/inline.js";
import { FileRunStore } from "../state/runStore.js";
import { DEFAULT_GATE_CONFIG } from "../orchestrator/gates.js";
import type { Issue, Run } from "../engine/types.js";

export class RunCommand extends Command {
    readonly name = "run";
    readonly description = "Execute a run from GitHub issue, inline, or stdin";

    arguments = [
        { name: "issue", description: "GitHub issue number", required: false },
    ];

    options = [
        {
            name: "title",
            shortcut: "t",
            type: "string" as const,
            description: "Issue title (inline mode)",
        },
        {
            name: "body",
            shortcut: "b",
            type: "string" as const,
            description: "Issue body (inline mode)",
        },
        {
            name: "stdin",
            type: "boolean" as const,
            description: "Read issue body from stdin",
        },
    ];

    async handle(): Promise<void> {
        const issueArg = this.input.argument("issue");
        const title = this.input.option("title") as string | undefined;
        const body = this.input.option("body") as string | undefined;
        const readStdin = this.input.option("stdin") as boolean | undefined;

        const isInline = !!(title !== undefined || readStdin);
        const isGitHub = !isInline && issueArg !== undefined;

        if (!isInline && !isGitHub) {
            this.output.error(
                "Usage: helix run <issue-number> | --title <title> [--body <body>] | --stdin",
            );
            return;
        }

        const helixDir = findHelixDir();
        let config;
        try {
            config = loadConfig(helixDir);
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.output.error(
                `Could not load ${resolve(helixDir, "config.json")}: ${msg}`,
            );
            return;
        }

        const provider = new OpenRouterProvider();
        if (!provider.hasAuth()) {
            this.output.error(
                "No OpenRouter API key found. Set OPENROUTER_API_KEY in .env, or configure openrouter in ~/.pi/agent/auth.json.",
            );
            return;
        }

        const specialists = loadSpecialists(resolve(helixDir, "agents"));
        if (specialists.length === 0) {
            this.output.error(
                `No specialists found in ${resolve(helixDir, "agents")}.`,
            );
            return;
        }

        const workflow = loadWorkflow(config);
        const model = resolveModelRef().value;
        const orchestrator = new LlmOrchestrator(provider, workflow, model, {
            helixDir,
            extensions: config.extensions,
        });

        const eventStream = new EventStream();
        attachConsoleLogger(eventStream);

        const factory = new PiSpecialistSessionFactory(provider, specialists, {
            helixDir,
            defaultModel: model,
            extensions: config.extensions,
        });

        const deps: EngineDeps = {
            provider,
            orchestrator,
            specialistFactory: factory,
            gates: {
                ...DEFAULT_GATE_CONFIG,
                maxIterations: workflow.maxIterations,
            },
            eventStream,
        };

        const repo = config.triggers?.github?.repo;
        const issue = await this.buildIssue({
            title,
            body,
            readStdin,
            issueArg,
            isInline,
            isGitHub,
            repo,
        });

        if (!issue) return;

        try {
            const run = await runIssue(issue, deps);
            const store = new FileRunStore(resolve(helixDir, "runs"));
            run.runFile = store.save(run);
            printRunSummary(this.output, run);
        } finally {
            orchestrator.dispose();
        }
    }

    private async buildIssue(params: {
        title?: string;
        body?: string;
        readStdin?: boolean;
        issueArg?: string;
        isInline: boolean;
        isGitHub: boolean;
        repo?: string;
    }): Promise<Issue | undefined> {
        const { title, body, readStdin, issueArg, isInline, repo } = params;

        if (isInline) {
            let finalTitle = title;
            let finalBody = body ?? "";

            if (readStdin) {
                const stdin = await this.readStdin();
                if (finalTitle === undefined) {
                    const nl = stdin.indexOf("\n");
                    finalTitle = nl === -1 ? stdin : stdin.slice(0, nl).trim();
                    finalBody = nl === -1 ? "" : stdin.slice(nl + 1).trim();
                } else {
                    finalBody = stdin;
                }
            }

            if (!finalTitle) {
                this.output.error(
                    "Inline issue needs a title (--title or first stdin line).",
                );
                return;
            }

            return inlineIssue({ title: finalTitle, body: finalBody });
        }

        if (params.isGitHub && repo && issueArg) {
            const n = Number(issueArg);
            if (!Number.isInteger(n)) {
                this.output.error(`Invalid issue number: ${issueArg}`);
                return;
            }

            const trigger = new GitHubTrigger(repo);
            try {
                return await trigger.fetchIssue(n);
            } catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                this.output.error(
                    `Failed to fetch issue #${n} from ${repo}: ${msg}`,
                );
                this.output.error(
                    "(Is the `gh` CLI installed and authenticated?)",
                );
                return;
            }
        }

        return;
    }

    private async readStdin(): Promise<string> {
        const chunks: Buffer[] = [];
        for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
        return Buffer.concat(chunks).toString("utf-8").trim();
    }
}

function printRunSummary(output: Output, run: Run): void {
    const results = run.results;
    const ok = results.filter((r) => r.ok).length;
    const fail = results.length - ok;
    const elapsed =
        run.finishedAt != null
            ? `${Math.max(1, Math.round((run.finishedAt - run.startedAt) / 1000))}s`
            : "?";

    const stats =
        `${results.length} specialist${results.length === 1 ? "" : "s"} · ${elapsed}` +
        (fail > 0 ? ` (${ok} ok, ${fail} failed)` : "");

    output.newLine();
    output.line(dim("─".repeat(60)));

    if (run.status === "done") {
        output.line(`${green("✓ done")}  ${dim(stats)}`);
        if (run.pullRequest)
            output.line(`  ${dim("PR:")} ${run.pullRequest.url}`);
        if (run.approvalStatus === "pending")
            output.line(`  ${yellow("awaiting approval")}`);
    } else if (run.status === "escalated") {
        output.line(`${yellow("▲ escalated")}  ${dim(stats)}`);
    } else if (run.status === "error") {
        output.line(`${red("✗ error")}  ${dim(stats)}`);
    } else {
        output.line(`? ended (${run.status})  ${dim(stats)}`);
    }

    if (run.runFile) output.line(`  ${dim("run file:")} ${run.runFile}`);
    output.newLine();
}
