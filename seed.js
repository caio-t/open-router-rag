// seed.js — Reads .md docs from docs/ folder, embeds them, and inserts into pgvector
// Run once: node seed.js

import "dotenv/config";
import fs from "fs";
import path from "path";
import { pool, initSchema } from "./db.js";
import { embed } from "./embeddings.js";

function loadDocs() {
  const docsDir = path.resolve("docs");
  const files = fs.readdirSync(docsDir).filter(f => f.endsWith(".md"));

  return files.map(file => {
    const content = fs.readFileSync(path.join(docsDir, file), "utf-8");
    const id = path.basename(file, ".md");

    // First line starting with "# " is the title
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : id;

    // Content is everything after the title line
    const body = titleMatch
      ? content.slice(content.indexOf("\n", content.indexOf(titleMatch[0])) + 1).trim()
      : content.trim();

    return { id, title, content: body };
  });
}

async function seed() {
  await initSchema();

  const docs = loadDocs();

  for (const doc of docs) {
    const text = `${doc.title}\n${doc.content}`;
    const embedding = await embed(text);
    const vector = `[${embedding.join(",")}]`;

    await pool.query(
      `INSERT INTO knowledge_docs (id, title, content, embedding)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE
         SET title = $2, content = $3, embedding = $4`,
      [doc.id, doc.title, doc.content, vector]
    );

    console.log(`📄 Embedded: ${doc.title}`);
  }

  console.log(`\n✅ Seeded ${docs.length} documents`);

  // Seed sample campaigns
  const campaigns = [
    { name: "Welcome Series", type: "EMAIL", status: "COMPLETED", contacts: 1200, createdAt: "2024-11-01" },
    { name: "Black Friday 2024", type: "EMAIL", status: "DRAFT", contacts: 8500, createdAt: "2024-11-10" },
  ];

  for (const c of campaigns) {
    await pool.query(
      `INSERT INTO campaigns (name, type, status, contacts, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (name) DO NOTHING`,
      [c.name, c.type, c.status, c.contacts, c.createdAt]
    );
    console.log(`📋 Campaign: ${c.name}`);
  }

  console.log(`✅ Seeded ${campaigns.length} sample campaigns`);
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
