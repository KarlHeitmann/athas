import { useEffect, useMemo, useRef } from "react";
import { useEditorDecorationsStore } from "@/stores/editor-decorations-store";
import { useEditorSearchStore } from "@/stores/editor-search-store";
import { useSearchResultsStore } from "@/stores/search-results-store";
import { calculateCursorPosition, calculateOffsetFromPosition } from "@/utils/editor-position";

export function searchDecorationsChangedEffect(lines: string[]) {
  const { addDecoration, removeDecoration } = useEditorDecorationsStore();

  const searchResults = useSearchResultsStore((state) => state.activePathsearchResults);

  const searchDecorations = useMemo(() => {
    return searchResults.map((result) => {
      const startOffset = calculateOffsetFromPosition(result.line, result.column, lines);
      const endColumn = result.column + result.match.length;
      const endOffset = calculateOffsetFromPosition(result.line, endColumn, lines);

      return {
        range: {
          start: {
            line: result.line,
            column: result.column,
            offset: startOffset,
          },
          end: { line: result.line, column: endColumn, offset: endOffset },
        },
        className: "search-highlight",
        type: "inline" as const,
        key: `search-${result.line}-${result.column}-${result.match}`,
      };
    });
  }, [searchResults, lines]);

  const searchDecorationIds = useRef<string[]>([]);
  const previousSearchDecorationsRef = useRef<typeof searchDecorations>([]);

  useEffect(() => {
    const decorationsChanged =
      searchDecorations.length !== previousSearchDecorationsRef.current.length ||
      searchDecorations.some((decoration, index) => {
        const prev = previousSearchDecorationsRef.current[index];
        return !prev || decoration.key !== prev.key;
      });

    if (!decorationsChanged) {
      return;
    }

    requestAnimationFrame(() => {
      searchDecorationIds.current.forEach((id) => removeDecoration(id));
      searchDecorationIds.current = [];

      searchDecorations.forEach((decoration) => {
        const decorationId = addDecoration(decoration);
        searchDecorationIds.current.push(decorationId);
      });

      previousSearchDecorationsRef.current = searchDecorations;
    });

    return () => {
      searchDecorationIds.current.forEach((id) => removeDecoration(id));
      searchDecorationIds.current = [];
    };
  }, [searchDecorations, addDecoration, removeDecoration]);
}

export function inEditorSearchDecorationsChangedEffect(lines: string[]) {
  const { addDecoration, removeDecoration } = useEditorDecorationsStore();

  const inEditorSearchMatches = useEditorSearchStore.use.searchMatches();
  const inEditorSearchDecorations = useMemo(() => {
    return inEditorSearchMatches.map((match) => {
      const startPos = calculateCursorPosition(match.start, lines);
      const endPos = calculateCursorPosition(match.end, lines);

      return {
        range: {
          start: {
            line: startPos.line,
            column: startPos.column,
            offset: match.start,
          },
          end: {
            line: endPos.line,
            column: endPos.column,
            offset: match.end,
          },
        },
        className: "search-highlight",
        type: "inline" as const,
        key: `editor-search-${match.start}-${match.end}`,
      };
    });
  }, [inEditorSearchMatches, lines]);

  const inEditorSearchDecorationIds = useRef<string[]>([]);
  const previousInEditorSearchDecorationsRef = useRef<typeof inEditorSearchDecorations>([]);
  useEffect(() => {
    const decorationsChanged =
      inEditorSearchDecorations.length !== previousInEditorSearchDecorationsRef.current.length ||
      inEditorSearchDecorations.some((decoration, index) => {
        const prev = previousInEditorSearchDecorationsRef.current[index];
        return !prev || decoration.key !== prev.key;
      });

    if (!decorationsChanged) {
      return;
    }

    requestAnimationFrame(() => {
      inEditorSearchDecorationIds.current.forEach((id) => removeDecoration(id));
      inEditorSearchDecorationIds.current = [];

      inEditorSearchDecorations.forEach((decoration) => {
        const decorationId = addDecoration(decoration);
        inEditorSearchDecorationIds.current.push(decorationId);
      });

      previousInEditorSearchDecorationsRef.current = inEditorSearchDecorations;
    });

    return () => {
      inEditorSearchDecorationIds.current.forEach((id) => removeDecoration(id));
      inEditorSearchDecorationIds.current = [];
    };
  }, [inEditorSearchDecorations, addDecoration, removeDecoration]);
}
