// Which page the test is on and what stage that page is at. Pure: same inputs, same answer.
// Each page starts "waiting": the hold before it, until the administrator's Continue (ADR-050).

export const pages = ["sampleA", "partA", "sampleB", "partB"] as const;

export type Flow = {
  pageIndex: number;
  phase: "waiting" | "instructions" | "practice" | "test" | "finished" | "done";
};

export type FlowEvent =
  | "released"
  | "clicksEnabled"
  | "pageCompleted"
  | "timeUp"
  | "pauseOver"
  | "stopped"
  | "skipped"
  | "restarted";

export const startFlow: Flow = { pageIndex: 0, phase: "waiting" };

// Where Skip Part A applies (ADR-055): Sample A once it has started, the wait before Part A, Part A's
// instructions and Part A itself.
export function canSkipPartA({ pageIndex, phase }: Flow): boolean {
  const inSampleA = pageIndex === 0 && phase !== "waiting" && phase !== "done";
  const inPartA = pageIndex === 1 && (phase === "waiting" || phase === "instructions" || phase === "test");
  return inSampleA || inPartA;
}

// The timed part a Pause would give again (ADR-062): the part being given, from its instructions until the wait
// after it (in case the part finished just before the Pause reached this tab). Null on a sample, at the wait
// before a part, or once the test is done.
export function partToRestart({ pageIndex, phase }: Flow): "partA" | "partB" | null {
  const isTimed = (index: number) => pages[index] === "partA" || pages[index] === "partB";

  if ((phase === "instructions" || phase === "test" || phase === "finished") && isTimed(pageIndex)) {
    return pages[pageIndex] as "partA" | "partB";
  }

  if (phase === "waiting" && pageIndex > 0 && isTimed(pageIndex - 1)) {
    return pages[pageIndex - 1] as "partA" | "partB";
  }

  return null;
}

export function nextFlow(flow: Flow, event: FlowEvent): Flow {
  const { pageIndex, phase } = flow;

  if (event === "stopped") {
    return { pageIndex, phase: "done" };
  }

  // Skip Part A (ADR-055): from Sample A once it has started until Part A finishes, to the wait before
  // Sample B. Before Sample A starts, or once Part A is finished, it changes nothing.
  if (event === "skipped") {
    return canSkipPartA(flow) ? { pageIndex: 2, phase: "waiting" } : flow;
  }

  // A Pause: back to the wait before the part, which is given again from its instructions after Continue.
  if (event === "restarted") {
    const part = partToRestart(flow);
    return part === null ? flow : { pageIndex: pages.indexOf(part), phase: "waiting" };
  }

  if (event === "released" && phase === "waiting") {
    return { pageIndex, phase: "instructions" };
  }

  if (event === "clicksEnabled" && phase === "instructions") {
    return { pageIndex, phase: pages[pageIndex].startsWith("sample") ? "practice" : "test" };
  }

  if (event === "pageCompleted" && (phase === "practice" || phase === "test")) {
    return { pageIndex, phase: "finished" };
  }

  if (event === "timeUp" && phase === "test") {
    return { pageIndex, phase: "finished" };
  }

  if (event === "pauseOver" && phase === "finished") {
    return pageIndex === pages.length - 1
      ? { pageIndex, phase: "done" }
      : { pageIndex: pageIndex + 1, phase: "waiting" };
  }

  return flow;
}
