import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });

export async function analyzeImage(base64Data: string, mimeType: string) {
  try {
    const model = "gemini-3-flash-preview";
    
    const prompt = `
Analyze this image for a professional photography culling workflow.
Return ONLY a valid JSON object. Do not include markdown formatting.

1.  **Blur Detection**: Score 0.0-1.0 (1.0 = completely blurry). >0.5 is waste.
2.  **Exposure**: 'normal', 'over', 'under'.
3.  **Subject Integrity**: 'complete' or 'incomplete' (e.g., cut off heads/limbs).
4.  **Composition Tilt**: Estimated degrees (-180 to 180). >15 is bad.
5.  **Closed Eyes**: true if the main subject has eyes closed unintentionally (blinking), false otherwise.
6.  **AI Detection**: 
    - Look for artifacts: unnatural hands/fingers, inconsistent lighting, weird textures, text gibberish, perfect symmetry, plastic skin.
    - Score confidence 0.0-1.0.
    - isAiGenerated: true if confidence > 0.7.
7.  **Aesthetic Score**: 1-10 based on composition, lighting, and impact.
8.  **Category**:
    - 'waste': Blur > 0.5, severe exposure issues, subject incomplete, tilt > 15, or closed eyes (unintentional).
    - 'suspected': Minor issues, slightly soft focus, or AI generated (confidence > 0.7).
    - 'available': Good quality, sharp, well-exposed.
9.  **Reason**: A short, concise reason for the categorization (in Chinese).
10. **Recommendations**: Specific advice for 'crop', 'color', 'lighting' (in Chinese).
11. **Style**: A brief description of the style (e.g., 'Portrait', 'Landscape', 'Macro') (in Chinese).
12. **Theme**: A brief description of the theme (e.g., 'Wedding', 'Travel', 'Product') (in Chinese).

JSON Schema:
{
  "blurScore": number,
  "exposure": "normal" | "over" | "under",
  "subjectIntegrity": "complete" | "incomplete",
  "compositionTilt": number,
  "closedEyes": boolean,
  "aiDetection": {
    "isAiGenerated": boolean,
    "confidence": number,
    "artifacts": string[]
  },
  "aesthetic": {
    "score": number,
    "style": string,
    "theme": string
  },
  "category": "available" | "suspected" | "waste",
  "reason": string,
  "recommendations": {
    "crop": string,
    "color": string,
    "lighting": string
  }
}
`;

    const response = await ai.models.generateContent({
      model: model,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            blurScore: { type: Type.NUMBER, description: "0.0 to 1.0" },
            exposure: { type: Type.STRING, enum: ["under", "over", "normal"] },
            subjectIntegrity: { type: Type.STRING, enum: ["complete", "incomplete"] },
            compositionTilt: { type: Type.NUMBER, description: "Estimated degrees of tilt" },
            closedEyes: { type: Type.BOOLEAN, description: "是否闭眼" },
            category: { type: Type.STRING, enum: ["available", "suspected", "waste", "ai_generated"] },
            reason: { type: Type.STRING, description: "分类原因简述 (中文)" },
            recommendations: {
              type: Type.OBJECT,
              properties: {
                crop: { type: Type.STRING, description: "裁剪建议" },
                color: { type: Type.STRING, description: "调色建议" },
                lighting: { type: Type.STRING, description: "光线改进建议" },
                exposure: { type: Type.STRING, description: "曝光调整建议" },
                composition: { type: Type.STRING, description: "构图优化建议" },
              },
              nullable: true,
            },
            aesthetic: {
              type: Type.OBJECT,
              properties: {
                style: { type: Type.STRING, description: "摄影风格 (如：日系、黑白、极简)" },
                theme: { type: Type.STRING, description: "适合的主题" },
                score: { type: Type.NUMBER, description: "美学评分 1-10" },
              },
              nullable: true,
            },
            aiDetection: {
              type: Type.OBJECT,
              properties: {
                isAiGenerated: { type: Type.BOOLEAN, description: "是否 AI 生成" },
                confidence: { type: Type.NUMBER, description: "置信度 0-1" },
                prompt: { type: Type.STRING, description: "反推提示词 (英文)" },
              },
              nullable: true,
            },
          },
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Error analyzing image:", error);
    throw error;
  }
}
