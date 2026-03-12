import { GoogleGenerativeAI } from "@google/generative-ai";

class GeminiService {
  constructor(apiKey) {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });
  }

  async localizeEntity(entity, locales, type = "person") {
    const localeList = Array.isArray(locales) ? locales : locales.split(',').map(l => l.trim());
    const prompt = `
      You are an expert localizer specializing in translating entities like person names, sport events, and organizations from English to other locales.
      
      Task: Localize the following English entity into ALL these specified locales: ${localeList.join(', ')}.
      Entity Type: ${type}
      Entity: "${entity}"

      Guidelines:
      1. For person names, provide the standard transliteration or equivalent in the target locale.
      2. For sport events, use the commonly recognized name in the target locale.
      3. Maintain cultural accuracy.
      4. Return the results as a JSON object where keys are the locale names and values are the localized strings.
      5. Return ONLY the JSON object. Don't include markdown formatting like \`\`\`json.
    `;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      let text = response.text().trim();
      text = text.replace(/```json|```/g, "");
      return JSON.parse(text);
    } catch (error) {
      console.error("Gemini Localization Error:", error);
      throw error;
    }
  }

  async localizeBatch(entities, locales) {
    const localeList = Array.isArray(locales) ? locales : locales.split(',').map(l => l.trim());
    const prompt = `
      You are an expert localizer. Localize the following list of English entities into ALL these specified locales: ${localeList.join(', ')}.
      
      Entities (JSON format):
      ${JSON.stringify(entities)}

      Return the results as a JSON object with this structure:
      {
        "LocaleName": {
          "OriginalEntity": "LocalizedEntity"
        }
      }

      Return ONLY the JSON object. Don't include markdown formatting like \`\`\`json.
    `;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      let text = response.text().trim();
      text = text.replace(/```json|```/g, "");
      return JSON.parse(text);
    } catch (error) {
      console.error("Gemini Batch Localization Error:", error);
      throw error;
    }
  }
}

export default GeminiService;
