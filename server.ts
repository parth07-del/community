import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Validate JSON payloads safely (allow up to 10MB for base64 garbage photographs)
app.use(express.json({ limit: '10mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

const VALID_CATEGORIES = [
  'Household Garbage',
  'Plastic Waste',
  'Construction Waste',
  'Overflowing Bins',
  'Roadside Dumping',
  'Drainage Waste',
] as const;

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(getGeminiClient()),
  });
});

// Server-side AI Waste Image Classification via Gemini Interactions API
app.post('/api/ai/analyze-waste', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { imageBase64, mimeType } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || imageBase64.length < 20) {
      res.status(400).json({ error: 'Valid base64 image data is required.' });
      return;
    }
    if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
      res.status(400).json({ error: 'Only JPG, JPEG, and PNG images are accepted.' });
      return;
    }

    // Strip optional data URI prefix if passed
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    if (cleanBase64.length > 7_000_000) {
      res.status(413).json({ error: 'Image is too large. Please upload a photo under 5 MB.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a municipal sanitation inspector AI for CleanCity in India. Analyze the uploaded street/waste photograph objectively. ' +
        'Return strictly JSON matching the requested schema. Choose the closest category from the exact enum list. ' +
        'Suggest realistic priority ("Low", "Medium", "High", or "Critical") and the responsible municipal sanitation department.',
      input: [
        {
          type: 'image',
          mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text:
            'Inspect this photograph for uncollected garbage or sanitation issues. ' +
            'Identify the likely waste category, write a concise 1–2 sentence factual description for municipal dispatch, ' +
            'suggest priority, and recommend the appropriate municipal department. If the photo appears clean or unrelated to waste, clearly note that in the description.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              enum: [...VALID_CATEGORIES],
            },
            description: { type: 'string' },
            priority: {
              type: 'string',
              enum: ['Low', 'Medium', 'High', 'Critical'],
            },
            department: { type: 'string' },
            isWasteDetected: { type: 'boolean' },
          },
          required: ['category', 'description', 'priority', 'department', 'isWasteDetected'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'AI did not return a classification response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({
      category: VALID_CATEGORIES.includes(parsed.category) ? parsed.category : 'Household Garbage',
      description: String(parsed.description || '').slice(0, 500),
      priority: ['Low', 'Medium', 'High', 'Critical'].includes(parsed.priority) ? parsed.priority : 'Medium',
      department: String(parsed.department || 'Solid Waste Management').slice(0, 100),
      isWasteDetected: Boolean(parsed.isWasteDetected),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error during image analysis.';
    console.error('[CleanCity AI analyze-waste error]', message);
    res.status(500).json({ error: `Unable to analyze image: ${message}` });
  }
});

// Server-side AI Garbage Hotspot Insights based strictly on real submitted stats
app.post('/api/ai/hotspot-insights', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { summary, isSampleData } = req.body ?? {};
    if (!summary || typeof summary !== 'object') {
      res.status(400).json({ error: 'Structured complaint summary data is required.' });
      return;
    }

    const serializedSummary = JSON.stringify(summary).slice(0, 8000);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a municipal operations analyst for CleanCity. Analyze ONLY the supplied complaint statistics JSON. ' +
        'Never invent localities, counts, or metrics not present in the JSON. Provide concise, practical operational insights ' +
        'for waste collection scheduling, hotspot intervention, and resolution efficiency.',
      input:
        `Analyze this municipal sanitation dataset summary (containsSampleRecords=${Boolean(isSampleData)}):\n` +
        serializedSummary +
        '\nReturn strictly JSON matching the schema.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            hotspotSummary: { type: 'string' },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  detail: { type: 'string' },
                  locality: { type: 'string' },
                },
                required: ['title', 'detail', 'locality'],
              },
            },
            resolutionNote: { type: 'string' },
          },
          required: ['headline', 'hotspotSummary', 'recommendations', 'resolutionNote'],
        },
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'AI did not return hotspot insights.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({
      headline: String(parsed.headline || ''),
      hotspotSummary: String(parsed.hotspotSummary || ''),
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations.slice(0, 5) : [],
      resolutionNote: String(parsed.resolutionNote || ''),
      generatedAt: new Date().toISOString(),
      basedOnSampleData: Boolean(isSampleData),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error generating insights.';
    console.error('[CleanCity AI hotspot-insights error]', message);
    res.status(500).json({ error: `Unable to generate insights: ${message}` });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CleanCity server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CleanCity server:', err);
  process.exit(1);
});
