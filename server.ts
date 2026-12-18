import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '50mb' }));

// API: Test Gemini API key using gemini-flash-latest
app.post('/api/test-key', async (req, res) => {
  try {
    const { apiKey } = req.body;
    const keyToUse = apiKey || process.env.GEMINI_API_KEY;
    if (!keyToUse) {
      return res.status(400).json({ success: false, error: 'مفتاح API غير متوفر' });
    }

    const ai = new GoogleGenAI({ apiKey: keyToUse });
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: 'أهلاً، أجب بكلمة "مفتاح صحيح" فقط للتأكيد.',
      config: { maxOutputTokens: 10 }
    });

    return res.json({ success: true, message: response.text || 'مفتاح صحيح' });
  } catch (error: any) {
    console.error('Test key error:', error);
    return res.status(400).json({ success: false, error: error.message || 'فشل التحقق من المفتاح' });
  }
});

// API: Generate application code or chat response using gemini-flash-latest
app.post('/api/generate', async (req, res) => {
  try {
    const { apiKey, prompt, messages, systemInstruction, maxOutputTokens = 8192 } = req.body;
    const keyToUse = apiKey || process.env.GEMINI_API_KEY;

    if (!keyToUse) {
      return res.status(401).json({ 
        success: false, 
        error: 'مطلوب إدخال مفتاح Gemini API الخاص بك (BYOK) في إعدادات المنصة لتنفيذ التوليد الذكي.' 
      });
    }

    const ai = new GoogleGenAI({ apiKey: keyToUse });

    const contents = messages && Array.isArray(messages) && messages.length > 0
      ? messages.map((m: any) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        }))
      : [{ role: 'user', parts: [{ text: prompt }] }];

    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: contents,
      config: {
        systemInstruction: systemInstruction || 'أنت الأستاذ عطية الهلباوي و"عبقرينو" المبرمج الذكي الملكي. خبير تقني عالي المستوى، تفهم جميع اللهجات العربية وتجيب بإتقان وأسلوب راق واحترافي.',
        maxOutputTokens: Math.min(maxOutputTokens, 8192),
        temperature: 0.7,
      }
    });

    return res.json({
      success: true,
      text: response.text || '',
      source: 'Gemini AI (gemini-flash-latest)'
    });

  } catch (error: any) {
    console.error('Generation error:', error);
    return res.status(500).json({ 
      success: false, 
      error: error.message || 'حدث خطأ أثناء الاتصال بنموذج الذكاء الاصطناعي' 
    });
  }
});

const distPath = path.resolve(__dirname, 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Royal server running on port ${PORT}`);
});
