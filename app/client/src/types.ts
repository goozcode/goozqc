export type ResultClass = 'pass' | 'assertion_fail' | 'hard_fail';
export type Severity = 'critical' | 'warning' | 'info';
export type FindingCategory = 'verbiage' | 'tone' | 'ambiguity' | 'contradiction' | 'branding' | 'layout' | 'other';
export type AssertionCategory = 'footer' | 'travel' | 'bac' | 'dates' | 'conditional' | 'financial' | 'data_tags' | 'string_consistency' | 'watermark';

export interface AssertionFailure {
  id: string;
  category: AssertionCategory;
  page: string;
  expected: string;
  actual: string;
  details: string;
  screenshotPath?: string;
}

export interface HardFailure {
  errorClass: string;
  message: string;
  stack: string;
  screenshotPath?: string;
  failingSelector?: string;
}

export interface RunStatus {
  schemaVersion: string;
  runId: string;
  timestamp: string;
  eventId: string;
  specPath: string;
  specVersion: string;
  durationMs: number;
  resultClass: ResultClass;
  assertionFailures: AssertionFailure[];
  hardFailure?: HardFailure;
  telemetry: { cliCalls: number; retries: number; pagesAudited: number; syntheticProfileId: number };
  environment: { testUrl: string; watermark: string; nodeVersion: string; playwrightVersion: string };
}

export interface PriorArtCitation {
  correctionId: string;
  similarityScore: number;
  summary: string;
}

export interface Finding {
  id: string;
  severity: Severity;
  category: FindingCategory;
  page: string;
  description: string;
  suggestedFix: string;
  confidence: number;
  priorArtCitations: PriorArtCitation[];
}

export interface SemanticReviewResult {
  schemaVersion: string;
  reviewId: string;
  timestamp: string;
  eventId: string;
  triggerRunId?: string;
  durationMs: number;
  claudeModel: string;
  findings: Finding[];
  patternsFlagged: unknown[];
}

export interface SourceOfTruth {
  schemaVersion: string;
  eventId: string;
  eventName: string;
  slug: string;
  dates: { start: string; end: string; timeZone: string };
  location: { venue: string; address: string; city: string; state: string; country: string; mapUrl?: string };
  urls: { welcome: string; register: string; decline?: string; vanity?: string };
  invitationToken?: string;
  clientAffiliation: 'AES' | 'ACTM' | 'MIC' | 'TAS' | 'MERRILL' | 'none';
  bac: { applicable: boolean; pattern: string; expectedValue?: string };
  contact: { mailboxName: string; mailtoLink: string; hoursOfOperation: string; timeZone: string };
  travelPolicy: {
    hotel: { applicable: boolean; extensionDaysBefore: number; extensionDaysAfter: number };
    air: { applicable: boolean; extensionDaysBefore: number; extensionDaysAfter: number };
    ground: { applicable: boolean };
  };
  registrationTypes: Array<{ name: string; description: string }>;
  requiredVerbiage: string[];
  keyVerbiage: Record<string, string[]>;
  financials?: { baseFee: number; currency: string; optionalAddOns: Array<{ label: string; amount: number }> };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatchHistory {
  schemaVersion: string;
  patchId: string;
  timestamp: string;
  specPath: string;
  versionBefore: string;
  versionAfter: string;
  triggerRunId: string;
  triggerFailure: { errorClass: string; message: string; failingSelector?: string };
  diffSummary: string;
  aiReasoning: string;
  claudeModel: string;
  reviewerNotes?: string;
}

export interface CorrectionRecord {
  correctionId: string;
  page: string;
  section: string;
  category: string;
  severity: Severity;
  originalText: string;
  correctedText: string;
  rationale: string;
  tags: string[];
  eventMetadata: Record<string, string>;
}

export interface RunSummary {
  runId: string;
  timestamp: string;
  resultClass: ResultClass;
  specVersion: string;
  durationMs: number;
  assertionFailureCount: number;
}
