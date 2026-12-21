import { useEffect, useRef, useState } from 'react';
import { FlaskConical, Wrench } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { analyzeRepairs, StaleAnalysisError } from '../workers/analysisClient';
import type { InfrastructureAnalysis, RepairResult } from '../engines/infrastructure';
import { Badge, EmptyState, Section, formatNumber } from './UI';
import { useT } from '../i18n/useTranslation';

export function InfrastructurePanel() {
  const { scenario, network, selectRoad, updateScenario } = useAppStore();
  const [analysis, setAnalysis] = useState<InfrastructureAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<RepairResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestVersion = useRef(0);
  const t = useT();
  useEffect(() => {
    requestVersion.current += 1;
    setAnalysis(null); setPreview(null); setBusy(false); setError(null);
  }, [scenario]);
  const run = async () => {
    const version = ++requestVersion.current;
    setBusy(true); setError(null); setPreview(null);
    try {
      const result = await analyzeRepairs(scenario);
      if (version === requestVersion.current) setAnalysis(result);
    } catch (reason) { if (version === requestVersion.current && !(reason instanceof StaleAnalysisError)) setError(reason instanceof Error ? reason.message : 'Repair analysis failed'); }
    finally { if (version === requestVersion.current) setBusy(false); }
  };
  const planCard = (plan: RepairResult) => <article className="repair-card" key={plan.roadIds.join('-')}><div><strong>{t('road')} {plan.roadIds.join(' + ')}</strong><p>{t('peopleReconnected', { count: formatNumber(plan.gainPopulation) })}</p><small>{plan.lengthM.toFixed(0)} m · {plan.bridge ? t('includesBridge') : t('roadSegment')}</small></div><div className="card-actions"><button className="button secondary" onClick={() => { setPreview(plan); selectRoad(plan.roadIds[0]); }}>{t('preview')}</button><button className="button primary" disabled={!preview || preview.roadIds.join() !== plan.roadIds.join()} title={!preview ? t('applyDisabled') : undefined} onClick={() => { updateScenario({ closedRoads: scenario.closedRoads.filter((id) => !plan.roadIds.includes(id)), reopenedRoads: [...new Set([...scenario.reopenedRoads, ...plan.roadIds])], mode: 'user-defined' }, 'Repair plan applied'); setPreview(null); }}>{t('apply')}</button></div></article>;
  return <>
    <div className="panel-intro"><h1>{t('infrastructureTitle')}</h1><p>{t('infrastructureIntro')}</p></div>
    <button className="button primary wide" disabled={busy || !network} onClick={run}><Wrench size={16} />{busy ? t('evaluatingRepairs') : t('runRepairAnalysis')}</button>
    {error && <div className="error-box">{error}</div>}
    {preview && <div className="preview-banner"><FlaskConical size={18} /><div><strong>{t('previewRoads', { roads: preview.roadIds.join(' + ') })}</strong><span>{t('previewGain', { count: formatNumber(preview.gainPopulation) })}</span></div></div>}
    {analysis && <><div className="analysis-meta"><Badge tone="info">{t('candidates', { count: analysis.candidatesConsidered })}</Badge><span>{t('pairsSearched', { count: analysis.pairsSearched })}</span><span>{analysis.truncated ? t('truncatedPairs', { count: formatNumber(analysis.pairsPossible) }) : t('allPairs')}</span></div><Section title={t('criticalWatchlist')} description={t('criticalDesc')}>{analysis.critical.length ? analysis.critical.slice(0, 5).map((item) => <article className="repair-card" key={item.roadId}><strong>{t('road')} {item.roadId}</strong><p>{t('peopleLoseAccess', { count: formatNumber(item.populationCut) })}</p><small>{item.lengthM.toFixed(0)} m · {item.bridge ? t('includesBridge') : t('roadSegment')}</small></article>) : <EmptyState title={t('noCritical')} detail={t('noCriticalDetail')} />}</Section><Section title={t('singleRepairs')} description={t('singleRepairsDesc')}>{analysis.single.length ? analysis.single.slice(0, 6).map(planCard) : <EmptyState title={t('noClosedRoads')} detail={t('noClosedDetail')} />}</Section><Section title={t('jointRepairs')} description={t('jointRepairsDesc')}>{analysis.pairs.length ? analysis.pairs.slice(0, 6).map(planCard) : <EmptyState title={t('noPairs')} detail={t('noPairsDetail')} />}</Section><Section title={t('repairSequence')} description={t('repairSequenceDesc')}>{analysis.sequence.length ? analysis.sequence.map((step) => <article className="repair-card" key={step.step}><strong>{t('step')} {step.step}: {step.roadIds.join(' + ')}</strong><p>{formatNumber(step.cumulativeGain)}</p><small>{t('incrementalGain')}: {formatNumber(step.incrementalGain)} · {t('cumulativeGain')}: {formatNumber(step.cumulativeGain)}</small></article>) : <EmptyState title={t('noClosedRoads')} detail={t('noClosedDetail')} />}</Section></>}
    {!analysis && !busy && <EmptyState title={t('analysisNotRun')} detail={t('analysisNotRunDetail')} />}
  </>;
}
