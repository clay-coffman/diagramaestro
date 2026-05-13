export declare function pathExists(filePath: string): Promise<boolean>;
export declare function ensureDir(dirPath: string): Promise<void>;
export declare function readStructuredFile(filePath: string): Promise<unknown>;
export declare function parseStructuredText(filePath: string, text: string): unknown;
export declare function stringifyStructuredFile(filePath: string, value: unknown): string;
export declare function readTextFile(filePath: string): Promise<string>;
