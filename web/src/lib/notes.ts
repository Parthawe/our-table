import { acceptsNoteResponse } from "./encounter.ts";
import type { NoteRequest, State } from "./encounter.ts";
import { earlierPlate, originFor, ownPlate, seat } from "./sample-data.ts";

export function readSampleNote(state: State, request: NoteRequest) {
  if (!acceptsNoteResponse(state, request)) return null;
  const note = request.note;
  if (note.view === "personal") {
    const detail = ownPlate.food_details.find((item) => item.id === note.component_id);
    if (!detail || note.contribution_id !== ownPlate.id) return null;
    const origin = originFor(ownPlate, detail.source_slot);
    return {
      title: detail.label,
      label: "Sample paraphrases",
      sections: [
        { title: `From the ${seat(origin.slot).toLowerCase()}'s story`, text: origin.summary },
        { title: `What the ${seat(origin.listener!.slot).toLowerCase()} noticed`, text: origin.listener!.text },
      ],
      explanation: ownPlate.story_traces.find((trace) => trace.component_id === detail.id && trace.kind === "explanation")?.text ?? ownPlate.combination_explanation,
    };
  }
  if (note.contribution_id !== earlierPlate.id) return null;
  return {
    title: note.view === "archive_origins" ? "How this plate began" : "Soup and bread",
    label: "Fictional example · no actual visitor records",
    sections: note.view === "archive_origins" ? earlierPlate.origins.map((origin, index) => ({
      title: `Story ${origin.slot} · ${index === 0 ? "Soup" : "Bread"}`,
      text: origin.summary,
    })) : [],
    explanation: note.view === "archive_origins" ? earlierPlate.combination_explanation : "Soup and bread, brought together from two memories.",
  };
}
