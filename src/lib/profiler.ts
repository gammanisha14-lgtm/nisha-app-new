import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  CategoryFrequency,
  ColumnProfile,
  DataQualityIssue,
  DatasetProfile,
  InferredColumnType,
  NumericStats,
} from '../types/analytics';

function isMissingValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    return (
      trimmed === '' ||
      trimmed === 'null' ||
      trimmed === 'na' ||
      trimmed === 'n/a' ||
      trimmed === 'nan' ||
      trimmed === 'none' ||
      trimmed === 'undefined'
    );
  }
  if (typeof value === 'number' && Number.isNaN(value)) return true;
  return false;
}

function parseNumericValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/,/g, '');
    if (cleaned === '') return null;
    if (/^[-+]?\d*\.?\d+([eE][-+]?\d+)?$/.test(cleaned)) {
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function isBooleanValue(value: unknown): boolean {
  if (typeof value === 'boolean') return true;
  if (typeof value === 'string') {
    const lowered = value.trim().toLowerCase();
    return ['true', 'false', 'yes', 'no'].includes(lowered);
  }
  return false;
}

function isDateValue(value: unknown): boolean {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return true;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length < 6 || trimmed.length > 35) return false;
    // Require date-like separators or ISO pattern to avoid classifying plain numbers as dates.
    if (!/\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/.test(trimmed)) {
      return false;
    }
    const parsed = Date.parse(trimmed);
    return !Number.isNaN(parsed);
  }
  return false;
}

function round(val: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function computeNumericStats(numbers: number[]): NumericStats {
  const sorted = [...numbers].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = quantile(sorted, 0.5);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outlierCount = sorted.filter((v) => v < lowerFence || v > upperFence).length;

  const variance =
    n > 1
      ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1)
      : 0;

  return {
    min: round(sorted[0], 4),
    max: round(sorted[n - 1], 4),
    mean: round(mean, 4),
    median: round(median, 4),
    stdDev: round(Math.sqrt(variance), 4),
    q1: round(q1, 4),
    q3: round(q3, 4),
    outlierCount,
  };
}

function normalizeCell(value: unknown): string | number | boolean | null {
  if (isMissingValue(value)) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? round(value, 6) : null;
  return String(value).trim();
}

