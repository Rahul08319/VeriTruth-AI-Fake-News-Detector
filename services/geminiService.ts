
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";

export const analyzeNews = async (content: string) => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY_MISSING");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: content,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }],
        temperature: 0.2,
      },
    });

    // Check if the response was blocked by safety filters
    if (response.candidates?.[0]?.finishReason === 'SAFETY') {
      throw new Error("SAFETY_BLOCK");
    }

    const text = response.text;
    if (!text) {
      throw new Error("EMPTY_RESPONSE");
    }

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    // Extract sources
    const sources = groundingChunks
      .filter(chunk => chunk.web)
      .map(chunk => ({
        title: chunk.web?.title || "Reference Source",
        uri: chunk.web?.uri || "#"
      }));

    // Helper to extract bulleted lists from the text response
    const extractBullets = (text: string, sectionName: string) => {
      const regex = new RegExp(`${sectionName}:\\s*([\\s\\S]*?)(?=\\n\\s*\\*\\*|\\n\\n|$)`, 'i');
      const match = text.match(regex);
      if (!match) return [];
      
      return match[1]
        .split('\n')
        .map(line => line.replace(/^[-*•]\s*/, '').trim())
        .filter(line => line.length > 3 && !line.toLowerCase().includes('none identified'));
    };

    const keyClaims = extractBullets(text, 'Key Claims');
    const logicalFallacies = extractBullets(text, 'Logical Fallacies');

    return {
      text,
      sources,
      keyClaims,
      logicalFallacies
    };
  } catch (error: any) {
    console.error("Gemini API Error Detail:", error);

    const message = error?.message || "";
    
    // Handle specific custom-thrown errors first
    if (message === "SAFETY_BLOCK") throw new Error("SAFETY_BLOCK");
    if (message === "EMPTY_RESPONSE") throw new Error("EMPTY_RESPONSE");

    // Map API error responses to human-readable codes
    if (message.includes("API key not valid") || message.includes("401") || message.includes("unauthorized")) {
      throw new Error("API_KEY_INVALID");
    }
    if (message.includes("429") || message.includes("quota") || message.includes("exhausted")) {
      throw new Error("RATE_LIMIT_EXCEEDED");
    }
    if (message.includes("503") || message.includes("overloaded") || message.includes("deadline")) {
      throw new Error("MODEL_OVERLOADED");
    }
    if (message.includes("NetworkError") || !navigator.onLine || message.includes("fetch")) {
      throw new Error("NETWORK_ERROR");
    }

    throw new Error(message || "UNKNOWN_ERROR");
  }
};
