export interface CommandArgument {
    name: string;
    description?: string;
    required?: boolean;
    default?: string;
}

export interface CommandOption {
    name: string;
    shortcut?: string;
    description?: string;
    type: "boolean" | "string";
    default?: string | boolean;
    required?: boolean;
}
