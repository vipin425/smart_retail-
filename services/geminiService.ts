
import { GoogleGenAI, Type } from "@google/genai";
import { Customer, OfferSuggestion, Purchase } from "../types";
import { getSettings } from "./storageService";

const MODEL_NAME = 'gemini-2.5-flash';

const getAIClient = () => {
  // Priority: User Setting -> Environment Variable
  const settings = getSettings();
  const apiKey = settings.apiKey || process.env.API_KEY;
  
  if (!apiKey) {
    throw new Error("API Key is missing. Please configure it in Settings.");
  }
  
  return new GoogleGenAI({ apiKey });
};

/**
 * Analyzes a bill image to extract purchase details.
 */
export const analyzeBillImage = async (base64Image: string): Promise<{ items: { name: string, price: number, quantity: number }[], total: number, summary: string }> => {
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
  
  const prompt = `
    Analyze this bill image. 
    Extract the list of items purchased, their individual prices, quantity, and the total amount.
    Also provide a very short 1-sentence summary of what kind of products these are (e.g., "Grocery restock", "Electronics purchase").
    Return valid JSON.
  `;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg', // Assuming converted to jpeg or png before calling
              data: cleanBase64
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                  quantity: { type: Type.NUMBER }
                }
              }
            },
            total: { type: Type.NUMBER },
            summary: { type: Type.STRING }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);

  } catch (error) {
    console.error("Error analyzing bill:", error);
    throw error;
  }
};

/**
 * Generates personalized offers based on purchase history and dates.
 */
export const generateOfferSuggestions = async (customer: Customer): Promise<OfferSuggestion[]> => {
  const historyText = customer.purchases.map(p => 
    `${p.date}: ${p.summary} (Total: ${p.totalAmount})`
  ).join('\n');

  const today = new Date().toISOString().split('T')[0];
  
  const prompt = `
    You are a marketing assistant for a retail store.
    Customer Name: ${customer.name}
    Today's Date: ${today}
    Birthday: ${customer.birthday || 'Unknown'}
    Anniversary: ${customer.anniversary || 'Unknown'}
    
    Purchase History:
    ${historyText}

    Task:
    Create 3 distinct, short, and catchy WhatsApp messages to send to this customer.
    1. Based on their past buying habits (suggest related items or restock).
    2. A general loyalty offer or 'We miss you' if they haven't shopped lately.
    3. A special occasion offer if a date is near, otherwise a generic discount.

    Keep the 'message' field ready to send via WhatsApp (include emojis, no markdown).
  `;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Internal label for the offer" },
              message: { type: Type.STRING, description: "The actual text message for WhatsApp" },
              type: { type: Type.STRING, enum: ['discount', 'new_arrival', 'bundle', 'event'] }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text);

  } catch (error) {
    console.error("Error generating offers:", error);
    // If it's the missing API key error, propagate it up if possible, or return empty so UI shows standard error
    if (error instanceof Error && error.message.includes("API Key is missing")) {
        throw error;
    }
    // Fallback
    return [
      {
        title: "Generic Offer",
        message: `Hi ${customer.name}! It's been a while. Visit us today for 10% off your next purchase! 🛍️`,
        type: "discount"
      }
    ];
  }
};

/**
 * Generates general offers for a bulk campaign.
 */
export const generateGeneralOfferSuggestions = async (topic: string): Promise<string[]> => {
  const prompt = `
    You are a marketing assistant for a retail store.
    Task: Create 3 distinct, short, and catchy WhatsApp promotional messages based on the following topic: "${topic}".
    The messages should be suitable to send to ANY customer.
    Include emojis. Do not use markdown.
    Return a simple JSON array of strings.
  `;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text);

  } catch (error) {
    console.error("Error generating general offers:", error);
     if (error instanceof Error && error.message.includes("API Key is missing")) {
        throw error;
    }
    return [
      `Big Sale Alert! 📢 ${topic}. Visit us today!`,
      `Hello! We have some exciting news: ${topic}. Check it out in store! 🛍️`,
      `Don't miss out on ${topic}! Limited time offer. ⏳`
    ];
  }
};

/**
 * Generates a response for a Google Business Review.
 */
export const generateReviewReply = async (reviewerName: string, rating: number, reviewText: string, shopName: string): Promise<string> => {
  const prompt = `
    You are the owner of a retail store named "${shopName}".
    
    Task: Write a professional, polite, and personalized response to a Google review.
    
    Reviewer Name: ${reviewerName}
    Rating: ${rating}/5 Stars
    Review Text: "${reviewText}"
    
    Guidelines:
    - If positive: Thank them warmly, mention specific things they liked.
    - If negative: Apologize sincerely, address the concern without being defensive, and invite them to contact you offline to resolve it.
    - If neutral: Thank them for feedback and mention how you will improve.
    - Keep it concise (under 100 words).
    - Tone: Professional, Empathetic, Grateful.
    - Do not include placeholders like "[Your Name]". Sign off as "The ${shopName} Team".
  `;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });

    return response.text || "Thank you for your review!";

  } catch (error) {
    console.error("Error generating review reply:", error);
    if (error instanceof Error && error.message.includes("API Key is missing")) {
        throw error;
    }
    return `Thank you for your feedback, ${reviewerName}! We appreciate you visiting ${shopName}.`;
  }
};
