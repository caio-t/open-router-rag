// routes/campaigns.js

import express from "express";
import { pool } from "../db.js";

export const router = express.Router();

const VALID_TYPES = ["EMAIL", "SMS", "PUSH", "WHATSAPP"];

// GET /api/campaigns — list all
router.get("/", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, name, type, status, contacts, scheduled_at AS \"scheduledAt\", created_at AS \"createdAt\" FROM campaigns ORDER BY id"
  );
  res.json({ success: true, data: rows });
});

// GET /api/campaigns/:id — get one
router.get("/:id", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, name, type, status, contacts, scheduled_at AS \"scheduledAt\", created_at AS \"createdAt\" FROM campaigns WHERE id = $1",
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ success: false, error: "Campaign not found" });
  res.json({ success: true, data: rows[0] });
});

// POST /api/campaigns — create
router.post("/", async (req, res) => {
  const { name, type = "EMAIL", contacts = 0, scheduledAt } = req.body;

  if (!name) return res.status(400).json({ success: false, error: "MISSING_NAME: Campaign name is required" });

  if (!VALID_TYPES.includes(type.toUpperCase())) {
    return res.status(400).json({ success: false, error: `INVALID_TYPE: "${type}" is not valid. Use: ${VALID_TYPES.join(", ")}` });
  }

  const status = scheduledAt ? "SCHEDULED" : "DRAFT";

  try {
    const { rows } = await pool.query(
      `INSERT INTO campaigns (name, type, status, contacts, scheduled_at, created_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_DATE::TEXT)
       RETURNING id, name, type, status, contacts, scheduled_at AS "scheduledAt", created_at AS "createdAt"`,
      [name, type.toUpperCase(), status, contacts, scheduledAt || null]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ success: false, error: `DUPLICATE_NAME: A campaign named "${name}" already exists` });
    }
    throw err;
  }
});

// PATCH /api/campaigns/:id — update
router.patch("/:id", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM campaigns WHERE id = $1", [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, error: "Campaign not found" });

  const campaign = rows[0];
  if (["RUNNING", "COMPLETED"].includes(campaign.status)) {
    return res.status(400).json({ success: false, error: `Cannot edit a campaign with status: ${campaign.status}` });
  }

  const { name, type, status, contacts, scheduledAt } = req.body;
  const { rows: updated } = await pool.query(
    `UPDATE campaigns
     SET name = COALESCE($1, name),
         type = COALESCE($2, type),
         status = COALESCE($3, status),
         contacts = COALESCE($4, contacts),
         scheduled_at = COALESCE($5, scheduled_at)
     WHERE id = $6
     RETURNING id, name, type, status, contacts, scheduled_at AS "scheduledAt", created_at AS "createdAt"`,
    [name, type, status, contacts, scheduledAt, req.params.id]
  );
  res.json({ success: true, data: updated[0] });
});

// DELETE /api/campaigns/:id
router.delete("/:id", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM campaigns WHERE id = $1", [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, error: "Campaign not found" });

  const campaign = rows[0];
  if (!["DRAFT", "CANCELLED"].includes(campaign.status)) {
    return res.status(400).json({ success: false, error: `Cannot delete a campaign with status: ${campaign.status}. Cancel it first.` });
  }

  await pool.query("DELETE FROM campaigns WHERE id = $1", [req.params.id]);
  res.json({ success: true, message: `Campaign "${campaign.name}" deleted.` });
});

// POST /api/campaigns/:id/launch — launch a draft
router.post("/:id/launch", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM campaigns WHERE id = $1", [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ success: false, error: "Campaign not found" });

  if (rows[0].status !== "DRAFT") {
    return res.status(400).json({ success: false, error: `Campaign must be DRAFT to launch. Current status: ${rows[0].status}` });
  }

  const { rows: updated } = await pool.query(
    `UPDATE campaigns SET status = 'RUNNING' WHERE id = $1
     RETURNING id, name, type, status, contacts, scheduled_at AS "scheduledAt", created_at AS "createdAt"`,
    [req.params.id]
  );
  res.json({ success: true, data: updated[0], message: `Campaign "${updated[0].name}" is now RUNNING.` });
});
