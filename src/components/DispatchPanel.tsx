import { useEffect, useMemo, useState } from 'react';
import { Ambulance, ArrowRight, Check, CircleStop, Truck, UserCheck } from 'lucide-react';
import { useAppStore, type AssignmentStatus } from '../store/useAppStore';
import { explainUnallocatedIncidents, recommendAllocations, waitingHoursForIncident, type AllocationBlockCode } from '../engines/allocation';
import { SIMULATION_NOW } from '../data/simulation';
import { analyzeResourceRoutes, StaleAnalysisError } from '../workers/analysisClient';
import { Badge, EmptyState, Section, formatNumber } from './UI';
import { useT } from '../i18n/useTranslation';
import { displayCapability, displayIncidentStatus } from '../i18n/operational';

export function DispatchPanel() {
  const { incidents, resources, assignments, assignResource, transitionAssignment, verifyIncident, scenario, language } = useAppStore();
  const t = useT();
  const [routeDistances, setRouteDistances] = useState<Record<string, Float64Array> | null>(null);
  const [routeError, setRouteError] = useState(false);
  const [routeRevision, setRouteRevision] = useState(0);
  useEffect(() => {
    let current = true; setRouteDistances(null); setRouteError(false);
    analyzeResourceRoutes(scenario, resources).then((result) => { if (current) setRouteDistances(result); }).catch((error) => { if (current && !(error instanceof StaleAnalysisError)) setRouteError(true); });
    return () => { current = false; };
  }, [scenario, resources, routeRevision]);
  const recommendations = useMemo(() => routeDistances ? recommendAllocations(incidents, resources, Date.now(), routeDistances, Date.parse(SIMULATION_NOW)) : [], [incidents, resources, routeDistances]);
  const allocationIssues = useMemo(() => routeDistances ? explainUnallocatedIncidents(incidents, resources, routeDistances, recommendations) : [], [incidents, resources, routeDistances, recommendations]);
  const active = assignments.filter((item) => ['assigned', 'departed', 'arrived'].includes(item.status));
  return <>
    <div className="panel-intro"><h1>{t('dispatchCoordination')}</h1><p>{t('dispatchIntro')}</p></div>
    <div className="resource-summary">{(['boat', 'ambulance', 'medical', 'volunteer', 'engineering', 'relief'] as const).map((type) => <div key={type}><span>{t(type === 'boat' ? 'boat' : type === 'ambulance' ? 'ambulance' : type === 'medical' ? 'medical' : type === 'volunteer' ? 'volunteer' : type === 'engineering' ? 'engineering' : 'relief')}</span><strong>{resources.filter((item) => item.type === type && item.available).length}/{resources.filter((item) => item.type === type).length}</strong></div>)}</div>
    <Section title={t('explainableRecommendations')} description={t('recommendationDesc')}>
      {routeError ? <div className="error-box" role="alert"><strong>{t('routeCalculationFailed')}</strong><button className="button secondary" onClick={() => setRouteRevision((value) => value + 1)}>{t('retryRoutes')}</button></div> : !routeDistances ? <EmptyState title={t('checkingRoadAccess')} detail={t('checkingRoadDetail')} /> : recommendations.length ? recommendations.map((recommendation) => {
        const incident = incidents.find((item) => item.id === recommendation.incidentId);
        const resource = resources.find((item) => item.id === recommendation.resourceId);
        if (!incident || !resource) return null;
        return <article className="recommendation" key={recommendation.incidentId}><div><Badge tone="warning">{t('priority')} {recommendation.score}</Badge><h3>{incident.title}</h3><p><strong>{resource.name}</strong> · {t('capacity', { count: resource.capacity })}</p><details><summary>{t('whyPairing')}</summary><ul><li>{t('explanationUrgency', { urgency: incident.urgency })}</li><li>{t('explanationWaiting', { hours: waitingHoursForIncident(incident, Date.now(), Date.parse(SIMULATION_NOW)).toFixed(1) })}</li><li>{t(incident.previousAssistance ? 'explanationPrevious' : 'explanationNoPrevious')}</li><li>{t('explanationPopulation', { count: formatNumber(incident.population) })}</li><li>{t('explanationCapabilities', { capabilities: resource.capabilities.map((capability) => displayCapability(capability, t)).join(', ') })}</li>{recommendation.routeQuality === 'network' && <li>{t('explanationDistance', { distance: `${((recommendation.distanceM ?? 0) / 1000).toFixed(1)} km` })}</li>}{recommendation.routeQuality === 'unavailable' && <li>{t('explanationNoDistance')}</li>}{resource.type === 'boat' && <li>{t('explanationBoat')}</li>}<li>{t('explanationCapacity', { capacity: resource.capacity })}</li></ul></details></div><button className="button primary" onClick={() => assignResource(incident.id, resource.id)}><UserCheck size={15} />{t('approveAssignment')}</button></article>;
      }) : <EmptyState title={t('noFeasible')} detail={t('noFeasibleDetail')} />}
    </Section>
    <Section title={t('unmetIncidents', { count: allocationIssues.length })} description={t('unmetIncidentsDesc')}>{allocationIssues.map((issue) => { const incident = incidents.find((item) => item.id === issue.incidentId); if (!incident) return null; const reasonKeys: Record<AllocationBlockCode, Parameters<typeof t>[0]> = { 'not-verified': 'reasonNotVerified', 'not-waiting': 'reasonNotWaiting', 'no-network-location': 'reasonNoLocation', 'no-compatible-resources': 'reasonNoCapability', 'resources-unavailable': 'reasonUnavailable', 'no-reachable-route': 'reasonNoRoute', 'assigned-to-higher-priority': 'reasonHigherPriority' }; return <article className="unmet-row" key={issue.incidentId}><strong>{incident.title}</strong><p>{t(reasonKeys[issue.code])}</p>{issue.resourceIds.length > 0 && <small>{issue.resourceIds.map((id) => resources.find((resource) => resource.id === id)?.name).filter(Boolean).join(', ')}</small>}</article>; })}</Section>
    <Section title={t('activeAssignments', { count: active.length })} description={t('activeAssignmentDesc')}>
      {active.length ? active.map((assignment) => {
        const incident = incidents.find((item) => item.id === assignment.incidentId);
        const resource = resources.find((item) => item.id === assignment.resourceId);
        if (!incident || !resource) return null;
        const next: Partial<Record<AssignmentStatus, AssignmentStatus>> = { assigned: 'departed', departed: 'arrived', arrived: 'resolved' };
        return <article className="assignment-card" key={assignment.id}><div className="card-title"><strong>{resource.name}</strong><Badge tone="info">{t(assignment.status === 'departed' ? 'departed' : assignment.status === 'arrived' ? 'arrived' : assignment.status === 'resolved' ? 'resolved' : assignment.status === 'cancelled' ? 'cancelled' : 'assigned')}</Badge></div><p>{incident.title}</p><small>{t('assignedAt', { time: new Date(assignment.assignedAt).toLocaleString(language === 'bn' ? 'bn-BD' : 'en-GB') })}</small><div className="card-actions">{next[assignment.status] && <button className="button primary" onClick={() => transitionAssignment(assignment.id, next[assignment.status]!)}>{assignment.status === 'arrived' ? <Check size={15} /> : <ArrowRight size={15} />}{t(next[assignment.status] === 'departed' ? 'departed' : next[assignment.status] === 'arrived' ? 'arrived' : 'resolved')}</button>}<button className="button secondary" onClick={() => transitionAssignment(assignment.id, 'cancelled')}><CircleStop size={15} />{t('releaseReassign')}</button></div></article>;
      }) : <EmptyState title={t('noActiveAssignments')} detail={t('noActiveDetail')} />}
    </Section>
    <Section title={t('incidentQueue', { count: incidents.filter((item) => item.status !== 'resolved').length })}>
      <div className="incident-list">{incidents.map((incident) => <article key={incident.id}><div><strong>{incident.title}</strong><small>{t('estimatedPeople', { count: formatNumber(incident.population), urgency: incident.urgency, source: t(incident.source === 'simulated' ? 'simulatedOperational' : incident.source === 'manual' ? 'manual' : incident.source === 'local-parser' ? 'localParser' : 'aiAssisted') })}</small><small>{incident.verified ? `${t('verifiedLabel')}: ${incident.verifiedAt ?? t('assistanceTimeUnknown')}` : t('reasonNotVerified')}</small></div><Badge tone={incident.status === 'waiting' ? 'warning' : 'neutral'}>{displayIncidentStatus(incident.status, t)}</Badge>{!incident.verified && <button className="button secondary" onClick={() => verifyIncident(incident.id)}>{t('verify')}</button>}</article>)}</div>
    </Section>
    <Section title={t('resourceInventory')}><div className="resource-list">{resources.map((resource) => <div key={resource.id}>{resource.type === 'ambulance' ? <Ambulance size={17} /> : <Truck size={17} />}<span><strong>{resource.name}</strong><small>{resource.capabilities.map((capability) => displayCapability(capability, t)).join(', ')}</small></span><Badge tone={resource.available ? 'success' : 'neutral'}>{resource.available ? t('available') : t('assigned')}</Badge></div>)}</div></Section>
  </>;
}
