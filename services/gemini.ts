import { GoogleGenAI } from "@google/genai";
import { ExpressionType } from '../types';

const getIntensityDescription = (value: number): string => {
  if (value < 30) return "very subtle, slight hint of";
  if (value < 60) return "moderate, clear";
  if (value < 85) return "strong, intense";
  return "exaggerated, extremely dramatic";
};

export const generateExpressionImage = async (
  imageBase64: string,
  expressions: ExpressionType[],
  intensities: number[],
  additionalPrompt: string = ""
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Remove header if present (data:image/png;base64,)
    const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
    
    // Determine English keywords
    const keywords = expressions.map(e => e.split(' ')[0]); // extracts "Happy" from "Happy (开心)"
    
    // Construct prompt based on number of expressions
    let expressionDescription = "";
    
    if (keywords.length === 1) {
      const desc = getIntensityDescription(intensities[0]);
      expressionDescription = `${keywords[0]}. The intensity should be ${desc} (Level ${intensities[0]}/100)`;
    } else {
      // Handle blend with separate intensities
      const parts = keywords.map((k, i) => {
        const val = intensities[i] || 50; // Fallback to 50 if missing
        const desc = getIntensityDescription(val);
        return `${k} (intensity: ${desc}, level ${val}/100)`;
      });
      expressionDescription = `a complex blend of ${parts.join(' and ')}`;
    }

    const prompt = `
      Edit this image. Change the character's facial expression to ${expressionDescription}.
      
      Important constraints:
      1. Keep the character's identity, hairstyle, clothing, pose, and the background EXACTLY the same.
      2. Only modify the facial features (eyes, eyebrows, mouth) to match the requested emotion${keywords.length > 1 ? ' blend' : ''}.
      3. Maintain the original art style (whether it's anime, realistic, sketch, etc.).
      
      ${additionalPrompt ? `Additional instructions: ${additionalPrompt}` : ''}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Optimized for image inputs
      contents: {
        parts: [
          {
            text: prompt,
          },
          {
            inlineData: {
              mimeType: 'image/png', // Assumed PNG/JPEG, API handles standard types well
              data: cleanBase64,
            },
          },
        ],
      },
    });

    // Extract the image from the response
    // The model might return text + image or just image. We need to find the image part.
    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      const parts = candidates[0].content.parts;
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
           return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image generated in the response.");

  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    throw new Error(error.message || "Failed to generate image.");
  }
};
