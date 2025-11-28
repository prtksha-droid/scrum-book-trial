// server.js - The Scrum Book (Trial Version)

const express = require("express");
const path = require("path");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();
const PORT = process.env.PORT || 4000;

// ---- OpenAI client (set OPENAI_API_KEY in env) ----
if (!process.env.OPENAI_API_KEY) {
  console.warn(
    "WARNING: OPENAI_API_KEY is not set. The trial app will start but AI calls will fail."
  );
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// ---- Middleware ----
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ---- Helper to call OpenAI safely ----
async function callChatModel(prompt, systemMessage = "") {
  const response = await openai.chat.completions.create({
    model: "gpt-4.1-mini",
    temperature: 0.4,
    messages: [
      {
        role: "system",
        content:
          systemMessage ||
          "You are an assistant helping with agile project documentation. Keep outputs concise, clear and structured."
      },
      { role: "user", content: prompt }
    ]
  });

  return response.choices?.[0]?.message?.content || "";
}

// -------------------------
// API: Trial BRD generator
// -------------------------
app.post("/api/trial/brd", async (req, res) => {
  try {
    const { projectName, stakeholders, requirementsText } = req.body || {};

    const prompt = `
Create a brief, client-facing BRD for a software project.

Project Name: ${projectName || "N/A"}
Key Stakeholders: ${stakeholders || "N/A"}

High-level Requirements / Notes:
${requirementsText || "N/A"}

Keep this BRD short as this is a trial:
- 1. Introduction & Background (2–3 lines)
- 2. Objectives (3–5 bullet points)
- 3. Scope (In Scope / Out of Scope – bullet points)
- 4. High-Level Requirements (5–7 bullets max)
- 5. Assumptions & Constraints (3–5 bullets)

Return plain text with clear headings and bullets.
`;

    const brdText = await callChatModel(prompt);
    res.json({ brdText });
  } catch (err) {
    console.error("Trial BRD error:", err);
    res.status(500).json({ error: "Failed to generate BRD." });
  }
});

// -------------------------
// API: Trial User Stories
// -------------------------
app.post("/api/trial/stories", async (req, res) => {
  try {
    const { projectName, requirementsText } = req.body || {};

    const prompt = `
You are a senior Scrum Master.

From the following requirement text, create UP TO 5 user stories only.
Project: ${projectName || "N/A"}

Requirements:
${requirementsText || "N/A"}

Return plain text in this exact format:

User Story 1:
Epic: <short epic name>
As a ...
I want ...
So that ...
Acceptance Criteria:
- ...
- ...

User Story 2:
...

Do not add any extra commentary outside this format.
`;

    const storiesText = await callChatModel(prompt);
    res.json({ storiesText });
  } catch (err) {
    console.error("Trial stories error:", err);
    res.status(500).json({ error: "Failed to generate user stories." });
  }
});

// -------------------------
// API: Trial Sprint Retro
// -------------------------
app.post("/api/trial/retro", async (req, res) => {
  try {
    const { projectName, sprintName, contextText } = req.body || {};

    const prompt = `
You are an agile coach helping a Scrum team with a Sprint Retrospective (trial version).

Project: ${projectName || "N/A"}
Sprint: ${sprintName || "N/A"}

Sprint Context:
${contextText || "N/A"}

Create a concise retrospective:

Section 1: What Went Well (3–5 bullet points)
Section 2: What Didn’t Go Well (3–5 bullet points)
Section 3: Improvements / Experiments (3–5 bullet points)
Section 4: Action Items (3–7 bullets, each including Owner & Target Date)
Section 5: Kudos (2–5 bullets)

Return plain text with clear section headings and bullet points.
`;

    const retroText = await callChatModel(prompt);
    res.json({ retroText });
  } catch (err) {
    console.error("Trial retro error:", err);
    res.status(500).json({ error: "Failed to generate sprint retrospective." });
  }
});

// -------------------------
// API: Trial Code Review
// -------------------------
app.post("/api/trial/code-review", async (req, res) => {
  try {
    const { language = "unknown", context = "general", code = "" } = req.body || {};

    if (!code || code.trim().length < 10) {
      return res.status(400).json({
        error: "Please provide some code (at least 10 characters) to review."
      });
    }

    const prompt = `
Language: ${language}
Context: ${context}

Here is the code to review:

\`\`\`
${code}
\`\`\`

Perform a concise, structured code review with the following sections:

1. Summary
   - Briefly explain what this code appears to do (3–5 lines).

2. Issues by Severity
   - Critical Issues (if any)
   - High Priority Issues
   - Medium Priority Issues
   - Low Priority / Minor Suggestions
   For each item, include:
   - What the issue is
   - Why it matters
   - How to fix or improve it

3. Design & Readability
   - Comments on structure, naming, modularity, duplication, readability.

4. Performance & Security
   - Any obvious performance concerns or security risks.

5. Recommended Refactors
   - Specific refactoring ideas (3–7 bullet points).

6. Overall Score
   - Give an overall score out of 10, with one line explaining the score.

Return the review in clear markdown-style text (headings + bullet points).
`;

    const reviewText = await callChatModel(
      prompt,
      "You are a strict but constructive senior code reviewer. Be honest, specific, and actionable."
    );

    res.json({ review: reviewText });
  } catch (err) {
    console.error("Trial code review error:", err);
    res.status(500).json({ error: "Failed to run code review." });
  }
});

// -------------------------
// Start server
// -------------------------
app.listen(PORT, () => {
  console.log(`Scrum Book Trial running on http://localhost:${PORT}`);
});
