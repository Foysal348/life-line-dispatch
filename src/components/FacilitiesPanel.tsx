import { useState } from 'react';
import { Building2, MapPinned } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { HospitalStatus } from '../data/types';
import { analyzeCamps } from '../workers/analysisClient';
import type { CampCoverage } from '../engines/coverage';
import { Badge, EmptyState, Section, formatNumber } from './UI';
import { useT } from '../i18n/useTranslation';
import { displayHospitalName } from '../i18n/placeNames';

const statuses: HospitalStatus[] = ['operational', 'limited', 'overloaded', 'inaccessible', 'unavailable', 'unknown'];

export function FacilitiesPanel() {
  const { network, scenario, setHospitalStatus, camps, language, access } = useAppStore();
  const [coverage, setCoverage] = useState<CampCoverage[]>([]);
  const [busy, setBusy] = useState(false);
  const t = useT();
  const runCamps = async () => { setBusy(true); try { setCoverage(await analyzeCamps(scenario, camps)); } finally { setBusy(false); } };
  return <>
    <div className="panel-intro"><h1>{t('healthcareFacilities')}</h1><p>{t('facilitiesIntro')}</p></div>
    <div className="info-box"><p>{t('facilityScope')}</p></div>
    <div className="limitation-note"><p>{t('hospitalStatusHelp')}</p></div>
    {access && <div className="result-count">{t('uncertainAccess')}: {formatNumber(access.summary.uncertainPopulation)} · {t('limited')}: {formatNumber(access.summary.serviceConstrainedPopulation)}</div>}
    <Section title={t('publicFacilityStatus')} description={t('publicFacilityDesc')}>
      <div className="facility-list">{network?.hospitals.filter((hospital) => hospital.kind === 'district' || hospital.kind === 'upazila').map((hospital) => {
        const status = scenario.hospitalStatuses[hospital.id] ?? 'operational';
        return <article key={hospital.id}><div className="facility-icon"><Building2 size={19} /></div><div><strong>{displayHospitalName(hospital, language, t)}</strong><small>{t('practiceTimestamp', { kind: hospital.kind })}</small></div><select value={status} onChange={(event) => setHospitalStatus(hospital.id, event.target.value as HospitalStatus)} aria-label={`Status for ${hospital.name}`}>{statuses.map((value) => <option key={value} value={value}>{t(value)}</option>)}</select></article>;
      })}</div>
    </Section>
    <Section title={t('campCoverage')} description={t('campCoverageDesc')}>
      <button className="button primary wide" disabled={busy || !network} onClick={runCamps}><MapPinned size={16} />{busy ? t('analyzingCoverage') : t('analyzeCamps')}</button>
      {coverage.length ? <div className="camp-list">{coverage.map((item) => <article key={item.candidate.id}><div><strong>{item.candidate.name}</strong><small>{t('additionalPeople', { count: formatNumber(item.incrementalPopulation), areas: item.incrementalAreas })}</small></div><Badge tone={item.candidate.suitability === 'field-verified' ? 'success' : 'warning'}>{item.candidate.suitability === 'field-verified' ? t('simulatedVerified') : t('pendingVerification')}</Badge></article>)}</div> : <EmptyState title={t('coverageNotCalculated')} detail={t('coverageNotCalculatedDetail')} />}
    </Section>
  </>;
}
