import { test } from "node:test";
import assert from "node:assert/strict";
import { Output } from "../src/console/Output.js";

function capture(fn: (out: Output) => void): string[] {
  const lines: string[] = [];
  const hijack = console.log;
  console.log = (...args: string[]) => {
    lines.push(args.join(" "));
  };
  try {
    fn(new Output());
  } finally {
    console.log = hijack;
  }
  return lines;
}

test("Output: line() writes to stdout", () => {
  const lines = capture((out) => {
    out.line("hello");
    out.line("world");
  });
  assert.deepEqual(lines, ["hello", "world"]);
});

test("Output: line() with no arg writes empty line", () => {
  const lines = capture((out) => {
    out.line();
  });
  assert.deepEqual(lines, [""]);
});

test("Output: newLine() writes blank lines", () => {
  const lines = capture((out) => {
    out.line("a");
    out.newLine(2);
    out.line("b");
  });
  assert.deepEqual(lines, ["a", "", "", "b"]);
});

test("Output: table() draws ascii table", () => {
  const lines = capture((out) => {
    out.table(["Name", "Age"], [
      ["Alice", "30"],
      ["Bob", "25"],
    ]);
  });
  assert.equal(lines.length, 6);
  assert.match(lines[0], /^┌.*┐$/);
  assert.equal(lines[1], "│ Name  │ Age │");
  assert.match(lines[2], /^├.*┤$/);
  assert.equal(lines[3], "│ Alice │ 30  │");
  assert.equal(lines[4], "│ Bob   │ 25  │");
  assert.match(lines[5], /^└.*┘$/);
});

test("Output: table handles empty rows", () => {
  const lines = capture((out) => {
    out.table(["Col"], []);
  });
  assert.equal(lines.length, 4);
  assert.match(lines[0], /^┌.*┐$/);
  assert.equal(lines[1], "│ Col │");
  assert.match(lines[2], /^├.*┤$/);
  assert.match(lines[3], /^└.*┘$/);
});

test("Output: banner prints HELIX word mark", () => {
  const lines = capture((out) => {
    out.banner();
  });
  // non-TTY fallback prints 1 line, TTY prints 6-line ASCII art
  assert.ok(lines.length === 1 || lines.length === 6);
  if (lines.length === 6) {
    assert.match(lines[0], /██╗/);
    assert.match(lines[5], /╚═╝/);
  } else {
    assert.equal(lines[0], "HELIX");
  }
});

test("Output: purple prints message", () => {
  const lines = capture((out) => {
    out.purple("test message");
  });
  assert.equal(lines.length, 1);
  assert.equal(lines[0], "test message");
});

test("Output: dim prints message", () => {
  const lines = capture((out) => {
    out.dim("dimmed text");
  });
  assert.equal(lines.length, 1);
  assert.equal(lines[0], "dimmed text");
});

test("Output: table handles variable width data", () => {
  const lines = capture((out) => {
    out.table(["A", "B"], [["short", "very long value"]]);
  });
  assert.equal(lines[1], "│ A     │ B               │");
});
