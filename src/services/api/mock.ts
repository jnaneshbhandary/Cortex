import type { AnalyticsSummary, ApiKey, CacheEntry, Document, MemoryEntry, OptimizationSettings, Request, TranslationResult, User } from '../../types'

const wait = <T,>(value: T, ms = 160) => new Promise<T>(resolve => window.setTimeout(() => resolve(value), ms))
export const currentUser: User = { id: 'usr_01', name: 'Maya Chen', email: 'maya@northstar.dev', initials: 'MC' }
export const settings: OptimizationSettings = { profile: 'Balanced', input: { markdown: true, ocr: true, html: true, dedupe: true, compression: true, rewriting: false, pruning: true, estimation: true, cost: true }, translation: { enabled: true, input: true, output: true, representation: 'AICL-compact', encoder: 'Gateway Small 1.3B', decoder: 'Gateway Small 1.3B', threshold: 0.12, validation: true } }
export const cacheEntries: CacheEntry[] = [
  { id: 'cache_7fd2', type: 'Semantic', query: 'How do I rotate a JWT signing key?', hits: 182, tokensSaved: 12940, costSaved: 0.82, ttl: '24 hours', freshness: 'Fresh' },
  { id: 'cache_9ac1', type: 'Exact', query: 'List the supported billing events', hits: 74, tokensSaved: 3150, costSaved: 0.24, ttl: '7 days', freshness: 'Fresh' },
  { id: 'cache_2b11', type: 'Prompt Prefix', query: 'You are a senior support engineer...', hits: 893, tokensSaved: 40210, costSaved: 2.41, ttl: '30 days', freshness: 'Aging' },
]
export const memoryEntries: MemoryEntry[] = [
  { id: 'mem_01', entity: 'Cortex', type: 'Project', relation: 'uses', value: 'Python', confidence: 0.99 },
  { id: 'mem_02', entity: 'Cortex', type: 'Project', relation: 'uses', value: 'PostgreSQL', confidence: 0.97 },
  { id: 'mem_03', entity: 'Authentication', type: 'Technology', relation: 'depends_on', value: 'JWT', confidence: 0.94 },
  { id: 'mem_04', entity: 'Cortex', type: 'Project', relation: 'contains', value: 'auth.py', confidence: 0.91 },
]
export const documents: Document[] = [
  { id: 'doc_01', name: 'engineering-handbook.pdf', type: 'PDF', chunks: 842, status: 'Indexed', updatedAt: 'Today, 09:42' },
  { id: 'doc_02', name: 'auth-service.md', type: 'MD', chunks: 114, status: 'Indexed', updatedAt: 'Yesterday' },
  { id: 'doc_03', name: 'incident-2024-11.docx', type: 'DOCX', chunks: 0, status: 'Processing', updatedAt: 'Just now' },
]
export const apiKeys: ApiKey[] = [{ id: 'key_01', name: 'Production gateway', prefix: 'gw_live_••••••••d91c', createdAt: 'Aug 14, 2026', lastUsed: '2 min ago', status: 'active' }, { id: 'key_02', name: 'Local development', prefix: 'gw_test_••••••••a218', createdAt: 'Jul 02, 2026', lastUsed: '3 hours ago', status: 'active' }]
export const summary: AnalyticsSummary = { netSavings: 426.18, tokensSaved: 1842301, cacheHitRate: 38.4, requests: 18420, avgLatency: 842, compressionRatio: 42.7, totalCost: 812.66 }

export const getOptimizationSettings = () => wait(settings)
export const getCacheEntries = () => wait(cacheEntries)
export const getMemoryEntries = () => wait(memoryEntries)
export const getDocuments = () => wait(documents)
export const getApiKeys = () => wait(apiKeys)
export const getAnalyticsSummary = () => wait(summary)
export const getUser = () => wait(currentUser)

const stableHash = (text: string) => [...text].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7)
export const simulateRequest = async (prompt: string): Promise<Request> => {
  const hash = stableHash(prompt.trim() || 'empty request')
  const inputTokens = Math.max(184, Math.round(prompt.trim().split(/\s+/).filter(Boolean).length * 1.45 + 690))
  const cacheHit = hash % 11 === 0
  const contextTokens = inputTokens + 1342
  const compressed = Math.round(contextTokens * (0.63 + (hash % 9) / 100))
  const translationWorthwhile = hash % 7 !== 0 && compressed > 500
  const encodedTokens = translationWorthwhile ? Math.round(compressed * (0.46 + (hash % 5) / 100)) : compressed
  const translationCost = translationWorthwhile ? 0.0011 : 0
  const mainModelCost = cacheHit ? 0 : encodedTokens * 0.0000192
  const originalCost = contextTokens * 0.0000089
  const optimizedCost = cacheHit ? 0.0014 : mainModelCost + translationCost + 0.0018
  const netCost = optimizedCost
  const savings = Math.max(0, originalCost - netCost)
  const metrics = { inputTokens, contextTokens, optimizedTokens: encodedTokens, outputTokens: 268, originalCost, optimizedCost, translationCost, netCost, savings, savingsPercent: Math.round((savings / originalCost) * 1000) / 10, latency: 620 + (hash % 340), cacheHit }
  const translation: TranslationResult = { originalTokens: compressed, encodedTokens, decodedTokens: 386, translationCost, mainModelCost, totalCost: optimizedCost, counterfactualCost: originalCost, netSavings: savings, representationType: translationWorthwhile ? 'AICL-compact' : 'natural-language', validationStatus: translationWorthwhile ? 'Passed' : 'Skipped', fallbackUsed: false, latency: translationWorthwhile ? 118 : 0, confidence: translationWorthwhile ? 0.96 : 0.99 }
  return wait({ id: `req_${hash.toString(16).slice(0, 6)}`, time: 'Just now', task: /python|code|function|bug/i.test(prompt) ? 'Coding / debugging' : 'General analysis', provider: 'OpenAI', model: 'GPT-4.1', profile: 'Balanced', prompt, metrics, translation, status: 'success' })
}

export const getRequests = async (): Promise<Request[]> => {
  const prompts = ['Analyze this Python function, explain why it returns the wrong value, and provide the corrected version.', 'Summarize the latest deployment incident for the engineering team.', 'How do I rotate a JWT signing key safely?']
  return Promise.all(prompts.map(simulateRequest))
}
