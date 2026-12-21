import { useMemo } from 'react';
import { MapPin, PhoneCall } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { prioritizeCommunities } from '../engines/communities';
import { useT } from '../i18n/useTranslation';
import type { MessageKey } from '../i18n/messages';
import { displayUpazila } from '../i18n/placeNames';
import { Badge, EmptyState, formatNumber } from './UI';

const factorKeys: Record<string, MessageKey> = { contact: 'factorContact', access: 'factorAccess', 'existing-access': 'factorExistingAccess', uncertainty: 'factorUncertainty', assistance: 'factorAssistance', assignment: 'factorAssignment', cancelled: 'factorCancelled', conflict: 'factorConflict', population: 'factorPopulation' };
const categoryKeys = { 'immediate-review': 'immediateReview', high: 'high', routine: 'routine', monitor: 'monitor' } as const;
const responseKeys = { unassigned: 'unassigned', assigned: 'assigned', 'en-route': 'enRoute', arrived: 'arrived', 'assistance-confirmed': 'assistanceConfirmed', resolved: 'resolved', cancelled: 'cancelled' } as const;

export function PriorityQueue({ limit }: { limit?: number }) {
  const { network, access, communities, incidents, assignments, selectArea, setView, markContact } = useAppStore();
  const t = useT();
  const priorities = useMemo(() => network && access ? prioritizeCommunities(network, access, communities, incidents, assignments) : [], [network, access, communities, incidents, assignments]);
  const visible = limit ? priorities.slice(0, limit) : priorities;
  if (!visible.length) return <EmptyState title={t('noPriorityRecords')} detail={t('noPriorityDetail')} />;
  return <div className="priority-list">{visible.map((item, index) => {
    const record = communities.find((candidate) => candidate.areaId === item.areaId);
    if (!record) return null;
    return <article className="priority-row" key={item.areaId}>
      <button className="priority-main" onClick={() => { selectArea(item.areaId); setView('communities'); }}>
        <span className="rank">{index + 1}</span>
        <span><strong>{displayUpazila(item.upazila, t)} · {t('area')} {item.sectorId}</strong><small>{t('estResidents', { count: formatNumber(item.population) })} · {t(responseKeys[item.responseStatus])}</small><span className="reason-list"><Badge tone={item.category === 'immediate-review' ? 'danger' : 'warning'}>{t(categoryKeys[item.category])}</Badge><Badge>{t('simulatedOperational')}</Badge></span></span>
      </button>
      <div className="priority-actions"><button className="icon-button" title={t('showMap')} onClick={() => selectArea(item.areaId)}><MapPin size={16} /></button><button className="icon-button" title={t('markContactNow')} disabled={record.lastContactHours === 0} onClick={() => markContact(item.areaId)}><PhoneCall size={16} /></button></div>
      <details className="priority-explain"><summary>{t('whyPriority')}</summary><p>{t('heuristicOnly')}</p><dl><dt>{t('priorityCategory')}</dt><dd>{t('heuristicPoints', { category: t(categoryKeys[item.category]), score: item.score })}</dd><dt>{t('lastVerifiedContact')}</dt><dd>{t('hoursAgo', { hours: record.lastContactHours })}</dd><dt>{t('assistanceHistory')}</dt><dd>{item.assistanceReceived ? `${t('confirmedAssistance')}${item.lastAssistanceAt ? ` · ${item.lastAssistanceAt}` : ''}` : t('noConfirmedAssistance')}</dd><dt>{t('dataConfidence')}</dt><dd>{t('confidenceValue')}</dd></dl><ul>{item.factors.map((factor) => <li key={factor.key}>{t(factorKeys[factor.key])}: +{factor.points}</li>)}</ul><p className="technical-detail">{t('fullH3')}: {item.areaId}<br />{t('coordinates')}: {item.lat.toFixed(5)}, {item.lon.toFixed(5)}</p></details>
    </article>;
  })}</div>;
}
