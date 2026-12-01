import assert from "node:assert/strict";
import test from "node:test";
import { getSafeRedirect } from "./navigation.mjs";

test("allows internal redirect paths and their query strings", () => {
  assert.equal(getSafeRedirect("/my-courses?tab=active#top"), "/my-courses?tab=active#top");
});

test("rejects external, protocol-relative, and malformed redirect targets", () => {
  assert.equal(getSafeRedirect("https://example.com"), "/");
  assert.equal(getSafeRedirect("//example.com"), "/");
  assert.equal(getSafeRedirect("/\\\\example.com"), "/");
  assert.equal(getSafeRedirect(null), "/");
});
