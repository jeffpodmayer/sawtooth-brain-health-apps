// Which spoken cue a wrong click on a sample gets: "You were at number 3. What is the next number?" (W7).
// Its id names the page and the last correct circle. Timed parts, and a wrong first click, have none: they keep
// the standard error response. Pure: same inputs, same answer.

const cuePrefix = { sampleA: "sae", sampleB: "sbe" } as const;

export function sampleCueId(page: string, lastCorrect: string | undefined): string | null {
  if (lastCorrect === undefined || !(page in cuePrefix)) {
    return null;
  }

  return `${cuePrefix[page as keyof typeof cuePrefix]}-${lastCorrect}`;
}
