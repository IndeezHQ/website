import { globSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * Markdown on this site is rendered with raw HTML left off, which is
 * react-markdown's default and the whole of the safety story.
 *
 * It mattered little while the only Markdown was the legal documents, which
 * live in the repo and are reviewed. The Zine changed that: an original is
 * written in a form and stored in the database, so a pasted script tag has
 * to be inert rather than merely unlikely.
 *
 * Adding `rehype-raw` turns that off everywhere at once, and in a diff it
 * looks like adding a plugin rather than like a security change.
 *
 * Comments are stripped before scanning, so a file may warn about these in
 * prose, as the Zine page does, without tripping its own test.
 */

/** Crude but sufficient: this reads source, it does not have to compile it. */
function code(file: string): string {
  return readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

const sources = globSync("src/**/*.{ts,tsx}").map((file) => ({
  file,
  code: code(file),
}));

describe("markdown rendering", () => {
  it("finds the markdown it is meant to be guarding", () => {
    // If react-markdown is ever swapped out, this test is checking nothing
    // and should fail rather than pass quietly.
    const users = sources.filter((s) => s.code.includes("react-markdown"));
    expect(users.length).toBeGreaterThan(0);
  });

  it("never enables raw html in markdown", () => {
    const offenders = sources
      .filter(
        (s) =>
          s.code.includes("rehype-raw") || s.code.includes("allowDangerousHtml")
      )
      .map((s) => s.file);

    expect(offenders).toEqual([]);
  });

  it("keeps dangerouslySetInnerHTML away from anything rendering markdown", () => {
    // It has one legitimate use on this site, the JSON-LD block in the root
    // layout. Next to Markdown it would be something else entirely.
    const offenders = sources
      .filter(
        (s) =>
          s.code.includes("react-markdown") &&
          s.code.includes("dangerouslySetInnerHTML")
      )
      .map((s) => s.file);

    expect(offenders).toEqual([]);
  });

  it("does not carry a raw html plugin as a dependency", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    const deps = {
      ...(pkg.dependencies ?? {}),
      ...(pkg.devDependencies ?? {}),
    };
    expect(Object.keys(deps)).not.toContain("rehype-raw");
  });
});
