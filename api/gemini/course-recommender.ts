import { getGeminiClient, setCorsHeaders } from '../_geminiClient';

export default async function handler(req: any, res: any) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { age, level, goal, gender } = body;

    const aiClient = getGeminiClient();

    if (!aiClient) {
      return res.status(500).json({
        error: 'Course recommender service is not configured. Contact 03447956085 to start your 3-day free trial.',
      });
    }

    const prompt = `Student Profile: Age: ${age || 'Not specified'}, Current Level: ${level || 'Beginner'}, Goal: ${goal || 'Learn Quran with Tajweed'}, Gender: ${gender || 'Any'}. Recommend the best course from Shaheen Al Zaitoon Online Quran Academy and explain why in 3 brief, encouraging sentences.`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: 'You are an expert Islamic academic advisor for Shaheen Al Zaitoon Quran Academy in Rawalpindi, Pakistan.',
      },
    });

    return res.status(200).json({
      recommendation: response.text || 'We recommend starting with our 3-Day Free Trial Noorani Qaida & Tajweed Foundations course.',
    });
  } catch (error) {
    console.error('Course Recommender API Error:', error);
    return res.status(500).json({
      error: 'Unable to generate course recommendation right now. Contact WhatsApp: 03447956085.',
    });
  }
}
