import { describe, expect, it } from "vitest";

import { homeRegistration, sessionCookie } from "../../../scripts/home-link.mjs";

describe("home link session", () => {
  it("reads a pairing cookie file and refuses a blank, a newline, or a value with no name", () => {
    const files = new Map<string, string>([
      ["cookie.txt", "omb_session_8799_abc=omb_sess_example\n"],
      ["blank.txt", "  "],
      ["broken.txt", "omb_sess_example\nmore"],
      ["noname.txt", "omb_sess_example"],
    ]);
    const read = (path: string) => {
      const text = files.get(path);
      if (text === undefined) throw new Error("missing");
      return text;
    };
    expect(sessionCookie({ OMB_HOME_LINK_COOKIE_FILE: "cookie.txt" }, read)).toBe("omb_session_8799_abc=omb_sess_example");
    expect(sessionCookie({ OMB_HOME_LINK_COOKIE_FILE: "blank.txt" }, read)).toBeNull();
    expect(sessionCookie({ OMB_HOME_LINK_COOKIE_FILE: "broken.txt" }, read)).toBeNull();
    expect(sessionCookie({ OMB_HOME_LINK_COOKIE_FILE: "noname.txt" }, read)).toBeNull();
    expect(sessionCookie({}, read)).toBeNull();
    expect(sessionCookie({ OMB_HOME_LINK_COOKIE_FILE: "missing.txt" }, read)).toBeNull();
  });

  it("registers only the paired computer's internet connection", () => {
    const registration = homeRegistration("11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222");
    expect(registration).toMatchObject({
      id: "22222222-2222-4222-8222-222222222222",
      environmentId: "11111111-1111-4111-8111-111111111111",
      folders: [],
      terminal: false,
      computer: false,
      internet: true,
    });
    expect(registration).not.toHaveProperty("secret");
  });
});
