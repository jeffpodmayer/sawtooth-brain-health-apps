import { describe, expect, it } from "vitest";
import { checkScript, type SpokenLine } from "../../../shared/test-script";
import { expectedOrder } from "../scoring/order";
import script from "../script.json";
import { sampleCueId } from "./sample-cue";

describe("sampleCueId", () => {
  it("names the cue for the last correct circle on a sample", () => {
    expect(sampleCueId("sampleA", "3")).toBe("sae-3");
    expect(sampleCueId("sampleB", "A")).toBe("sbe-A");
  });

  it("has no cue before the first correct click", () => {
    expect(sampleCueId("sampleA", undefined)).toBeNull();
  });

  it("has no cue on a timed part, so the timed parts keep the standard response", () => {
    expect(sampleCueId("partA", "3")).toBeNull();
    expect(sampleCueId("partB", "A")).toBeNull();
  });
});

describe("the sample cues in script.json (W7)", () => {
  const spoken = new Map(
    Object.values(checkScript(script).sections)
      .flat()
      .filter((line): line is SpokenLine => line.type === "spoken")
      .map((line) => [line.id, line.text]),
  );
  const kind = (circle: string) => (/^[0-9]+$/.test(circle) ? "number" : "letter");

  it("has one for every circle a client can be at before the end, asking for the right kind of circle next", () => {
    for (const page of ["sampleA", "sampleB"] as const) {
      const order = expectedOrder[page];

      for (const [index, circle] of order.slice(0, -1).entries()) {
        const next = order[index + 1];
        expect(spoken.get(sampleCueId(page, circle) ?? "")).toBe(
          `You were at ${kind(circle)} ${circle}. What is the next ${kind(next)}?`,
        );
      }
    }
  });
});
