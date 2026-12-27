import { describe, expect, it, vi } from "vitest";
import { createClient, scrubTokens } from "../src/core/http.js";

describe("Moodle token scrubbing", () => {
  it("redacts wstoken and token query params from error messages", () => {
    expect(scrubTokens("connect ECONNREFUSED https://moodle.edu/webservice/rest/server.php?wstoken=secret123&wsfunction=foo"))
      .toBe("connect ECONNREFUSED https://moodle.edu/webservice/rest/server.php?wstoken=[REDACTED]&wsfunction=foo");
    expect(scrubTokens("fetch failed for https://moodle.edu/pluginfile.php/1/a.pdf?token=abc999"))
      .toBe("fetch failed for https://moodle.edu/pluginfile.php/1/a.pdf?token=[REDACTED]");
  });

  it("scrubs tokens from thrown network errors in createClient", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      throw new Error(`getaddrinfo ENOTFOUND ${String(url)}`);
    }) as unknown as typeof fetch;
    const client = createClient({
      baseUrl: "https://moodle.edu",
      defaultQuery: { wstoken: "super-secret-key" },
      fetchImpl,
    });
    await expect(client.get("/webservice/rest/server.php")).rejects.toThrow("wstoken=[REDACTED]");
    await expect(client.get("/webservice/rest/server.php")).rejects.not.toThrow("super-secret-key");
  });
});
