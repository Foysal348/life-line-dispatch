import { useEffect, useMemo, useState } from 'react';
import { CheckCircle, MapPin, Search } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { prioritizeCommunities } from '../engines/communities';
import { useT } from '../i18n/useTranslation';
import type { MessageKey } from '../i18n/messages';
import { displayUpazila } from '../i18n/placeNames';
import { Badge, EmptyState, formatNumber } from './UI';

const PAGE_SIZE = 50;

export function CommunitiesPanel() {
  const { network, access, communities, incidents, assignments, selectArea, markContact } = useAppStore();
  const t = useT();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('priority');
  const [page, setPage] = useState(0);
  const recordById = useMemo(() => new Map(communities.map((record) => [record.areaId, record])), [communities]);
  const priorities = useMemo(() => network && access ? prioritizeCommunities(network, access, communities, incidents, assignments) : [], [network, access, communities, incidents, assignments]);
  const rows = useMemo(() => {
    let result = priorities.filter((item) => `${item.upazila} ${displayUpazila(item.upazila, t)} ${item.areaId} ${item.sectorId}`.toLowerCase().includes(query.toLowerCase()));
    if (filter === 'no-contact') result = result.filter((item) => (recordById.get(item.areaId)?.lastContactHours ?? 0) >= 24);
    if (filter === 'no-assistance') result = result.filter((item) => !item.assistanceReceived);
    if (filter === 'conflicting') result = result.filter((item) => recordById.get(item.areaId)?.conflictingReports);
    if (filter === 'access') result = result.filter((item) => item.factors.some((factor) => factor.key === 'access'));
    if (filter === 'unassigned') result = result.filter((item) => item.responseStatus === 'unassigned');
    if (sort === 'population') result = [...result].sort((a, b) => b.population - a.population);
    if (sort === 'upazila') result = [...result].sort((a, b) => a.upazila.localeCompare(b.upazila) || a.sectorId.localeCompare(b.sectorId));
    return result;
  }, [priorities, recordById, query, filter, sort]);
  useEffect(() => { setPage(0); }, [query, filter, sort]);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  return <>
    <div className="panel-intro"><h1>{t('communityVerification')}</h1><p>{t('communityIntro')}</p></div>
    <div className="filter-bar"><label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('searchAreas')} /></label><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label={t('filterCommunities')}><option value="all">{t('allCommunities')}</option><option value="no-contact">{t('noContact24')}</option><option value="no-assistance">{t('noAssistance')}</option><option value="conflicting">{t('conflictingReports')}</option><option value="access">{t('accessDisruption')}</option><option value="unassigned">{t('unassigned')}</option></select><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label={t('sortCommunities')}><option value="priority">{t('priority')}</option><option value="population">{t('population')}</option><option value="upazila">{t('upazila')}</option></select></div>
    <div className="result-count">{t('communityResultNote', { count: rows.length })}</div>
    {visible.length ? <div className="community-list">{visible.map((item) => {
      const record = recordById.get(item.areaId);
      if (!record) return null;
      return <article className="community-card" key={item.areaId}><div className="card-title"><div><strong>{displayUpazila(item.upazila, t)} · {t('area')} {item.sectorId}</strong><span>{t('sectorIdentity')}</span></div><Badge tone={item.category === 'immediate-review' ? 'danger' : 'info'}>{t(({ 'immediate-review': 'immediateReview', high: 'high', routine: 'routine', monitor: 'monitor' } as const)[item.category])}</Badge></div><div className="community-stats"><span>{t('estResidents', { count: formatNumber(item.population) })}</span><span>{t('contactHours', { hours: record.lastContactHours })}</span><span>{record.sosReceived ? t('sosReceived') : t('noSosReceived')}</span><span>{t(({ unassigned: 'unassigned', assigned: 'assigned', 'en-route': 'enRoute', arrived: 'arrived', 'assistance-confirmed': 'assistanceConfirmed', resolved: 'resolved', cancelled: 'cancelled' } as const)[item.responseStatus])}</span></div><details className="priority-explain"><summary>{t('priorityIdentity')}</summary><p>{t('priorityDataNote')}</p><ul>{item.factors.map((factor) => <li key={factor.key}>{t(({ contact: 'factorContact', access: 'factorAccess', 'existing-access': 'factorExistingAccess', uncertainty: 'factorUncertainty', assistance: 'factorAssistance', assignment: 'factorAssignment', cancelled: 'factorCancelled', conflict: 'factorConflict', population: 'factorPopulation' } as const)[factor.key] as MessageKey)}: +{factor.points}</li>)}</ul><p className="technical-detail">{t('fullH3')}: {item.areaId}<br />{t('coordinates')}: {item.lat.toFixed(5)}, {item.lon.toFixed(5)}<br />{t('lastAssistance')}: {item.lastAssistanceAt ?? (item.assistanceReceived ? t('assistanceTimeUnknown') : t('none'))}</p></details><div className="card-actions"><button className="button secondary" onClick={() => selectArea(item.areaId)}><MapPin size={15} />{t('map')}</button><button className="button primary" disabled={record.lastContactHours === 0} onClick={() => markContact(item.areaId)}><CheckCircle size={15} />{record.lastContactHours === 0 ? t('contactVerified') : t('markContactVerified')}</button></div></article>;
    })}</div> : <EmptyState title={t('noMatchingCommunities')} detail={t('noMatchingDetail')} />}
    <div className="pagination"><button className="button secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('previous')}</button><span>{t('pageOf', { page: page + 1, pages: pageCount })}</span><button className="button secondary" disabled={page >= pageCount - 1} onClick={() => setPage(page + 1)}>{t('next')}</button></div>
  </>;
}
