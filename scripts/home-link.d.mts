/** `name=value` from the cookie file named by `OMB_HOME_LINK_COOKIE_FILE`, or null when it is missing, blank, nameless or spans lines. */
export declare function sessionCookie(env: Record<string, string | undefined>, read?: (path: string, encoding: "utf8") => string): string | null;
/** The paired computer's registration: its internet connection only, never its folders, terminal or screen. */
export declare function homeRegistration(environmentId: string, id?: string): {
  id: string;
  name: string;
  environmentId: string;
  folders: never[];
  terminal: false;
  computer: false;
  internet: true;
  platform?: "darwin" | "win32" | "linux";
};
