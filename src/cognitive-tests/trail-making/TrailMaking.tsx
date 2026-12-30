// Runs all four pages in order, then hands the result to the shared layer. Each page's instructions
// play first, with their arrows (SPEC: Voice and arrows). Correct clicks draw lines; wrong clicks
// get the full error response (SPEC: Errors). At the hold before each page, the wait screen shows until
// the administrator's Continue (ADR-050, ADR-059).
// Shows a message instead if the screen is too small.

import { useEffect, useReducer, useRef, useState } from "react";
import { withAudioLog } from "../../shared/audio-log";
import { createAudioPlayer, readyInTime } from "../../shared/audio-player";
import { browserFrom } from "../../shared/browser-info";
import { elapsedClock, realClock } from "../../shared/clock";
import { recordFocus, type FocusLogEntry } from "../../shared/focus-log";
import { runScript } from "../../shared/run-script";
import type { TestProps } from "../../shared/test-module";
import { checkScript, type ActionLine, type SpokenLine } from "../../shared/test-script";
import { buildSheet } from "./sheet/build-sheet";
import { findCircleAt } from "./screen/find-circle";
import { judgeClick, type ClickOutcome } from "./scoring/judge-click";
import { expectedOrder } from "./scoring/order";
import { canSkipPartA, nextFlow, pages, partToRestart, startFlow } from "./scoring/page-flow";
import { pageLayouts, type Point } from "./screen/page-layouts";
import { sampleCueId } from "./screen/sample-cue";
import type { LoggedClick } from "./scoring/score-part";
import { scoreTest, sectionScores, type SkipPoint, type StopPoint } from "./scoring/score-test";
import { isScreenLargeEnough, pageScale } from "./screen/screen-check";
import script from "./script.json";
import { testId, testVersion } from "./test-info";
import { timeLimitMs } from "./scoring/time-limits";
import TrailPage, { type DemoStep, type WrongLine } from "./screen/TrailPage";
import WaitScreen from "../../shared/screens/WaitScreen";

const arrowHoldMs = 1500;
const pagePauseMs = 1500;
// The samples' demonstration (W6): how long the arrow between two circles shows before its line draws,
// and how long the line takes to draw (the draw-line animation in index.css).
const demoArrowMs = 800;
const demoDrawMs = 600;
const sections = checkScript(script).sections;
const errorLines = sections.error;
const sampleErrorLines = sections.sampleError;
const spokenLines = Object.values(sections)
  .flat()
  .filter((line): line is SpokenLine => line.type === "spoken");

// In this test's script.json, an arrow line also names the circle it points to; an arrowBetween or
// demoLine line names the circle it starts from too; a pause line says how long.
type ArrowLine = ActionLine & { target: string };
type BetweenLine = ArrowLine & { from: string };
type PauseLine = ActionLine & { ms: number };

// A logged click as saved in rawData. Scoring reads only the LoggedClick fields.
type RecordedClick = LoggedClick & Point & { outcome: ClickOutcome };

type TooSmallEntry = { part: "partA" | "partB"; startedMs: number; endedMs: number | null };

// Time on the page's running clock: a timed part's from the end of "Begin.", or a sample's from when its clicks
// were allowed. Null when no clock is running (instructions, pauses and holds).
function runningClockMs(
  timedPart: string | null,
  phase: string,
  timerStartedAt: number | null,
  sampleStartedAt: number | null,
): number | null {
  if (timedPart !== null && timerStartedAt !== null) return realClock.now() - timerStartedAt;
  if (phase === "practice" && sampleStartedAt !== null) return realClock.now() - sampleStartedAt;
  return null;
}

function checkScreen() {
  return isScreenLargeEnough(window.innerWidth, window.innerHeight);
}

