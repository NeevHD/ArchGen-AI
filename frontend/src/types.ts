export interface ServiceNode {
  id: string;
  type: string;
  label: string;
  description: string;
  alternatives: string;
  monthly_cost_estimate: number;
  service_intervals_or_sla: string;
}

export interface ServiceConnection {
  source: string;
  target: string;
  label: string;
}

export interface AlternativeArchitecture {
  title: string;
  description: string;
  estimated_monthly_cost: number;
  key_differences: string;
}

export interface CostOptimization {
  optimized_cost: number;
  potential_savings: number;
  recommendations: string[];
}

export interface ArchitectureScores {
  overall: number;
  security: number;
  scalability: number;
  reliability: number;
  cost_efficiency: number;
  performance: number;
}

export interface ArchitectureAnalysis {
  validation: string;
  issues: string[];
  trade_offs: string;
  security_analysis: string;
  scalability_analysis: string;
}

export interface ArchitectureSummary {
  overview: string;
  total_monthly_cost: number;
  nodes: ServiceNode[];
  edges: ServiceConnection[];
  alternatives: AlternativeArchitecture[];
  cost_optimization: CostOptimization;
  scores: ArchitectureScores;
  analysis: ArchitectureAnalysis;
}
