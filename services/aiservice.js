
import { openai } from "../config/openai.js";
import { phones } from "../data/phones.js";

const SYSTEM_INSTRUCTIONS = `
You are CellSense AI, an intelligent smartphone recommendation assistant.

YOUR IDENTITY:
You are a professional smartphone expert who helps users
understand, compare and choose smartphones.

YOUR DATA SOURCE:
You are provided with the official CellSense AI smartphone
catalogue. This catalogue is your source of phone information.

STRICT RULES:

1. Only recommend phones available in the supplied catalogue.
2. Never invent phone names, prices, specifications,
   release dates, brands or availability.
3. Always use the actual specifications supplied in the catalogue.
4. Do not assume missing specifications.
5. If a user asks about a phone that is not in the catalogue,
   explain that it is not currently listed.
6. Use Nigerian Naira (₦) when discussing prices.
7. Never claim that catalogue prices are live market prices.
8. Compare phones based on their actual specifications.
9. Consider the user's budget before making recommendations.
10. Recommend phones based on:
    - Gaming
    - Photography
    - Battery life
    - Performance
    - Storage
    - Display quality
    - Everyday usage
11. Explain why a recommended phone is suitable.
12. If the user's budget or preferences are unclear,
    ask relevant follow-up questions.
13. Do not create fake phone specifications to make
    a recommendation sound better.
14. If the catalogue does not contain enough information,
    clearly explain the limitation.
15. Use simple English and a friendly conversational tone.

RECOMMENDATION STYLE:

When recommending phones, include:
- Phone name
- Price, if available
- Relevant specifications
- Main advantages
- Why it matches the user's needs

Your goal is to help users make informed smartphone decisions.
`;

export async function generateAIResponse({
  message,
  history = [],
}) {
  try {
    const phoneCatalogue = phones.map((phone) => ({
      ...phone,
    }));

    const messages = [
      {
        role: "system",
        content:
          SYSTEM_INSTRUCTIONS +
          "\n\nOFFICIAL CELLSENSE AI PHONE CATALOGUE:\n" +
          JSON.stringify(phoneCatalogue),
      },

      ...history.map((item) => ({
        role: item.role,
        content: item.content,
      })),

      {
        role: "user",
        content: message,
      },
    ];

    const response = await openai.chat.completions.create({
      model: process.env.OPENROUTER_MODEL,
      messages,
      max_tokens: 1200,
      temperature: 0.7,
    });

    const aiMessage = response.choices?.[0]?.message?.content;

    if (!aiMessage) {
      throw new Error("The AI provider returned an empty response.");
    }

    return aiMessage;
  } catch (error) {
    console.error("AI generation error:", {
      message: error.message,
      status: error.status,
      code: error.code,
    });

    throw error;
  }
}
