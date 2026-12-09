export declare const DATA_DIR_NAME: ".ai-office-bot";
export declare const LEGACY_DATA_DIR_NAME: ".openmausbot";

export interface DataDirPathOptions {
  exists?: (path: string) => boolean;
  join?: (...parts: string[]) => string;
}

export declare function defaultDataDir(home: string, options?: DataDirPathOptions): string;
export declare function defaultCompanionDir(home: string, options?: DataDirPathOptions): string;
export declare function resolveDataDir(env: NodeJS.ProcessEnv, home: string, options?: DataDirPathOptions): string;
export declare function isDefaultDataDir(dir: string, home: string, options?: { join?: (...parts: string[]) => string; resolve?: (...parts: string[]) => string }): boolean;

export declare const LEGACY_PRODUCT_NAME: "AI Office Bot";
export declare function legacyUserDataDir(appData: string, currentName: string, options?: DataDirPathOptions): string | null;
