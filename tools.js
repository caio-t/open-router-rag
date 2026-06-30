// tools.js
// OpenAI/OpenRouter tool format:
//   { type: "function", function: { name, description, parameters } }
// Parameters use JSON Schema (same as before, just nested differently)

export const tools = [
  {
    type: "function",
    function: {
      name: "list_campaigns",
      description: "List all campaigns. Use when the user wants to see or browse existing campaigns.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function",
    function: {
      name: "get_campaign",
      description: "Get details of a specific campaign by ID.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "number", description: "The campaign ID" }
        },
        required: ["id"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "create_campaign",
      description: "Create a new campaign. Use when the user says 'create', 'add', 'new campaign', or similar.",
      parameters: {
        type: "object",
        properties: {
          name:        { type: "string", description: "Campaign name" },
          type:        { type: "string", description: "EMAIL, SMS, PUSH, or WHATSAPP. Default: EMAIL" },
          contacts:    { type: "number", description: "Number of contacts. Default: 0" },
          scheduledAt: { type: "string", description: "ISO date if scheduling, e.g. 2025-12-01T18:00:00" }
        },
        required: ["name"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_campaign",
      description: "Update an existing campaign's name, type, or contacts.",
      parameters: {
        type: "object",
        properties: {
          id:       { type: "number", description: "Campaign ID to update" },
          name:     { type: "string" },
          type:     { type: "string" },
          contacts: { type: "number" }
        },
        required: ["id"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "delete_campaign",
      description: "Delete a campaign. Only works if status is DRAFT or CANCELLED.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "number", description: "Campaign ID to delete" }
        },
        required: ["id"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "launch_campaign",
      description: "Launch a DRAFT campaign to start sending. Use when user says 'launch', 'send', 'start', 'activate'.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "number", description: "Campaign ID to launch" }
        },
        required: ["id"]
      }
    }
  }
];
