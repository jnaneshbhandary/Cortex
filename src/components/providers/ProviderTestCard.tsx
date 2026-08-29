import { useState } from 'react'
import { Check, RefreshCcw } from 'lucide-react'
import type { Provider } from '../../types'
import { ProvidersApiError, providersApi } from '../../services/api/providers'

export function ProviderTestCard({ projectId, provider, onTested }: { projectId: string; provider: Provider; onTested: (provider: Provider) => void }) {
  const [testing, setTesting] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('')
  const test = async () => { setTesting(true); setError(''); try { const result = await providersApi.testProvider(projectId, provider.id); onTested(result.provider); setMessage(result.result.reason) } catch (cause) { setError(cause instanceof ProvidersApiError ? cause.message : 'Connection test failed.') } finally { setTesting(false) } }
  return <div className="setup-provider-card"><div className="setup-provider"><span className="provider-logo">{provider.type.slice(0, 2).toUpperCase()}</span><div><b>{provider.name}</b><small>Credential configured · {provider.status}</small></div><span className={`badge badge-${provider.lastTestStatus === 'success' ? 'green' : provider.lastTestStatus === 'failed' ? 'red' : 'amber'}`}><i />{provider.lastTestStatus ?? 'NOT TESTED'}</span></div><div className="setup-test-row">{message && <span className="test-reason"><Check size={14} />{message}</span>}{error && <span className="test-reason error">{error}</span>}<button className="button button-outline" onClick={() => void test()} disabled={testing}>{testing ? <><RefreshCcw className="spin" size={14} />Testing…</> : 'Test connection'}</button></div></div>
}
