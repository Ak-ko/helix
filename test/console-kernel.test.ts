import { test } from "node:test";
import assert from "node:assert/strict";
import { Kernel } from "../src/console/Kernel.js";
import { Command } from "../src/console/Command.js";
import type { CommandArgument, CommandOption } from "../src/console/types.js";

class TestCommand extends Command {
  readonly name = "test";
  readonly description = "A test command";
  arguments: CommandArgument[] = [
    { name: "name", required: true },
  ];
  options: CommandOption[] = [
    { name: "verbose", shortcut: "v", type: "boolean" },
  ];
  handled = false;
  capturedArgv: string[] = [];

  async handle(): Promise<void> {
    this.handled = true;
  }
}

class SilentCommand extends Command {
  readonly name = "silent";
  readonly description = "Silent command";
  async handle(): Promise<void> {}
}

class RunTestCommand extends Command {
  readonly name = "run";
  readonly description = "Run command test stub";
  handled = false;
  async handle(): Promise<void> {
    this.handled = true;
  }
}

function captureKernelOutput(fn: () => void): string[] {
  const lines: string[] = [];
  const hijack = console.log;
  console.log = (...args: string[]) => {
    lines.push(args.join(" "));
  };
  try {
    fn();
  } finally {
    console.log = hijack;
  }
  return lines;
}

test("Kernel: register and get command", () => {
  const kernel = new Kernel();
  const cmd = new TestCommand();
  kernel.register(cmd);
  assert.equal(kernel.getCommand("test"), cmd);
});

test("Kernel: registerAll registers multiple commands", () => {
  const kernel = new Kernel();
  kernel.registerAll([new TestCommand(), new SilentCommand()]);
  assert.ok(kernel.getCommand("test"));
  assert.ok(kernel.getCommand("silent"));
});

test("Kernel: getCommands returns all registered commands", () => {
  const kernel = new Kernel();
  kernel.registerAll([new TestCommand(), new SilentCommand()]);
  assert.equal(kernel.getCommands().length, 2);
});

test("Kernel: dispatches to matching command by name", async () => {
  const kernel = new Kernel();
  const cmd = new TestCommand();
  kernel.register(cmd);
  await kernel.handle(["test", "alice"]);
  assert.ok(cmd.handled);
});

test("Kernel: dispatches to run command when first arg matches run", async () => {
  const kernel = new Kernel();
  const runCmd = new RunTestCommand();
  kernel.register(runCmd);
  await kernel.handle(["run", "42"]);
  assert.ok(runCmd.handled);
});

test("Kernel: implicit run when first arg is not a command name", async () => {
  const kernel = new Kernel();
  const runCmd = new RunTestCommand();
  kernel.register(runCmd);
  await kernel.handle(["42"]);
  assert.ok(runCmd.handled);
});

test("Kernel: showHelp lists all commands when no args", () => {
  const lines = captureKernelOutput(() => {
    const kernel = new Kernel();
    kernel.registerAll([new TestCommand(), new SilentCommand()]);
    kernel.handle([]);
  });

  const output = lines.join("\n");
  assert.match(output, /HELIX/);
  assert.match(output, /test/);
  assert.match(output, /A test command/);
  assert.match(output, /silent/);
  assert.match(output, /Silent command/);
});

test("Kernel: showHelp on --help", () => {
  const lines = captureKernelOutput(() => {
    const kernel = new Kernel();
    kernel.register(new TestCommand());
    kernel.handle(["--help"]);
  });
  assert.match(lines.join("\n"), /HELIX/);
  assert.match(lines.join("\n"), /test/);
});

test("Kernel: showHelp on list", () => {
  const lines = captureKernelOutput(() => {
    const kernel = new Kernel();
    kernel.register(new TestCommand());
    kernel.handle(["list"]);
  });
  assert.match(lines.join("\n"), /HELIX/);
  assert.match(lines.join("\n"), /test/);
});

test("Kernel: showCommandHelp on --help/-h", () => {
  const lines = captureKernelOutput(() => {
    const kernel = new Kernel();
    kernel.register(new TestCommand());
    kernel.handle(["test", "--help"]);
  });
  const output = lines.join("\n");
  assert.match(output, /HELIX/);
  assert.match(output, /test/);
  assert.match(output, /A test command/);
  assert.match(output, /name/);
  assert.match(output, /verbose/);
});

test("Kernel: getCommand returns undefined for unknown", () => {
  const kernel = new Kernel();
  assert.equal(kernel.getCommand("nonexistent"), undefined);
});
