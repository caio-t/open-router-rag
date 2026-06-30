// embeddings.js — Local embeddings using transformers.js (free, no API key)
// Model: all-MiniLM-L6-v2 (384 dimensions, ~23MB, downloads on first run)

import { pipeline } from "@xenova/transformers";

let extractor = null;

async function getExtractor() {
  if (!extractor) {
    console.log("⏳ Loading embedding model (first run downloads ~23MB)...");
    extractor = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
    console.log("✅ Embedding model ready");
  }
  return extractor;
}

export async function embed(text) {
  const ext = await getExtractor();
  const output = await ext(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}
