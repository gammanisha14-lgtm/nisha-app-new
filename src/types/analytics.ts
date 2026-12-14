export type InferredColumnType =
  | 'numeric'
  | 'categorical'
  | 'date'
  | 'boolean'
  | 'text'
  | 'empty';

export interface NumericStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  q1: number;
  q3: number;
  outlierCount: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: InferredColumnType;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  numericStats?: NumericStats;
  topCategories?: CategoryFrequency[];
  sampleValues: string[];
  mixedTypeWarning?: boolean;
}

export interface DataQualityIssue {
  severity: 'high' | 'medium' | 'low';
  column?: string;
  title: string;
  detail: string;
}

export interface DatasetProfile {
  fileName: string;
  fileSizeBytes: number;
  fileFormat: 'CSV' | 'Excel';
  sheetName?: string;
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  duplicateRowPercentage: number;
  totalMissingCells: number;
  totalMissingPercentage: number;
  columns: ColumnProfile[];
  previewRows: Record<string, string | number | boolean | null>[];
  columnNames: string[];
  dataQualityIssues: DataQualityIssue[];
  recommendedPreprocessing: string[];
}

export interface RankedAlgorithm {
  rank: number;
  name: string;
  family: string;
  suitabilityReason: string;
  advantages: string[];
  limitations: string[];
}

export interface AnalyticalObjective {
  objective: string;
  category: string;
  candidateTargetVariable: string | null;
  candidateInputFeatures: string[];
  rankedAlgorithms: RankedAlgorithm[];
  bestInitialAlgorithm: {
    name: string;
    whySuitable: string;
  };
  preprocessingRequirements: string[];
  evaluationMetrics: string[];
  statisticalTechniques: string[];
  businessApplications: string[];
  expectedInsightsAndLimitations: string;
}

export interface GeminiAnalysisResult {
  executiveSummary: string;
  methodologicalNotice: string;
  potentialBusinessQuestions: string[];
  recommendedKeyFeatures: {
    feature: string;
    role: string;
  }[];
  analyticalObjectives: AnalyticalObjective[];
  prioritizedNextSteps: string[];
  generatedAt: string;
  modelUsed: string;
}
