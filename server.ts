import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description: 'Concise business-friendly executive summary of what this specific dataset can support.',
    },
    methodologicalNotice: {
      type: Type.STRING,
      description: 'Clear disclaimer distinguishing these advisory algorithm recommendations from experimentally trained/tested model performance.',
    },
    potentialBusinessQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 specific, actionable business questions this dataset could help answer.',
    },
    recommendedKeyFeatures: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          feature: { type: Type.STRING },
          role: { type: Type.STRING },
        },
        required: ['feature', 'role'],
      },
      description: 'Key input features from the dataset and their analytical roles.',
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objective: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description: 'e.g., Classification, Regression, Clustering, Forecasting, Anomaly Detection, Association Analysis, Exploratory Data Analysis, Dimensionality Reduction, Survival Analysis, or other justified category.',
          },
          candidateTargetVariable: {
            type: Type.STRING,
            nullable: true,
            description: 'Exact column name if a genuine target variable exists; null if unsupervised, exploratory, or no target is evident.',
          },
          candidateInputFeatures: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          rankedAlgorithms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                name: { type: Type.STRING },
                family: { type: Type.STRING },
                suitabilityReason: { type: Type.STRING },
                advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['rank', 'name', 'family', 'suitabilityReason', 'advantages', 'limitations'],
            },
          },
          bestInitialAlgorithm: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              whySuitable: { type: Type.STRING },
            },
            required: ['name', 'whySuitable'],
          },
          preprocessingRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
          evaluationMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
          statisticalTechniques: { type: Type.ARRAY, items: { type: Type.STRING } },
          businessApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedInsightsAndLimitations: { type: Type.STRING },
        },
        required: [
          'objective',
          'category',
          'candidateInputFeatures',
          'rankedAlgorithms',
          'bestInitialAlgorithm',
          'preprocessingRequirements',
          'evaluationMetrics',
          'statisticalTechniques',
          'businessApplications',
          'expectedInsightsAndLimitations',
        ],
      },
    },
    prioritizedNextSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'executiveSummary',
    'methodologicalNotice',
    'potentialBusinessQuestions',
    'recommendedKeyFeatures',
    'analyticalObjectives',
    'prioritizedNextSteps',
  ],
};

function sanitizeProfilePayload(rawProfile: Record<string, unknown>) {
  const columns = Array.isArray(rawProfile.columns)
    ? rawProfile.columns.slice(0, 80).map((col: Record<string, unknown>) => ({
        name: col.name,
        inferredType: col.inferredType,
        missingCount: col.missingCount,
        missingPercentage: col.missingPercentage,
        uniqueCount: col.uniqueCount,
        numericStats: col.numericStats,
        topCategories: Array.isArray(col.topCategories) ? col.topCategories.slice(0, 6) : undefined,
        sampleValues: Array.isArray(col.sampleValues) ? col.sampleValues.slice(0, 4) : undefined,
        mixedTypeWarning: col.mixedTypeWarning,
      }))
    : [];

  return {
    fileName: rawProfile.fileName,
    fileFormat: rawProfile.fileFormat,
    rowCount: rawProfile.rowCount,
    columnCount: rawProfile.columnCount,
    duplicateRowCount: rawProfile.duplicateRowCount,
    duplicateRowPercentage: rawProfile.duplicateRowPercentage,
    totalMissingCells: rawProfile.totalMissingCells,
    totalMissingPercentage: rawProfile.totalMissingPercentage,
    columns,
    dataQualityIssues: Array.isArray(rawProfile.dataQualityIssues)
      ? rawProfile.dataQualityIssues.slice(0, 25)
      : [],
    recommendedPreprocessing: Array.isArray(rawProfile.recommendedPreprocessing)
      ? rawProfile.recommendedPreprocessing.slice(0, 20)
      : [],
  };
}

const MODEL_CANDIDATES = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;

