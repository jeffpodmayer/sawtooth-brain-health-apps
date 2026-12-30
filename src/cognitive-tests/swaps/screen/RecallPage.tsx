// Draws the SWAPS recall screen: the 7 symbols in recall-form order, with no key and no grid.
// Only the row of symbols is drawn, so the number pad and Finished sit right under it.

import type { PointerEvent } from "react";
import { recallOrder } from "../scoring/form-a";
import { pageSize, recallArea, recallPosition, recallSelectionSize, recallSymbolSize } from "./form-layout";
import type { Answers } from "./selection";
import SymbolShape from "./SymbolShape";

const places = recallOrder.map((_, index) => index + 1);

type RecallPageProps = {
  answers: Answers;
  selected: number | null;
  allHighlighted?: boolean;
  // True while the symbols can be pressed; they show a hand pointer.
  pressable?: boolean;
  onSymbolPress?: (place: number) => void;
};

// A square around a symbol, the same size for the outline and the area that can be pressed.
function selectionSquare(place: number) {
  const { x, y } = recallPosition(place);

  return { x: x - recallSelectionSize / 2, y: y - recallSelectionSize / 2, width: recallSelectionSize, height: recallSelectionSize };
}

function RecallPage({ answers, selected, allHighlighted = false, pressable = false, onSymbolPress }: RecallPageProps) {
  const outlined = allHighlighted ? places : places.filter((place) => place === selected);

  function handlePointerDown(event: PointerEvent<SVGRectElement>, place: number) {
    // On a Mac, Ctrl + click is a right-click.
    if (event.button !== 0 || event.ctrlKey) {
      return;
    }

    onSymbolPress?.(place);
  }

  return (
    <svg
      viewBox={`0 ${recallArea.y} ${pageSize.width} ${recallArea.height}`}
      className="block w-full max-w-4xl fill-ink select-none"
    >
      {/* The tint sits under the symbols, so they stay crisp; the outline goes on top. */}
      {outlined.map((place) => (
        <rect key={place} {...selectionSquare(place)} rx={8} className="fill-accent/20" />
      ))}

      {recallOrder.map((symbol, index) => (
        <SymbolShape key={symbol} symbol={symbol} {...recallPosition(index + 1)} size={recallSymbolSize} number={answers.get(index + 1) ?? null} solid={outlined.includes(index + 1)} />
      ))}

      {outlined.map((place) => (
        <rect key={place} {...selectionSquare(place)} rx={8} strokeWidth={2.5} className="fill-none stroke-accent" />
      ))}

      {places.map((place) => (
        <rect
          key={place}
          {...selectionSquare(place)}
          fill="transparent"
          className={pressable ? "cursor-pointer" : undefined}
          onPointerDown={(event) => handlePointerDown(event, place)}
        />
      ))}
    </svg>
  );
}

export default RecallPage;
