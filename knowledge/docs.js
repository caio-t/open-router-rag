// knowledge/docs.js
// RAG using pgvector for semantic similarity search.
// If the database is unavailable, warns the client with a 10s retry interval.

import { pool } from "../db.js";
import { embed } from "../embeddings.js";

async function vectorSearch(query, topK = 2) {
  const embedding = await embed(query);
  const vector = `[${embedding.join(",")}]`;

  const { rows } = await pool.query(
    `SELECT id, title, content,
            1 - (embedding <=> $1::vector) AS similarity
     FROM knowledge_docs
     ORDER BY embedding <=> $1::vector
     LIMIT $2`,
    [vector, topK]
  );

  return rows;
}

export async function retrieveRelevantDocs(query, topK = 2) {
  try {
    const results = await vectorSearch(query, topK);
    if (results.length > 0) {
      console.log(`🔍 pgvector search (similarities: ${results.map(r => r.similarity.toFixed(3)).join(", ")})`);
    }
    return { docs: results };
  } catch (err) {
    console.error("❌ Database unavailable:", err.message);
    return {
      docs: [],
      error: "Knowledge base is currently unavailable. Please try again in 10 seconds.",
      retryIn: 10
    };
  }
}
