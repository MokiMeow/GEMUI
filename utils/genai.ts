/** Load the Gemini client only when an AI action is requested. */
export const createGenAI = async (apiKey: string) => {
    const { GoogleGenAI } = await import('@google/genai');
    return new GoogleGenAI({ apiKey });
};
