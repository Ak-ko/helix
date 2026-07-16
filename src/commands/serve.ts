import { resolve } from "node:path";
import { Command } from "../console/Command.js";
import { loadConfig, githubPrEnabled } from "../config.js";
import { findHelixDir } from "../agents/loader.js";
import { startServer } from "../server/app.js";
import { createRunContext } from "../run/bootstrap.js";
import { startRun } from "../run/bootstrap.js";
import { HELIX_DEFAULT_PORT } from "../config/defaults.js";
import {
    DefaultDeliverablePipeline,
    NoOpDeliverablePipeline,
} from "../deliverable/pipeline.js";
import { ShellGitContext } from "../deliverable/git.js";
import { GhPullRequestCreator } from "../deliverable/pr.js";
import { GitHubPollTrigger } from "../triggers/github-poll.js";

export class ServeCommand extends Command {
    readonly name = "serve";
    readonly description =
        "Start the HTTP server + web UI (and optional GitHub poll)";

    options = [
        {
            name: "port",
            shortcut: "p",
            type: "string" as const,
            description: "Server port",
            default: String(HELIX_DEFAULT_PORT),
        },
    ];

    async handle(): Promise<void> {
        const port =
            parseInt(this.input.option("port") as string, 10) ||
            HELIX_DEFAULT_PORT;
        this.output.banner();
        this.output.line(`  Server starting on http://127.0.0.1:${port}`);
        this.output.newLine();

        const helixDir = findHelixDir();
        const config = loadConfig(helixDir);
        const repo = config.triggers?.github?.repo;
        const prEnabled = githubPrEnabled(config);

        if (prEnabled && !repo) {
            this.output.error(
                "config: deliverable.pr is true but triggers.github.repo is missing.",
            );
            return;
        }

        const pr = prEnabled
            ? new GhPullRequestCreator({ cwd: process.cwd(), repo: repo! })
            : undefined;
        const deliverable =
            prEnabled && pr
                ? new DefaultDeliverablePipeline({
                      git: new ShellGitContext({ cwd: process.cwd() }),
                      pr,
                      repo: repo!,
                  })
                : new NoOpDeliverablePipeline();

        const ctx = createRunContext({
            helixDir,
            deliverable,
        });

        if (!ctx.provider.hasAuth()) {
            this.output.error(
                "No OpenRouter API key found. Set OPENROUTER_API_KEY in .env, or configure openrouter in ~/.pi/agent/auth.json.",
            );
            return;
        }

        if (ctx.specialists.length === 0) {
            this.output.error(
                `No specialists found in ${resolve(helixDir, "agents")}.`,
            );
            return;
        }

        const output = this.output;

        startServer({ ctx, pr, githubRepo: repo, port, host: "127.0.0.1" });
        if (!prEnabled) {
            output.dim(
                "Deliverable: PR create/merge disabled (set deliverable.pr=true to enable gh).",
            );
        }

        const gh = config.triggers?.github;
        if (gh?.mode === "poll" && repo) {
            const poll = new GitHubPollTrigger({
                repo,
                labelFilter: gh.labelFilter,
                intervalSec: gh.intervalSec,
                onIssue: (issue) => {
                    output.info(
                        `Poll: starting run for issue #${issue.number}: ${issue.title}`,
                    );
                    const { promise } = startRun(ctx, issue);
                    promise.catch((err) => {
                        output.error(
                            `Run failed for issue #${issue.number}: ${
                                err instanceof Error ? err.message : err
                            }`,
                        );
                    });
                },
            });
            poll.start();
            output.dim(
                `GitHub poll enabled (${repo}, label=${gh.labelFilter ?? "any"}, every ${gh.intervalSec ?? 60}s)`,
            );
        }
    }
}