export async function parseAndProfileFile(file: File): Promise<DatasetProfile> {
  const lowerName = file.name.toLowerCase();
  const isCsv = lowerName.endsWith('.csv');
  const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');

  if (!isCsv && !isExcel) {
    throw new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.');
  }

  let rawRows: Record<string, unknown>[] = [];
  let columnNames: string[] = [];
  let sheetName: string | undefined;

  if (isCsv) {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error('The uploaded CSV file is empty.');
    }
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });
    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(`Could not parse CSV file: ${parsed.errors[0].message}`);
    }
    rawRows = parsed.data;
    columnNames = (parsed.meta.fields ?? []).map((name) => name.trim()).filter(Boolean);
    if (columnNames.length === 0 && rawRows.length > 0) {
      columnNames = Object.keys(rawRows[0]);
    }
  } else {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    if (workbook.SheetNames.length === 0) {
      throw new Error('The uploaded Excel workbook contains no sheets.');
    }
    sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: null,
      raw: true,
    });
    const headerSet = new Set<string>();
    for (const row of rawRows) {
      for (const key of Object.keys(row)) {
        headerSet.add(key);
      }
    }
    columnNames = Array.from(headerSet);
  }

  if (columnNames.length === 0 || rawRows.length === 0) {
    throw new Error('The uploaded dataset does not contain any readable rows and columns.');
  }

  const rowCount = rawRows.length;
  const columnCount = columnNames.length;

  // Detect exact duplicate rows
  const seenRows = new Set<string>();
  let duplicateRowCount = 0;
  for (const row of rawRows) {
    const signature = JSON.stringify(columnNames.map((col) => normalizeCell(row[col])));
    if (seenRows.has(signature)) {
      duplicateRowCount += 1;
    } else {
      seenRows.add(signature);
    }
  }

  const columns: ColumnProfile[] = [];
  let totalMissingCells = 0;
  const dataQualityIssues: DataQualityIssue[] = [];
  const preprocessingSet = new Set<string>();

  for (const col of columnNames) {
    const nonNullValues: unknown[] = [];
    const stringValues: string[] = [];
    const numericValues: number[] = [];
    let boolMatches = 0;
    let dateMatches = 0;

    for (const row of rawRows) {
      const value = row[col];
      if (!isMissingValue(value)) {
        nonNullValues.push(value);
        const normalized = normalizeCell(value);
        stringValues.push(normalized === null ? '' : String(normalized));

        const num = parseNumericValue(value);
        if (num !== null) numericValues.push(num);
        if (isBooleanValue(value)) boolMatches += 1;
        if (isDateValue(value)) dateMatches += 1;
      }
    }

    const nonNullCount = nonNullValues.length;
    const missingCount = rowCount - nonNullCount;
    const missingPercentage = round((missingCount / rowCount) * 100, 2);
    totalMissingCells += missingCount;

    const valueCounts = new Map<string, number>();
    for (const s of stringValues) {
      valueCounts.set(s, (valueCounts.get(s) ?? 0) + 1);
    }
    const uniqueCount = valueCounts.size;

    let inferredType: InferredColumnType = 'text';
    let mixedTypeWarning = false;

    if (nonNullCount === 0) {
      inferredType = 'empty';
    } else {
      const numericRatio = numericValues.length / nonNullCount;
      const boolRatio = boolMatches / nonNullCount;
      const dateRatio = dateMatches / nonNullCount;

      if (boolRatio >= 0.9 && uniqueCount <= 2) {
        inferredType = 'boolean';
      } else if (numericRatio >= 0.85) {
        inferredType = 'numeric';
        if (numericRatio < 1) {
          mixedTypeWarning = true;
        }
      } else if (dateRatio >= 0.85) {
        inferredType = 'date';
      } else if (uniqueCount <= Math.min(25, Math.max(10, Math.floor(rowCount * 0.3)))) {
        inferredType = 'categorical';
      } else {
        const avgLength =
          stringValues.reduce((acc, s) => acc + s.length, 0) / nonNullCount;
        inferredType = avgLength > 28 ? 'text' : 'categorical';
      }
    }

    let numericStats: NumericStats | undefined;
    if (inferredType === 'numeric' && numericValues.length > 0) {
      numericStats = computeNumericStats(numericValues);
    }

    let topCategories: CategoryFrequency[] | undefined;
    if (inferredType === 'categorical' || inferredType === 'boolean') {
      topCategories = Array.from(valueCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([value, count]) => ({
          value,
          count,
          percentage: round((count / nonNullCount) * 100, 1),
        }));
    }

    const sampleValues = Array.from(valueCounts.keys()).slice(0, 4);

    columns.push({
      name: col,
      inferredType,
      nonNullCount,
      missingCount,
      missingPercentage,
      uniqueCount,
      numericStats,
      topCategories,
      sampleValues,
      mixedTypeWarning,
    });

    // Data quality checks
    if (inferredType === 'empty') {
      dataQualityIssues.push({
        severity: 'high',
        column: col,
        title: `Completely empty column: ${col}`,
        detail: 'All rows have missing values in this column.',
      });
      preprocessingSet.add(`Drop the empty column "${col}" before modeling.`);
    } else if (missingPercentage >= 30) {
      dataQualityIssues.push({
        severity: 'high',
        column: col,
        title: `High missingness in ${col} (${missingPercentage}%)`,
        detail: `${missingCount} of ${rowCount} values are missing.`,
      });
      preprocessingSet.add(
        `Evaluate dropping "${col}" or applying domain-aware imputation with a missingness indicator flag.`
      );
    } else if (missingCount > 0) {
      dataQualityIssues.push({
        severity: 'medium',
        column: col,
        title: `Missing values in ${col} (${missingPercentage}%)`,
        detail: `${missingCount} of ${rowCount} values are missing.`,
      });
      preprocessingSet.add(
        inferredType === 'numeric'
          ? `Impute missing numeric values in "${col}" using median or mean (median is preferred if skewed).`
          : `Impute missing categorical/text values in "${col}" with the mode or an explicit "Unknown" category.`
      );
    }

    if (mixedTypeWarning) {
      dataQualityIssues.push({
        severity: 'medium',
        column: col,
        title: `Mixed data types in ${col}`,
        detail: `${nonNullCount - numericValues.length} non-numeric entries appear inside a predominantly numeric column.`,
      });
      preprocessingSet.add(
        `Inspect and coerce non-numeric strings in "${col}" (e.g., currency symbols, units, or text errors).`
      );
    }

    if (nonNullCount > 1 && uniqueCount === 1) {
      dataQualityIssues.push({
        severity: 'low',
        column: col,
        title: `Constant column: ${col}`,
        detail: 'Contains only one unique value and adds zero predictive variance.',
      });
      preprocessingSet.add(`Remove constant column "${col}" to reduce noise.`);
    }

    if (numericStats && numericStats.outlierCount > 0) {
      const outlierPct = round((numericStats.outlierCount / numericValues.length) * 100, 1);
      dataQualityIssues.push({
        severity: outlierPct > 5 ? 'medium' : 'low',
        column: col,
        title: `Potential outliers in ${col} (${numericStats.outlierCount} rows)`,
        detail: `${outlierPct}% of numeric values fall outside the 1.5× IQR fence.`,
      });
      preprocessingSet.add(
        `Review extreme values in "${col}"; consider winsorization, log transformation, or robust scaling depending on the chosen algorithm.`
      );
    }

    if (inferredType === 'categorical' && uniqueCount > 20 && rowCount >= 50) {
      dataQualityIssues.push({
        severity: 'low',
        column: col,
        title: `High cardinality in ${col} (${uniqueCount} distinct values)`,
        detail: 'Many unique categories may represent an ID field or require grouped encoding.',
      });
      preprocessingSet.add(
        `Check whether "${col}" is an identifier to exclude; otherwise use target/frequency encoding or group rare categories.`
      );
    }
  }

  if (duplicateRowCount > 0) {
    const dupPct = round((duplicateRowCount / rowCount) * 100, 2);
    dataQualityIssues.push({
      severity: dupPct >= 5 ? 'high' : 'medium',
      title: `Duplicate rows detected (${duplicateRowCount})`,
      detail: `${dupPct}% of rows are exact duplicates across all columns.`,
    });
    preprocessingSet.add(
      `Investigate and deduplicate the ${duplicateRowCount} exact duplicate rows to prevent train/test leakage.`
    );
  }

  const hasNumeric = columns.some((c) => c.inferredType === 'numeric');
  const hasCategorical = columns.some((c) => c.inferredType === 'categorical' || c.inferredType === 'boolean');
  const hasDate = columns.some((c) => c.inferredType === 'date');

  if (hasNumeric) {
    preprocessingSet.add('Standardize or normalize numeric features for distance-based, linear, and neural models.');
  }
  if (hasCategorical) {
    preprocessingSet.add('Encode categorical variables (one-hot, ordinal, or native categorical handling) before training.');
  }
  if (hasDate) {
    preprocessingSet.add('Extract calendar features (year, month, day of week, seasonality) from date columns if forecasting or trend modeling.');
  }

  const previewRows = rawRows.slice(0, 10).map((row) => {
    const normalizedRow: Record<string, string | number | boolean | null> = {};
    for (const col of columnNames) {
      normalizedRow[col] = normalizeCell(row[col]);
    }
    return normalizedRow;
  });

  const totalCells = rowCount * columnCount;

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    fileFormat: isCsv ? 'CSV' : 'Excel',
    sheetName,
    rowCount,
    columnCount,
    duplicateRowCount,
    duplicateRowPercentage: round((duplicateRowCount / rowCount) * 100, 2),
    totalMissingCells,
    totalMissingPercentage: totalCells > 0 ? round((totalMissingCells / totalCells) * 100, 2) : 0,
    columns,
    previewRows,
    columnNames,
    dataQualityIssues,
    recommendedPreprocessing: Array.from(preprocessingSet),
  };
}
