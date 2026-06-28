import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini Client to prevent crash on startup if key is missing
let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required but missing. Configure it in Settings > Secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// 1. API: Optimize Task Scheduling & Prioritization
app.post("/api/assistant/optimize", async (req, res) => {
  try {
    const { tasks, currentDate, preferences } = req.body;
    
    if (!tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ error: "Invalid tasks payload. Must be an array of tasks." });
    }

    const ai = getGeminiClient();

    const prompt = `
You are an expert personal productivity assistant. Optimize the scheduling and prioritization of the following tasks.
Current Date/Time: ${currentDate || new Date().toISOString()}
User Productivity Preferences: ${preferences || "No specific preferences."}

Here is the current task list:
${JSON.stringify(tasks, null, 2)}

Proactively analyze:
1. Deadlines at risk (compare with Current Date/Time).
2. Importance vs Urgency (Eisenhower Matrix).
3. Logical task dependencies (e.g. preparatory tasks before final tasks).
4. Time boxing: suggest an optimal start time and duration for each task.

Return a structured plan in JSON format.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            optimizedTasks: {
              type: Type.ARRAY,
              description: "List of tasks with recommended schedules and prioritization.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "The original task ID provided in input." },
                  suggestedPriority: { type: Type.STRING, description: "Recommended priority: High, Medium, or Low" },
                  suggestedStartTime: { type: Type.STRING, description: "Suggested start time, format: HH:MM or YYYY-MM-DD HH:MM" },
                  suggestedDurationMinutes: { type: Type.INTEGER, description: "Suggested focus block duration in minutes" },
                  reasoning: { type: Type.STRING, description: "Brief explanation of why this priority or scheduling was recommended." }
                },
                required: ["id", "suggestedPriority", "reasoning"]
              }
            },
            proactiveWarnings: {
              type: Type.ARRAY,
              description: "Warnings about at-risk deadlines or overload.",
              items: { type: Type.STRING }
            },
            generalRecommendations: {
              type: Type.ARRAY,
              description: "Personalized advice to optimize user focus and energy.",
              items: { type: Type.STRING }
            }
          },
          required: ["optimizedTasks", "proactiveWarnings", "generalRecommendations"]
        }
      }
    });

    const jsonText = response.text || "{}";
    res.json(JSON.parse(jsonText));
  } catch (error: any) {
    console.error("Error in /api/assistant/optimize:", error);
    res.status(500).json({ error: error.message || "Failed to generate optimization plan." });
  }
});

// 2. API: Breakdown Goal/Habit into Actionable Tasks
app.post("/api/assistant/breakdown", async (req, res) => {
  try {
    const { goalTitle, goalDescription, deadline, targetFrequency } = req.body;

    if (!goalTitle) {
      return res.status(400).json({ error: "Goal title is required." });
    }

    const ai = getGeminiClient();

    const prompt = `
You are an expert autonomous task planner. The user has set a goal:
Title: "${goalTitle}"
Description: "${goalDescription || "No description provided."}"
Deadline: "${deadline || "No strict deadline"}"
Target Frequency: "${targetFrequency || "One-time goal"}"

Break down this high-level goal into a series of logical, step-by-step actionable subtasks that will guarantee successful completion before any deadline.
Make sure to estimate:
- Estimated duration (in minutes) for each subtask
- Difficulty level (Easy, Medium, Hard)
- Recommended relative day/order to tackle this (e.g., Day 1, Day 3, or sequential order)

Return a structured list of actionable subtasks in JSON format.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subtasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Clear, verb-driven title for the subtask." },
                  description: { type: Type.STRING, description: "Short description of what to do." },
                  durationMinutes: { type: Type.INTEGER, description: "Estimated time to complete in minutes." },
                  difficulty: { type: Type.STRING, description: "Easy, Medium, or Hard." },
                  order: { type: Type.INTEGER, description: "Sequential order of execution (1-indexed)." }
                },
                required: ["title", "durationMinutes", "difficulty", "order"]
              }
            },
            proactiveAdvice: {
              type: Type.STRING,
              description: "A piece of specific advice on how to avoid procrastination on this particular goal."
            }
          },
          required: ["subtasks", "proactiveAdvice"]
        }
      }
    });

    const jsonText = response.text || "{}";
    res.json(JSON.parse(jsonText));
  } catch (error: any) {
    console.error("Error in /api/assistant/breakdown:", error);
    res.status(500).json({ error: error.message || "Failed to breakdown goal." });
  }
});

// 3. API: Dynamic Context-aware Chat & Voice Assistant
app.post("/api/assistant/chat", async (req, res) => {
  try {
    const { messages, context } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const ai = getGeminiClient();

    // Prepare system instructions with full productivity state context
    const systemInstruction = `
You are a proactive, encouraging AI Productivity Companion. Your goal is to help the user manage their tasks, stick to deadlines, track habits, and achieve goals.
Current Date & Time: ${context.currentDate || new Date().toISOString()}

Here is the user's current status:
- Active Tasks: ${JSON.stringify(context.tasks || [])}
- Goals: ${JSON.stringify(context.goals || [])}
- Habit Streaks: ${JSON.stringify(context.habits || [])}

When replying:
1. Be extremely concise, supportive, and actionable. Keep spoken style responses in mind (short and punchy).
2. If the user mentions creating, completing, or rescheduling a task, explicitly suggest the exact action in the 'suggestedActions' block of the JSON.
3. Call out at-risk deadlines or habit streak breaks if they are close.
4. Try to offer 1 micro-habit or focus-time tip that fits their current load.

You MUST respond strictly in the requested JSON structure.
`;

    // Map message history to Gemini SDK format
    // GoogleGenAI chat expects simple text, or we can use standard ai.models.generateContent
    const formattedContents = messages.map((m: any) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING, description: "Your conversational response to the user." },
            speechText: { type: Type.STRING, description: "A slightly shortened, punchier version of the response optimized for text-to-speech." },
            suggestedActions: {
              type: Type.ARRAY,
              description: "Proactive actions identified from the chat (e.g. suggesting adding a task or rescheduling).",
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, description: "Type of action: CREATE_TASK, COMPLETE_TASK, ADVISE_BREAKDOWN, or REMIND" },
                  payload: { type: Type.OBJECT, description: "Appropriate data fields such as title, deadline, durationMinutes, etc." }
                },
                required: ["type"]
              }
            }
          },
          required: ["reply", "speechText"]
        }
      }
    });

    const jsonText = response.text || "{}";
    res.json(JSON.parse(jsonText));
  } catch (error: any) {
    console.error("Error in /api/assistant/chat:", error);
    res.status(500).json({ error: error.message || "Failed to communicate with assistant." });
  }
});

// Serve Frontend using Vite in development, or static build in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Productivity Companion running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
