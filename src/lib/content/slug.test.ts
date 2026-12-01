import { describe, expect, it } from "vitest";
import { draftSlug, normalizeDomain, suggestSlug, validateSlug } from "./slug";

describe("validateSlug", () => {
  it.each(["chai-point", "cafe24", "abc", "a1-b2-c3"])("accepts %s", (slug) => {
    expect(validateSlug(slug)).toEqual({ ok: true, slug });
  });

  it("lowercases and trims", () => {
    expect(validateSlug("  Chai-Point ")).toEqual({ ok: true, slug: "chai-point" });
  });

  it.each([
    ["", "empty"],
    ["ab", "short"],
    ["a".repeat(41), "long"],
    ["chai_point", "format"],
    ["-chai", "format"],
    ["chai-", "format"],
    ["chai--point", "format"],
    ["chai point", "format"],
    ["चाय", "format"],
    ["www", "reserved"],
    ["app", "reserved"],
    ["api", "reserved"],
    ["admin", "reserved"],
    ["mail", "reserved"],
  ])("rejects %j as %s", (slug, reason) => {
    expect(validateSlug(slug)).toEqual({ ok: false, reason });
  });
});

describe("suggestSlug", () => {
  it("turns names into valid slugs", () => {
    expect(suggestSlug("Chai & Co.")).toBe("chai-and-co");
    expect(suggestSlug("Café Délice")).toBe("cafe-delice");
    expect(suggestSlug("Admin")).toBe("admin-site");
    expect(suggestSlug("चाय")).toBe("my-site");
    for (const name of ["Chai & Co.", "Café Délice", "Admin", "चाय", "A", "The  Big   Shop!!"]) {
      expect(validateSlug(suggestSlug(name)).ok).toBe(true);
    }
  });

  it("makes unique draft slugs that are valid", () => {
    const a = draftSlug("Little Daylight");
    expect(validateSlug(a).ok).toBe(true);
    expect(a.startsWith("little-daylight-")).toBe(true);
  });
});

describe("normalizeDomain", () => {
  it("accepts and cleans domains", () => {
    expect(normalizeDomain("https://MyCafe.in/")).toBe("mycafe.in");
    expect(normalizeDomain("www.chai.co.in")).toBe("www.chai.co.in");
  });
  it("rejects invalid input", () => {
    expect(normalizeDomain("localhost")).toBeNull();
    expect(normalizeDomain("not a domain")).toBeNull();
    expect(normalizeDomain("-bad.com")).toBeNull();
  });
});
