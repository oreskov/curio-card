/* Just enough of Node for the tests, so the card needs no @types/node */
declare const process: { env: Record<string, string | undefined>; argv: string[] };
declare module 'node:http' { export const createServer: any; }
declare module 'node:fs/promises' { export const readFile: any; }
declare module 'node:path' { export const join: any; export const extname: any; export const dirname: any; }
declare module 'node:url' { export const fileURLToPath: any; }
