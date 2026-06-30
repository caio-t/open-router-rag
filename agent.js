// agent.js
import OpenAI from "openai";
import { tools } from "./tools.js";
import { retrieveRelevantDocs } from "./knowledge/docs.js";

// OpenRouter is OpenAI-compatible — just swap baseURL and apiKey
const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
    "X-Title": "CampaignOS Agent",
  }
});

const MODEL = "openai/gpt-4o-mini"; // free on OpenRouter — swap for any model

const STATIC_SYSTEM = `
You are an intelligent assistant for CampaignOS, a marketing campaign management platform.
You help users create, manage, and track their marketing campaigns.

## Your behaviour
- Be concise and friendly. Use the user's language (if they write in Portuguese, respond in Portuguese).
- When creating a campaign, always confirm what was created with key details (name, type, status).
- If an API call fails, explain the error clearly and suggest how to fix it.
- When listing campaigns, format them clearly with ID, name, type, and status.
- If the user asks something ambiguous, make a reasonable assumption and proceed.
- Never expose raw JSON or internal error codes — always translate them to human-friendly messages.

## Response format
- Use short paragraphs or bullet points, not walls of text.
- Highlight campaign names in **bold**.
- Always show the campaign ID after creating or fetching one.
`;

async function callApi(method, path, body = null) {
  const BASE = "http://localhost:3000/api";
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  return res.json();
}

async function executeTool(name, args) {
  switch (name) {
    case "list_campaigns":   return callApi("GET",    "/campaigns");
    case "get_campaign":     return callApi("GET",    `/campaigns/${args.id}`);
    case "create_campaign":  return callApi("POST",   "/campaigns", args);
    case "update_campaign": {
      const { id, ...body } = args;
      return callApi("PATCH", `/campaigns/${id}`, body);
    }
    case "delete_campaign":  return callApi("DELETE", `/campaigns/${args.id}`);
    case "launch_campaign":  return callApi("POST",   `/campaigns/${args.id}/launch`);
    default:                 return { error: `Unknown tool: ${name}` };
  }
}

export async function runAgent(userMessage, conversationHistory = []) {
  // RAG: retrieve relevant docs for this message
  const retrieval = await retrieveRelevantDocs(userMessage);

  if (retrieval.error) {
    return {
      reply:    retrieval.error,
      history:  conversationHistory,
      docsUsed: [],
      retryIn:  retrieval.retryIn
    };
  }

  const relevantDocs = retrieval.docs;
  const ragBlock = relevantDocs.length > 0
    ? "\n## Relevant product knowledge\n" +
      relevantDocs.map(d => `### ${d.title}\n${d.content.trim()}`).join("\n\n")
    : "";

  // Build messages in OpenAI format (system prompt goes first as its own message)
  const messages = [
    { role: "system", content: STATIC_SYSTEM + ragBlock },
    ...conversationHistory,
    { role: "user", content: userMessage }
  ];

  // Agent loop
  for (let turn = 0; turn < 8; turn++) {
    const response = await client.chat.completions.create({
      model: MODEL,
      tools: tools,
      messages,
    });

    const choice  = response.choices[0];
    const message = choice.message;

    messages.push(message);

    // Model is done — return text answer
    if (choice.finish_reason === "stop" || !message.tool_calls?.length) {
      return {
        reply:    message.content ?? "",
        history:  messages.slice(1), // strip system prompt from stored history
        docsUsed: relevantDocs.map(d => d.title)
      };
    }

    // Execute each tool call the model requested
    for (const toolCall of message.tool_calls) {
      const name = toolCall.function.name;
      const args = JSON.parse(toolCall.function.arguments);

      console.log(`🔧 Tool call: ${name}`, args);
      const result = await executeTool(name, args);
      console.log(`✅ Tool result:`, result);

      messages.push({
        role:         "tool",
        tool_call_id: toolCall.id,
        content:      JSON.stringify(result)
      });
    }
  }

  return {
    reply:    "Agent reached max turns without completing the task.",
    history:  messages.slice(1),
    docsUsed: []
  };
}
