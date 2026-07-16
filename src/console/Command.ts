import type { CommandArgument, CommandOption } from "./types.js";
import { Input } from "./Input.js";
import { Output } from "./Output.js";

export abstract class Command {
  abstract readonly name: string;
  abstract readonly description: string;

  arguments: CommandArgument[] = [];
  options: CommandOption[] = [];

  input!: Input;
  output!: Output;

  abstract handle(): Promise<void>;
}
