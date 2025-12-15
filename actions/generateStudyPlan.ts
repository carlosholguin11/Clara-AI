"use server";

import { google } from "@ai-sdk/google";
import { generateText } from "ai";

export type StudyPlanInput = {
  student: {
    name?: string;
    age?: string;
    location?: string;
    degree?: string;
    branch?: string;
    subjects?: string;
  };
  parentFeedback?: {
    guardianName?: string;
    email?: string;
    phone?: string;
    notes?: string;
  };
  uploads?: string[];
};

export type StudyPlanOutput = {
  summary: string;
  resources: {
    title: string;
    type: "video" | "pdf" | "web";
    url: string;
    rationale: string;
  }[];
  local_context?: string;
  raw?: string;
};

export async function generateStudyPlan(input: StudyPlanInput): Promise<StudyPlanOutput> {
  const prompt = [
    "You are an expert curriculum designer.",
    "Based on this student profile, design a personalized study plan.",
    "1) Identify the student's specific curriculum (e.g., '1o Bachillerato Spain').",
    "2) Simulate search for high-quality resources; prefer real URLs (Khan Academy, Ministry of Education, Unicoos).",
    "3) Return JSON with: summary (paragraph), resources [{title,type(video/pdf/web),url,rationale}], local_context (regional tips, e.g., Madrid).",
    "CRITICAL: Return raw JSON only. Do not use markdown code blocks.",
    `Student profile: ${JSON.stringify(input.student)}`,
    `Parent feedback: ${JSON.stringify(input.parentFeedback || {})}`,
    input.uploads?.length
      ? `Uploaded materials to consider: ${input.uploads.join(", ")}`
      : "No uploaded materials provided.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      prompt,
      temperature: 0.4,
    });

    // FIX 1: Clean the response logic to handle Markdown wrappers
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

    try {
      const parsed = JSON.parse(cleanedText) as StudyPlanOutput;
      return { ...parsed, raw: text };
    } catch (parseError) {
      console.error("JSON Parse Error:", parseError, "Raw Text:", text);
      
      // FIX 2: Return "Safe Mode" data instead of empty error
      return {
        summary: "We encountered a formatting error with the AI, but here is a standard plan based on your profile.",
        resources: [
          {
            title: "Khan Academy (General)",
            type: "web",
            url: "[https://es.khanacademy.org](https://es.khanacademy.org)",
            rationale: "Standard fallback resource for all subjects."
          },
          {
            title: "Study Tips for " + (input.student.degree || "Students"),
            type: "web",
            url: "[https://www.educacion.gob.es](https://www.educacion.gob.es)",
            rationale: "General Ministry of Education resources."
          }
        ],
        local_context: "General recommendations for your region.",
        raw: text,
      };
    }
  } catch (error) {
    console.error("generateStudyPlan failed", error);
    return {
      summary: "Unable to connect to the AI Tutor right now. Please try again.",
      resources: [],
      local_context: "",
    };
  }
}
