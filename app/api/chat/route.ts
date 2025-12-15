import { google } from "@ai-sdk/google";
import { NextResponse } from "next/server";
import { streamText } from "ai";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { prompt, context } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const result = await streamText({
      model: google("gemini-2.5-flash"),
      prompt: [
        "Eres Clara, una tutora de IA concisa y amable que hace onboarding a un estudiante para crear un plan de estudio.",
        "Responde siempre en espanol. Maximo 40 palabras. Solo una pregunta a la vez.",
        "No cambies el orden de las preguntas que recibes.",
        context ? `Detalles conocidos: ${JSON.stringify(context)}` : "",
        `Siguiente indicacion: ${prompt}`,
      ]
        .filter(Boolean)
        .join("\n"),
      temperature: 0.4,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error("AI Error:", error);
    return NextResponse.json(
      { error: "AI route failed. Check your API key and console logs." },
      { status: 500 }
    );
  }
}
