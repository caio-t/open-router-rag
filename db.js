// db.js
import pg from "pg";

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://campaignos:campaignos@localhost:5434/campaignos",
});

export async function initSchema() {
  const client = await pool.connect();
  try {
    await client.query("CREATE EXTENSION IF NOT EXISTS vector");
    await client.query(`
      CREATE TABLE IF NOT EXISTS knowledge_docs (
        id    TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        embedding vector(384)
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS campaigns (
        id          SERIAL PRIMARY KEY,
        name        TEXT NOT NULL UNIQUE,
        type        TEXT NOT NULL DEFAULT 'EMAIL',
        status      TEXT NOT NULL DEFAULT 'DRAFT',
        contacts    INT NOT NULL DEFAULT 0,
        scheduled_at TEXT,
        created_at  TEXT NOT NULL DEFAULT CURRENT_DATE::TEXT
      )
    `);
    // Index for fast cosine similarity search
    await client.query(`
      CREATE INDEX IF NOT EXISTS knowledge_docs_embedding_idx
      ON knowledge_docs
      USING ivfflat (embedding vector_cosine_ops)
      WITH (lists = 5)
    `);
    console.log("✅ Database schema ready");
  } finally {
    client.release();
  }
}

export { pool };
