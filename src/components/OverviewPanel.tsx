import { Activity, AlertTriangle, CircleHelp, Users } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../i18n/useTranslation';
import { displayUpazila } from '../i18n/placeNames';
import { Metric, Section, formatNumber } from './UI';
import { PriorityQueue } from './PriorityQueue';

export function OverviewPanel() {
  const { access, resources, scenario } = useAppStore();
  const t = useT();
  if (!access) return <div className="panel-loading">{t('calculatingAccess')}</div>;
  const { summary } = access;
  return <>
    <div className="scenario-callout"><Activity size={17} /><div><strong>{scenario.name === 'Feni 2024 practice' ? t('practiceScenario') : scenario.name}</strong><span>{t('historicalRecords')}</span></div></div>
    <div className="metric-grid">
      <Metric label={t('reachablePopulation')} value={formatNumber(summary.reachablePopulation)} detail={t('ofEstimatedTotal', { percent: (summary.reachablePopulation / summary.totalPopulation * 100).toFixed(1) })} tone="success" />
      <Metric label={t('newlyDisconnected')} value={formatNumber(summary.newlyDisconnectedPopulation)} detail={t(summary.newlyDisconnectedAreas === 1 ? 'populationAreaSingular' : 'populationAreas', { count: summary.newlyDisconnectedAreas })} tone="danger" />
      <Metric label={t('uncertainAccess')} value={formatNumber(summary.uncertainPopulation)} detail={t('uncertainAccessDetail')} tone="warning" />
      <Metric label={t('availableResources')} value={`${resources.filter((item) => item.available).length}/${resources.length}`} detail={t('simulatedInventory')} />
    </div>
    <Section title={t('priorityQueue')} description={t('priorityQueueDesc')}><PriorityQueue limit={6} /></Section>
    <Section title={t('upazilaComparison')} description={t('upazilaComparisonDesc')}>
      <div className="table-wrap"><table><thead><tr><th>{t('upazila')}</th><th>{t('reachable')}</th><th>{t('newlyCutOff')}</th></tr></thead><tbody>{Object.entries(access.byUpazila).map(([name, row]) => <tr key={name}><td>{displayUpazila(name, t)}</td><td>{formatNumber(row.reachable)}<small> / {formatNumber(row.total)}</small></td><td className={row.newlyDisconnected ? 'danger-text' : ''}>{formatNumber(row.newlyDisconnected)}</td></tr>)}</tbody></table></div>
    </Section>
    <div className="limitation-note"><AlertTriangle size={16} /><p>{t('accessLimitation')}</p></div>
    <div className="limitation-note"><CircleHelp size={16} /><p>{t('populationLimitation')}</p></div>
    <div className="limitation-note"><Users size={16} /><p>{t('silenceLimitation')}</p></div>
  </>;
}
