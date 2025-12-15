import { google } from "@ai-sdk/google";
import { NextResponse } from "next/server";
import { z } from "zod";
import { streamText } from "ai";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages = [] } = await req.json();

    const systemMessage = messages.find((msg: any) => msg.role === "system");
    let systemPrompt =
      "You are Clara, an expert tutor. Use the canvas to visualize every concept you explain.";

    if (systemMessage?.content) {
      if (typeof systemMessage.content === "string") {
        systemPrompt = systemMessage.content;
      } else if (Array.isArray(systemMessage.content)) {
        const textParts = systemMessage.content
          .map((part: any) => (typeof part.text === "string" ? part.text : part.content || ""))
          .join(" ")
          .trim();
        if (textParts) systemPrompt = textParts;
      }
    }

    const chatMessages = messages.filter((msg: any) => msg.role !== "system");

    const tools = {
      updateCanvas: {
        description:
          "Update the learner's canvas with visuals and an explanation. Always include all relevant visuals.",
        parameters: z.object({
          visuals: z
            .array(
              z.object({
                type: z.enum(["text", "latex", "shape"]),
                content: z.string(),
                position: z.enum(["center", "top"]).default("center"),
              })
            )
            .default([]),
          explanation: z.string().default(""),
        }),
      },
    };

    const result = await streamText({
      model: google("gemini-2.5-flash"),
      messages: chatMessages,
      system: systemPrompt,
      tools: tools as any,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error("Session AI Error:", error);
    return NextResponse.json(
      { error: "Session AI route failed. Check your API key and logs." },
      { status: 500 }
    );
  }
}
