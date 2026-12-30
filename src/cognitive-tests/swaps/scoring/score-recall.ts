// Turns the recall part's answer log into its score (SPEC: Recall screen, Scoring).
// Pure: replays every answer, so the server can re-check it from the raw log. Recall has no time limit (SW8):
// it ends when the client clicks Finished, or at an administrator's stop.

import { keyNumbers } from "./form-a.ts";

// What scoring reads from a recall log entry. timeMs counts from the end of the instruction.
export type LoggedRecallAnswer = {
  timeMs: number;
  symbol: string;
  number: number;
};

export type GivenRecallScore = {
  status: "completed" | "stopped";
  correct: number;
  blank: number;
};

export type RecallScore = GivenRecallScore | { status: "notGiven" };

const correctNumbers = new Map<string, number>(Object.entries(keyNumbers));

// What the log comes to once the rules are applied: each answered symbol's final number.
export type RecallReplay = {
  status: GivenRecallScore["status"];
  finalAnswers: ReadonlyMap<string, number>;
};

export function replayRecall(
  answers: readonly LoggedRecallAnswer[],
  stoppedAtMs: number | null,
): RecallReplay {
  const stopped = stoppedAtMs !== null;
  const cutoffMs = stoppedAtMs ?? Infinity;

  const finalAnswers = new Map<string, number>();

  for (const answer of answers) {
    if (answer.timeMs > cutoffMs || !correctNumbers.has(answer.symbol)) {
      continue;
    }

    finalAnswers.set(answer.symbol, answer.number);
  }

  return { status: stopped ? "stopped" : "completed", finalAnswers };
}

export function scoreRecall(
  answers: readonly LoggedRecallAnswer[],
  stoppedAtMs: number | null,
): GivenRecallScore {
  const { status, finalAnswers } = replayRecall(answers, stoppedAtMs);

  let correct = 0;

  for (const [symbol, number] of finalAnswers) {
    if (number === correctNumbers.get(symbol)) {
      correct += 1;
    }
  }

  return {
    status,
    correct,
    blank: correctNumbers.size - finalAnswers.size,
  };
}