function parseApiError(err: unknown): { status: number; message: string } {
  const rawMessage =
    err instanceof Error ? err.message : 'Unexpected server error during Gemini analysis.';

  let cleanMessage = rawMessage;
  let numericCode: number | undefined;

  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed?.error?.message) {
      cleanMessage = String(parsed.error.message);
    }
    if (typeof parsed?.error?.code === 'number') {
      numericCode = parsed.error.code;
    }
  } catch {
    // Raw message is already plain text.
  }

  const status =
    numericCode && numericCode >= 400 && numericCode < 600
      ? numericCode
      : /503|UNAVAILABLE|high demand/i.test(cleanMessage)
        ? 503
        : /429|RESOURCE_EXHAUSTED/i.test(cleanMessage)
          ? 429
          : /403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(cleanMessage)
            ? 403
            : 500;

  return { status, message: cleanMessage };
}

function isRetryableError(status: number, message: string): boolean {
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    /UNAVAILABLE|high demand|overloaded|timeout|temporarily/i.test(message)
  );
}

async function generateWithFallback(
  contents: string,
  systemInstruction: string
): Promise<{ text: string; modelUsed: string }> {
  let lastError: unknown = null;

  for (const model of MODEL_CANDIDATES) {
    const maxAttempts = model === MODEL_CANDIDATES[0] ? 2 : 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: analysisSchema,
          },
        });

        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error(`Gemini (${model}) returned an empty response.`);
        }
        return { text: rawText, modelUsed: model };
      } catch (err: unknown) {
        lastError = err;
        const { status, message } = parseApiError(err);
        if (!isRetryableError(status, message)) {
          throw err;
        }
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        }
      }
    }
  }

  throw lastError ?? new Error('Gemini analysis failed across all configured models.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
        });
        return;
      }

      const { profile, businessQuestion } = req.body ?? {};
      if (!profile || typeof profile !== 'object' || !Array.isArray(profile.columns)) {
        res.status(400).json({ error: 'A valid dataset profile is required.' });
        return;
      }

      const compactProfile = sanitizeProfilePayload(profile);
      const userQuestion =
        typeof businessQuestion === 'string' && businessQuestion.trim()
          ? businessQuestion.trim().slice(0, 800)
          : 'No specific business question provided; infer the most valuable analytical objectives from the columns and distributions.';

      const systemInstruction = `You are a senior data science and MBA analytics advisor.
Analyze the provided dataset profile (aggregated statistics, column types, missingness, duplicates, and data quality findings) and recommend tailored analytical objectives and ranked machine learning / statistical algorithms.

Strict guidelines:
1. Base every recommendation strictly on the actual columns, row count, data types, missingness, cardinality, and quality findings in this profile.
2. Do NOT restrict yourself to a fixed list of algorithms—recommend the most appropriate classical, ensemble, statistical, Bayesian, time-series, clustering, anomaly detection, association rule, or modern algorithms justified by this dataset.
3. Do NOT force a target variable if none is clearly evident; set candidateTargetVariable to null for unsupervised, exploratory, or ambiguous tasks.
4. Clearly distinguish recommendations from experimentally trained/tested model performance. Never claim an algorithm is empirically proven to be best before training and cross-validation.
5. Provide 2 to 4 distinct, well-justified analytical objectives covering the strongest opportunities in the dataset (e.g., classification, regression, clustering, forecasting, anomaly detection, association analysis, or exploratory data analysis).
6. For each objective, rank 3 to 4 suitable algorithms with concrete advantages, limitations, preprocessing steps, evaluation metrics, statistical techniques, and business applications.`;

      const prompt = `Dataset Profile:\n${JSON.stringify(compactProfile, null, 2)}\n\nUser Business Question:\n${userQuestion}\n\nGenerate the structured JSON advisory report.`;

      const { text: rawText, modelUsed } = await generateWithFallback(prompt, systemInstruction);

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const fenced = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
        parsed = JSON.parse(fenced);
      }

      res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
        modelUsed,
      });
    } catch (err: unknown) {
      const { status, message } = parseApiError(err);
      console.error('[/api/analyze] error:', status, message);
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, '..', 'dist');
    const fallbackDistPath = path.resolve(__dirname);
    const staticDir = path.basename(fallbackDistPath) === 'dist' ? fallbackDistPath : distPath;
    app.use(express.static(staticDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
