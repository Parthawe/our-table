// App-local display data only. These are invented paraphrases, not transcripts,
// approved visitor stories, or the forthcoming contracts/** schema.
export const samplePlate = {
  id: "demo",
  label: "Untitled sample plate",
  composition: "Lemon rice beside lentils with fried onions.",
  stories: [
    {
      id: "sample-a",
      speaker: "Person A",
      meal: "Lemon rice packed for a train journey by an uncle.",
      listener: "Person B",
      response: "The careful packing stayed with them because it made the journey feel looked after.",
    },
    {
      id: "sample-b",
      speaker: "Person B",
      meal: "Lentils with fried onions cooked with a cousin after work.",
      listener: "Person A",
      response: "The time spent cooking together stayed with them more than the recipe.",
    },
  ],
} as const;
