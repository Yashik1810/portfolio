import { portfolioFacts } from "./portfolio-facts.mjs";

const sentences = new Intl.Segmenter("en", { granularity: "sentence" });

export const publicPassages = new Map(Object.entries(portfolioFacts).flatMap(([source, note]) =>
  Array.from(sentences.segment(note.text), ({ segment }, index) =>
    [`${source}-${index + 1}`, { source, text: segment.trim() }]
  )
));