function TrailMaking({
  sequenceId,
  stopRequested,
  holdsReleased,
  skipRequested,
  onHoldReached,
  onTimedPartStarted,
  onTimedPartEnded,
  onSectionScored,
  onComplete,
  onLoadFailed,
}: TestProps) {
  const [startedAt] = useState(() => new Date().toISOString());
  const handedOver = useRef(false);
  const [testClock] = useState(() => elapsedClock(realClock));
  const [player] = useState(() => withAudioLog(createAudioPlayer("trail-making", spokenLines), testClock));
  const [screenOk, setScreenOk] = useState(checkScreen);
  const [{ pageIndex, phase }, dispatchFlow] = useReducer(nextFlow, startFlow);
  const [connected, setConnected] = useState<readonly string[]>([]);
  const [wrongLines, setWrongLines] = useState<readonly WrongLine[]>([]);
  const [arrowOn, setArrowOn] = useState<string | null>(null);
  const [arrowBetweenOn, setArrowBetweenOn] = useState<DemoStep | null>(null);
  const [demoLines, setDemoLines] = useState<readonly DemoStep[]>([]);
  const [lastWrong, setLastWrong] = useState<string | null>(null);
  // A new page starts blank, before it's ever drawn. Without this, Skip Part A would carry Sample A's or Part A's
  // lines and arrows onto Sample B, whose layout has no circle 5 and up, and the page would fail to draw.
  // A Pause (the released count dropping, ADR-062) clears it the same way, since the part may stay on this page.
  const [marksPageIndex, setMarksPageIndex] = useState(pageIndex);
  const [marksReleased, setMarksReleased] = useState(holdsReleased);
  if (marksPageIndex !== pageIndex || marksReleased !== holdsReleased) {
    setMarksPageIndex(pageIndex);
    setMarksReleased(holdsReleased);
    setConnected([]);
    setWrongLines([]);
    setArrowOn(null);
    setArrowBetweenOn(null);
    setDemoLines([]);
    setLastWrong(null);
  }
  const correcting = useRef(false);
  // Each error response gets a number. A correct click, a stop, a skip or leaving the test moves it on, so a
  // response that's waiting (the sample cue's pause) knows to say nothing more.
  const correctionRun = useRef(0);
  const timerStartedAt = useRef<number | null>(null);
  // When the current sample's clicks were allowed: its clock, for sample scores (no time limit).
  const sampleStartedAt = useRef<number | null>(null);
  const clickLogs = useRef<Record<(typeof pages)[number], RecordedClick[]>>({
    sampleA: [],
    partA: [],
    sampleB: [],
    partB: [],
  });
  const sheets = useRef<Record<string, string>>({});
  const screens = useRef<Partial<Record<"partA" | "partB", { width: number; height: number; scale: number }>>>({});
  const focusLog = useRef<FocusLogEntry[]>([]);
  const tooSmallLog = useRef<TooSmallEntry[]>([]);
  const stopPoint = useRef<StopPoint | null>(null);
  const skipPoint = useRef<SkipPoint | null>(null);
  // Each Pause that sent a timed part back to its wait (ADR-062), on the test's clock. The attempt itself isn't kept.
  const restarts = useRef<{ part: "partA" | "partB"; atMs: number }[]>([]);
  const releasedBefore = useRef(holdsReleased);
  // The part a Pause threw away, until Continue gives it again: a stop meanwhile finds it not given.
  const pausedPart = useRef<"partA" | "partB" | null>(null);

  const layout = pageLayouts[pages[pageIndex]];
  const order = expectedOrder[pages[pageIndex]];
  const page = pages[pageIndex];

  // The part whose clock is running. Null during the instructions, the samples and the pause.
  const timedPart = phase === "test" && (page === "partA" || page === "partB") ? page : null;

  // The hold before each page is its number in the test's holds list (test-info.ts): Sample A is 1.
  const hold = phase === "waiting" ? pageIndex + 1 : null;

  // Skip Part A (ADR-055) applies from Sample A until Part A finishes. Once acted on, the test is past Part A,
  // so it never applies twice. Until then Continue mustn't start Part A, since the skip's holds arrive in the
  // same answer from the server. During Part A itself, leaving the page stops its clock and its time limit.
  const skipPending = skipRequested === "partA" && canSkipPartA({ pageIndex, phase });

  useEffect(() => {
    function recheck() {
      setScreenOk(checkScreen());
    }

    window.addEventListener("resize", recheck);
    return () => window.removeEventListener("resize", recheck);
  }, []);

  // Reads this page's instructions. Waits for a big enough screen, because the arrows are part
  // of them. If the screen gets too small partway, the voice stops and they start again.
  useEffect(() => {
    if (!screenOk || phase !== "instructions") {
      return;
    }

    const lines = sections[pages[pageIndex]];
    let cancelled = false;
    let holdTimer: number | undefined;
    const waitTimers: number[] = [];

    // A wait the script's next line holds for. Cleared with the effect, so a stop or skip ends it.
    function wait(ms: number) {
      return new Promise<void>((resolve) => {
        waitTimers.push(window.setTimeout(resolve, ms));
      });
    }

    // The demonstration lines go too, so the client draws every line of the sample themselves.
    function enableClicks() {
      setArrowOn(null);
      setArrowBetweenOn(null);
      setDemoLines([]);
      dispatchFlow("clicksEnabled");
    }

    function handleAction(line: ActionLine) {
      if (line.action === "arrow") {
        setArrowBetweenOn(null);
        setArrowOn((line as ArrowLine).target);
      }

      if (line.action === "arrowBetween") {
        const { from, target } = line as BetweenLine;
        setArrowOn(null);
        setArrowBetweenOn({ from, to: target });
      }

      // The arrow shows for a moment, then gives way to the line drawing itself along it.
      if (line.action === "demoLine") {
        const { from, target } = line as BetweenLine;

        return wait(demoArrowMs).then(() => {
          if (cancelled) return;
          setArrowBetweenOn(null);
          setDemoLines((current) => [...current, { from, to: target }]);
          return wait(demoDrawMs);
        });
      }

      if (line.action === "pause") {
        return wait((line as PauseLine).ms);
      }

      if (line.action === "startTimer") {
        timerStartedAt.current = realClock.now();
      }

      if (line.action === "enableClicks") {
        const previous = lines[lines.indexOf(line) - 1];

        // With no speech after it, an arrow would vanish the moment it appeared.
        if (previous.type === "action" && previous.action === "arrow") {
          holdTimer = window.setTimeout(enableClicks, arrowHoldMs);
        } else {
          enableClicks();
        }
      }
    }

    async function readInstructions() {
      try {
        await readyInTime(player);
      } catch {
        if (!cancelled) onLoadFailed();
        return;
      }

      if (!cancelled) {
        // A fresh page. Normally the pause after the last page or Skip Part A cleared it already; this
        // also covers instructions starting again after the screen was too small.
        setArrowOn(null);
        setArrowBetweenOn(null);
        setDemoLines([]);
        setConnected([]);
        setWrongLines([]);
        setLastWrong(null);
        await runScript(lines, player, handleAction);
      }
    }

    readInstructions();

    return () => {
      cancelled = true;
      window.clearTimeout(holdTimer);
      waitTimers.forEach((timer) => window.clearTimeout(timer));
      player.stop();
    };
  }, [player, pageIndex, screenOk, phase, onLoadFailed]);

  // Ends a timed part at its limit. Finishing first clears this, because timedPart goes back to null.
  useEffect(() => {
    if (timedPart === null) {
      return;
    }

    const limitTimer = window.setTimeout(() => {
      player.stop();
      setArrowOn(null);
      dispatchFlow("timeUp");
    }, timeLimitMs[timedPart]);

    return () => window.clearTimeout(limitTimer);
  }, [player, timedPart]);

  // Notes the screen each timed part was shown on, since a window can change between parts.
  useEffect(() => {
    if (timedPart !== null) {
      const { innerWidth: width, innerHeight: height } = window;
      screens.current[timedPart] = { width, height, scale: pageScale(width, height) };
    }
  }, [timedPart]);

  useEffect(() => recordFocus(testClock, focusLog.current), [testClock]);

  // A sample's clock starts when its clicks are allowed, at the end of its instructions.
  useEffect(() => {
    if (phase === "practice") {
      sampleStartedAt.current = realClock.now();
    }
  }, [phase, pageIndex]);

  // Tells the shared layer about each hold, so the dashboard can show Continue.
  useEffect(() => {
    if (hold !== null) {
      onHoldReached(hold);
    }
  }, [hold, onHoldReached]);

  // Skip Part A: notes where it found the test, keeps the page as it stood if the client was working on it,
  // and goes to the wait before Sample B, which shows the wait screen like every other hold. During the
  // timed Part A, what was done is kept as a stop with code 996; earlier, Part A is not given (996).
  // The page is cleared by the reset on a new page, above.
  useEffect(() => {
    if (!skipPending) {
      return;
    }

    const stoppedAtMs = runningClockMs(timedPart, phase, timerStartedAt.current, sampleStartedAt.current);
    skipPoint.current = { page: page as SkipPoint["page"], phase, stoppedAtMs };

    if (phase === "practice" || phase === "test") {
      sheets.current[page] = buildSheet(layout, connected, wrongLines);
    }

    player.stop();
    endCorrection();
    dispatchFlow("skipped");
    // The skip settles Sample A and Part A, so their rows fill on the dashboard straight away (ADR-058).
    onSectionScored(sectionScores(clickLogs.current, "partA", skipPoint.current));
  }, [skipPending, page, phase, timedPart, layout, connected, wrongLines, player, onSectionScored]);

  // Pause (ADR-062): the released count drops, from a timed part to the wait before it. The part's attempt is
  // thrown away (its clicks, sheet, clock and any too-small notes), the voice and any error response stop, and
  // the test goes back to that wait, which reports the hold again. Continue then gives the part from its
  // instructions. The finished sample is kept.
  useEffect(() => {
    const dropped = holdsReleased < releasedBefore.current;
    releasedBefore.current = holdsReleased;
    const part = partToRestart({ pageIndex, phase });

    // A stop that arrived with the Pause still finds the part thrown away (the stop effect, below, reads pausedPart).
    if (!dropped || part === null) {
      return;
    }

    player.stop();
    endCorrection();
    pausedPart.current = part;
    clickLogs.current[part] = [];
    delete sheets.current[part];
    delete screens.current[part];
    timerStartedAt.current = null;
    tooSmallLog.current = tooSmallLog.current.filter((entry) => entry.part !== part);
    restarts.current.push({ part, atMs: testClock.now() });
    dispatchFlow("restarted");
  }, [holdsReleased, pageIndex, phase, player, testClock]);

  // Continue: starts the held page's instructions.
  useEffect(() => {
    if (hold !== null && holdsReleased >= hold && !skipPending) {
      pausedPart.current = null;
      dispatchFlow("released");
    }
  }, [hold, holdsReleased, skipPending]);

  // Tells the shared layer when a timed part's clock starts and stops, for the dashboard's counter.
  // A stop or the end of the test ends it too, since timedPart goes back to null.
  useEffect(() => {
    if (timedPart === null) {
      return;
    }

    onTimedPartStarted(timedPart);
    return () => onTimedPartEnded(timedPart);
  }, [timedPart, onTimedPartStarted, onTimedPartEnded]);

  // Notes when the too-small message covers a timed part. The clock keeps running underneath.
  useEffect(() => {
    if (timedPart === null || screenOk) {
      return;
    }

    const entry: TooSmallEntry = { part: timedPart, startedMs: testClock.now(), endedMs: null };
    tooSmallLog.current.push(entry);

    return () => {
      entry.endedMs = testClock.now();
    };
  }, [screenOk, testClock, timedPart]);

  // Keeps each page's sheet as it ended, before the pause clears the page: the timed parts, and the samples
  // too, in case the clinic needs them (ADR-055).
  useEffect(() => {
    if (phase === "finished") {
      sheets.current[page] = buildSheet(layout, connected, wrongLines);
    }
  }, [phase, page, layout, connected, wrongLines]);

  // Sends the finished sections' scores as each page finishes, for the dashboard's live table (ADR-058).
  useEffect(() => {
    if (phase === "finished") {
      onSectionScored(sectionScores(clickLogs.current, page, skipPoint.current));
    }
  }, [phase, page, onSectionScored]);

  // An administrator's stop. Notes where the test was and keeps the sheet as it stood, then ends the
  // test. Moving to "done" turns clicks off, clears the timers and hands over the result.
  useEffect(() => {
    if (!stopRequested || phase === "done") {
      return;
    }

    const stoppedAtMs = runningClockMs(timedPart, phase, timerStartedAt.current, sampleStartedAt.current);

    // A part a Pause threw away is not given: the stop finds it at its wait, with nothing kept (ADR-062).
    if (pausedPart.current !== null) {
      stopPoint.current = { page: pausedPart.current, phase: "waiting", stoppedAtMs: null };
    } else {
      stopPoint.current = { page, phase, stoppedAtMs };

      // The page as it stood, if the client was working on it: a timed part or a sample.
      if (phase === "practice" || phase === "test") {
        sheets.current[page] = buildSheet(layout, connected, wrongLines);
      }
    }

    player.stop();
    endCorrection();
    dispatchFlow("stopped");
  }, [stopRequested, phase, page, timedPart, layout, connected, wrongLines, player]);

  // Leaves a finished page on screen for a moment, then clears it and moves to the hold before the
  // next one, which shows the wait screen until Continue.
  useEffect(() => {
    if (phase !== "finished") {
      return;
    }

    const pauseTimer = window.setTimeout(() => {
      setConnected([]);
      setWrongLines([]);
      setArrowOn(null);
      setLastWrong(null);
      dispatchFlow("pauseOver");
    }, pagePauseMs);

    return () => window.clearTimeout(pauseTimer);
  }, [phase]);

  // Leaving the test ends any error response still waiting.
  useEffect(() => {
    const runs = correctionRun;
    return () => {
      runs.current += 1;
    };
  }, []);

  // Hands the result to the shared layer. The ref keeps it to once, even if the parent redraws.
  useEffect(() => {
    if (phase !== "done" || handedOver.current) {
      return;
    }

    handedOver.current = true;
    onComplete({
      testId,
      testVersion,
      sequenceId,
      startedAt,
      completedAt: new Date().toISOString(),
      scores: scoreTest(clickLogs.current, stopPoint.current, skipPoint.current),
      rawData: {
        clicks: clickLogs.current,
        stop: stopPoint.current,
        skip: skipPoint.current,
        audio: player.log,
        screen: screens.current,
        browser: browserFrom(navigator.userAgent),
        focus: [...focusLog.current],
        tooSmall: tooSmallLog.current,
        restarts: restarts.current,
      },
      sheets: sheets.current,
    });
  }, [phase, onComplete, player, sequenceId, startedAt]);

  // Stops the error response where it is.
  function endCorrection() {
    correctionRun.current += 1;
    correcting.current = false;
  }

  // Plays the error response: on a sample, once a circle has been reached, the cue for it ("You were at number 3.
  // What is the next number?"), a pause, then "Please start here and continue." (W7); otherwise the script's
  // error section. A correct click stops the voice and ends it early.
  async function speakCorrection(arrowTarget: string, cueId: string | null) {
    correctionRun.current += 1;
    const run = correctionRun.current;
    const stillCurrent = () => correctionRun.current === run;
    const voice = { play: (id: string) => (stillCurrent() ? player.play(id) : Promise.resolve(false)) };
    correcting.current = true;

    await runScript(cueId === null ? errorLines : sampleErrorLines, voice, (line) => {
      if (!stillCurrent()) return;
      if (line.action === "arrow") setArrowOn(arrowTarget);
      if (line.action === "cue" && cueId !== null) return voice.play(cueId);
      if (line.action === "pause") {
        return new Promise<void>((resolve) => window.setTimeout(resolve, (line as PauseLine).ms));
      }
    });

    if (stillCurrent()) {
      correcting.current = false;
    }
  }

  function handlePress({ x, y }: Point) {
    if (phase !== "practice" && phase !== "test") {
      return;
    }

    const circle = findCircleAt(layout.circles, x, y);
    const outcome = circle === null ? "ignored" : judgeClick(order, connected.length, circle, lastWrong);

    // Every click on a page in progress is logged, samples too, timed from that page's clock.
    const clockMs = runningClockMs(timedPart, phase, timerStartedAt.current, sampleStartedAt.current);
    if (clockMs !== null) {
      clickLogs.current[page].push({ timeMs: clockMs, x, y, circle, outcome });
    }

    if (circle === null) {
      return;
    }

    const lastCorrect = connected.at(-1);

    if (outcome === "correct") {
      player.stop();
      endCorrection();
      setArrowOn(null);
      setLastWrong(null);
      const nowConnected = [...connected, circle];
      setConnected(nowConnected);

      if (nowConnected.length === order.length) {
        dispatchFlow("pageCompleted");
      }
    }

    if (outcome === "error") {
      setLastWrong(circle);

      if (lastCorrect !== undefined) {
        setWrongLines([...wrongLines, { from: lastCorrect, to: circle }]);
      }

      if (!correcting.current) {
        speakCorrection(lastCorrect ?? order[0], sampleCueId(page, lastCorrect));
      }
    }
  }

  if (!screenOk) {
    return (
      <main className="flex h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-4xl font-bold">This screen is too small for the test.</h1>
        <p>Please tell your administrator.</p>
      </main>
    );
  }

  // Every hold shows the wait screen, never the finished page (ADR-059).
  if (phase === "waiting") {
    return <WaitScreen />;
  }

  return (
    <TrailPage
      layout={layout}
      connected={connected}
      wrongLines={wrongLines}
      arrowOn={arrowOn}
      arrowBetweenOn={arrowBetweenOn}
      demoLines={demoLines}
      clickable={phase === "practice" || phase === "test"}
      onPress={handlePress}
    />
  );
}

export default TrailMaking;
