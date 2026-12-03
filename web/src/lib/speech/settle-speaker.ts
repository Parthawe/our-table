// Keep recognition delivery time separate from the turn shown to the next person.
export async function settleSpeaker(step: {
  finish: () => Promise<unknown>;
  isCurrent: () => boolean;
  consume: () => void;
  advance: () => void;
}) {
  await step.finish();
  if (!step.isCurrent()) return;
  step.consume();
  step.advance();
}
