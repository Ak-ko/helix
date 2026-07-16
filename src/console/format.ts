const isTTY = (): boolean => process.stdout.isTTY ?? false;

function ansi(code: string, s: string): string {
    return isTTY() ? `\x1b[${code}m${s}\x1b[0m` : s;
}

export const dim = (s: string) => ansi("2", s);
export const green = (s: string) => ansi("32", s);
export const yellow = (s: string) => ansi("33", s);
export const red = (s: string) => ansi("31", s);
