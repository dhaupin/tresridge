import type { Reader } from './lint.d.mts';

/** Walk `root` and return every `.json` file path, recursively, skipping `node_modules` and dot-directories. */
export declare function walkJson(root: string): string[];

/** Parse one `.json` file into a record. Values are raw source text, quotes included. */
export declare function parseJson(file: string): {
  id: string;
  idDeclared: boolean;
  scriptClass: string;
  fields: Map<string, string>;
  nested: Map<string, Map<string, string[]>>;
  unparseable?: boolean;
};

/** The built-in JSON reader, for `--reader json` and for hosts that read their own trees. */
export declare const jsonReader: Reader;
