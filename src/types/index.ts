export type Status = 'active' | 'idle' | 'warning' | 'success' | 'error' | 'disabled'
export type RepresentationType = 'AICL-compact' | 'structured-json' | 'natural-language'

export interface User { id: string; name: string; email: string; initials: string }
export interface Workspace { id: string; name: string; ownerId: string; createdAt: string; updatedAt: string }
export interface AuthUser { id: string; name: string; email: string; createdAt: string; updatedAt: string }
export type ProjectStatus = 'active' | 'archived'
export interface Project { id: string; workspaceId: string; name: string; slug: string; description: string | null; status: ProjectStatus; createdAt: string; updatedAt: string }
export interface Model { id: string; provider: string; displayName: string; context: number; costPer1k: number; capability: string; status: Status }
export type ProviderType = 'openai' | 'anthropic' | 'google' | 'local'
export type ProviderStatus = 'connected' | 'disconnected' | 'error'
export type ProviderTestStatus = 'success' | 'failed' | 'unavailable'
export interface Provider { id: string; projectId: string; type: ProviderType; name: string; status: ProviderStatus; credentialConfigured: boolean; createdAt: string; updatedAt: string; lastTestedAt: string | null; lastTestStatus: ProviderTestStatus | null }
export interface ApiKey { id: string; name: string; prefix: string; createdAt: string; lastUsed: string; status: Status }
export type OptimizationProfile = 'Maximum Savings' | 'Balanced' | 'Maximum Accuracy' | 'Coding' | 'Research'
export interface OptimizationSettings { profile: OptimizationProfile; input: Record<string, boolean>; translation: { enabled: boolean; input: boolean; output: boolean; representation: RepresentationType; encoder: string; decoder: string; threshold: number; validation: boolean } }
export interface OptimizationStep { id: string; label: string; title: string; status: Status; detail: string; metric?: string; decision?: string }
export interface RequestMetrics { inputTokens: number; contextTokens: number; optimizedTokens: number; outputTokens: number; originalCost: number; optimizedCost: number; translationCost: number; netCost: number; savings: number; savingsPercent: number; latency: number; cacheHit: boolean }
export interface Request { id: string; time: string; task: string; provider: string; model: string; profile: OptimizationProfile; prompt: string; metrics: RequestMetrics; translation: TranslationResult; status: Status }
export interface CacheEntry { id: string; type: 'Exact' | 'Semantic' | 'Prompt Prefix'; query: string; hits: number; tokensSaved: number; costSaved: number; ttl: string; freshness: string }
export interface MemoryEntry { id: string; entity: string; type: 'User' | 'Project' | 'Technology' | 'Document'; relation: string; value: string; confidence: number }
export interface Document { id: string; name: string; type: string; chunks: number; status: 'Uploading' | 'Processing' | 'OCR' | 'Cleaning' | 'Chunking' | 'Embedding' | 'Indexed' | 'Failed'; updatedAt: string }
export interface AnalyticsSummary { netSavings: number; tokensSaved: number; cacheHitRate: number; requests: number; avgLatency: number; compressionRatio: number; totalCost: number }
export interface CostBreakdown { input: number; routing: number; translation: number; output: number; total: number }
export interface TranslationResult { originalTokens: number; encodedTokens: number; decodedTokens: number; translationCost: number; mainModelCost: number; totalCost: number; counterfactualCost: number; netSavings: number; representationType: RepresentationType; validationStatus: 'Passed' | 'Skipped' | 'Fallback'; fallbackUsed: boolean; latency: number; confidence: number }
