import { earlierPlate, ownFood, ownPlate, turns } from "./sample-data.ts";
import type { Turn } from "./sample-data.ts";

export type Stage = "warmup" | "notice" | Turn | "reveal" | "naming" | "complete" | "finished" | "incomplete" | "ended";
export type Note = { view: "personal"; contribution_id: string; component_id: string } |
  { view: "archive_overview" | "archive_origins"; contribution_id: string };
export type Selection = {
  schema_version: "1.0.0";
  record_kind: "table_selection";
  active_contribution_id: string;
  selected_archive_id: string | null;
  view: "our_plate" | "archive";
  request_revision: number;
  note: Note | null;
  keepsake_target_id: null;
};
export type State = {
  run: number;
  stage: Stage;
  capture: "stopped";
  shown: boolean;
  completedTurns: Turn[];
  food: typeof ownFood | null;
  mealRevision: number;
  storyRevision: number;
  storyVisible: boolean;
  named: boolean;
  endPending: boolean;
  missingTurn: Turn | null;
  selection: Selection;
};

export function initialState(run = 0): State {
  return {
    run, stage: "warmup", capture: "stopped", shown: false, completedTurns: [],
    food: null, mealRevision: 0, storyRevision: 0, storyVisible: true,
    named: false, endPending: false, missingTurn: null,
    selection: {
      schema_version: "1.0.0", record_kind: "table_selection",
      active_contribution_id: ownPlate.id, selected_archive_id: null,
      view: "our_plate", request_revision: 1, note: null, keepsake_target_id: null,
    },
  };
}

export function isTurn(stage: Stage): stage is Turn { return stage in turns; }
export function hasResult(state: State) { return ["reveal", "naming", "complete", "finished"].includes(state.stage); }
export function canBrowse(state: State) { return state.named && ["complete", "finished"].includes(state.stage) && state.capture === "stopped"; }

function selection(state: State, patch: Partial<Selection>): State {
  return { ...state, selection: { ...state.selection, ...patch, request_revision: state.selection.request_revision + 1 } };
}

export type NoteRequest = { run: number; revision: number; note: Note };
export function currentNoteRequest(state: State): NoteRequest | null {
  return state.selection.note ? { run: state.run, revision: state.selection.request_revision, note: state.selection.note } : null;
}

// Shared acceptance check for the synchronous fixture reader and any later adapter.
// Closing, selecting, returning, or resetting invalidates an old response.
export function acceptsNoteResponse(state: State, request: NoteRequest): boolean {
  const note = state.selection.note;
  return !!note && request.run === state.run && request.revision === state.selection.request_revision &&
    note.contribution_id === request.note.contribution_id && note.view === request.note.view &&
    (note.view !== "personal" || (request.note.view === "personal" && note.component_id === request.note.component_id));
}

export function visibleTraces(state: State) {
  return ownPlate.story_traces.filter((trace) =>
    trace.kind === "phrase" && state.completedTurns.includes(trace.listener_slot === "A" ? "listening_a" : "listening_b"));
}

export type Action =
  | { type: "continue"; expected: Stage }
  | { type: "show" | "done" | "pass"; expected: Turn }
  | { type: "name" | "named" | "browse" | "select_earlier" | "origins" | "overview" | "close_note" | "return" | "toggle_layer" | "finish" | "ask_end" | "cancel_end" | "end" | "reset" }
  | { type: "detail"; id: string };

export function reduceEncounter(state: State, action: Action): State {
  if (action.type === "reset") return initialState(state.run + 1);
  if (action.type === "cancel_end") return { ...state, endPending: false };
  if (action.type === "end") return state.endPending ? selection({ ...state, stage: "ended", endPending: false }, { note: null, selected_archive_id: null, view: "our_plate" }) : state;
  if (state.endPending) return state;
  switch (action.type) {
    case "ask_end": return hasResult(state) || state.stage === "ended" ? state : { ...state, endPending: true };
    case "continue": {
      if (state.stage !== action.expected) return state;
      if (state.stage === "warmup") return { ...state, stage: "notice" };
      if (state.stage === "notice") return { ...state, stage: "meal_a" };
      return state;
    }
    case "show": return state.stage === action.expected ? { ...state, shown: true } : state;
    case "pass": return state.stage === action.expected ? { ...state, stage: "incomplete", missingTurn: action.expected, shown: false } : state;
    case "done": {
      if (state.stage !== action.expected || !state.shown) return state;
      const completedTurns = [...state.completedTurns, action.expected];
      const next: Record<Turn, Stage> = { meal_a: "meal_b", meal_b: "listening_a", listening_a: "listening_b", listening_b: "reveal" };
      return {
        ...state, stage: next[action.expected], shown: false, completedTurns,
        food: action.expected === "meal_b" ? ownFood : state.food,
        mealRevision: action.expected === "meal_b" ? 1 : state.mealRevision,
        storyRevision: action.expected.startsWith("listening") ? state.storyRevision + 1 : state.storyRevision,
      };
    }
    case "toggle_layer": return hasResult(state) && state.selection.view === "our_plate" ? { ...state, storyVisible: !state.storyVisible } : state;
    case "detail": {
      if (!hasResult(state) || state.selection.view !== "our_plate" || !ownPlate.food_details.some((detail) => detail.id === action.id)) return state;
      return selection(state, { note: { view: "personal", contribution_id: ownPlate.id, component_id: action.id } });
    }
    case "close_note": return state.selection.note ? selection(state, { note: null }) : state;
    case "name": return state.stage === "reveal" ? selection({ ...state, stage: "naming" }, { note: null }) : state;
    case "named": return state.stage === "naming" ? { ...state, stage: "complete", named: true } : state;
    case "finish": return canBrowse(state) ? selection({ ...state, stage: "finished" }, { view: "our_plate", selected_archive_id: null, note: null }) : state;
    case "browse": return canBrowse(state) ? selection(state, { view: "archive", selected_archive_id: earlierPlate.id, note: null }) : state;
    case "select_earlier": return canBrowse(state) && state.selection.view === "archive" ? selection(state, { selected_archive_id: earlierPlate.id, note: { view: "archive_overview", contribution_id: earlierPlate.id } }) : state;
    case "origins": case "overview": {
      if (!canBrowse(state) || state.selection.view !== "archive" || !state.selection.note) return state;
      return selection(state, { note: { view: action.type === "origins" ? "archive_origins" : "archive_overview", contribution_id: earlierPlate.id } });
    }
    case "return": return state.selection.view === "archive" ? selection(state, { view: "our_plate", selected_archive_id: null, note: null }) : state;
  }
}
