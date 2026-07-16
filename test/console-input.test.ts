import { test } from "node:test";
import assert from "node:assert/strict";
import { Input } from "../src/console/Input.js";
import type { CommandArgument, CommandOption } from "../src/console/types.js";

test("Input: parses positional arguments in order", () => {
  const args: CommandArgument[] = [
    { name: "name", required: true },
    { name: "age", required: false },
  ];
  const opts: CommandOption[] = [];
  const input = new Input(args, opts, ["alice", "30"]);
  assert.equal(input.argument("name"), "alice");
  assert.equal(input.argument("age"), "30");
});

test("Input: optional argument is undefined when omitted", () => {
  const args: CommandArgument[] = [
    { name: "name", required: true },
    { name: "age", required: false },
  ];
  const opts: CommandOption[] = [];
  const input = new Input(args, opts, ["alice"]);
  assert.equal(input.argument("name"), "alice");
  assert.equal(input.argument("age"), undefined);
});

test("Input: parses --long options with value", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [
    { name: "port", type: "string" },
  ];
  const input = new Input(args, opts, ["--port", "9999"]);
  assert.equal(input.option("port"), "9999");
});

test("Input: parses --long=value syntax", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [
    { name: "port", type: "string" },
  ];
  const input = new Input(args, opts, ["--port=8888"]);
  assert.equal(input.option("port"), "8888");
});

test("Input: parses boolean flags", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [
    { name: "force", type: "boolean" },
  ];
  const input = new Input(args, opts, ["--force"]);
  assert.equal(input.option("force"), true);
});

test("Input: parses shortcut -o flags", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [
    { name: "force", shortcut: "f", type: "boolean" },
  ];
  const input = new Input(args, opts, ["-f"]);
  assert.equal(input.option("force"), true);
});

test("Input: parses shortcut -o with value", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [
    { name: "port", shortcut: "p", type: "string" },
  ];
  const input = new Input(args, opts, ["-p", "7777"]);
  assert.equal(input.option("port"), "7777");
});

test("Input: applies default values for missing arguments", () => {
  const args: CommandArgument[] = [
    { name: "name", default: "default_name" },
  ];
  const opts: CommandOption[] = [];
  const input = new Input(args, opts, []);
  assert.equal(input.argument("name"), "default_name");
});

test("Input: applies default values for missing options", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [
    { name: "port", type: "string", default: "8319" },
  ];
  const input = new Input(args, opts, []);
  assert.equal(input.option("port"), "8319");
});

test("Input: explicit value overrides default", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [
    { name: "port", type: "string", default: "8319" },
  ];
  const input = new Input(args, opts, ["--port", "9999"]);
  assert.equal(input.option("port"), "9999");
});

test("Input: excess positional args go to rest()", () => {
  const args: CommandArgument[] = [
    { name: "file", required: true },
  ];
  const opts: CommandOption[] = [];
  const input = new Input(args, opts, ["a.txt", "b.txt", "c.txt"]);
  assert.equal(input.argument("file"), "a.txt");
  assert.deepEqual(input.rest(), ["b.txt", "c.txt"]);
});

test("Input: mixed positional args and options", () => {
  const args: CommandArgument[] = [
    { name: "issue", required: false },
  ];
  const opts: CommandOption[] = [
    { name: "title", type: "string" },
    { name: "stdin", type: "boolean" },
  ];
  const input = new Input(args, opts, ["--title", "my issue", "42"]);
  assert.equal(input.option("title"), "my issue");
  assert.equal(input.argument("issue"), "42");
  assert.equal(input.option("stdin"), undefined);
});

test("Input: hasArgument and hasOption", () => {
  const args: CommandArgument[] = [
    { name: "file" },
  ];
  const opts: CommandOption[] = [
    { name: "force", type: "boolean" },
  ];
  const input = new Input(args, opts, ["--force", "test.txt"]);
  assert.ok(input.hasOption("force"));
  assert.ok(input.hasArgument("file"));
  assert.ok(!input.hasOption("nonexistent"));
  assert.ok(!input.hasArgument("nonexistent"));
});

test("Input: unknown flags are stored as boolean", () => {
  const args: CommandArgument[] = [];
  const opts: CommandOption[] = [];
  const input = new Input(args, opts, ["--unknown"]);
  assert.equal(input.option("unknown"), true);
});
