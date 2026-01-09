
export type AnalysisResult = {
  verdict: 'REAL' | 'FAKE' | 'SUSPICIOUS' | 'UNVERIFIED';
  confidence: number;
  reasoning: string;
  keyClaims: string[];
  biasLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  groundingSources: Array<{
    title: string;
    uri: string;
  }>;
};

export type AnalysisStatus = 'idle' | 'analyzing' | 'completed' | 'error';
