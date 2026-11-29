import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { loadDb, saveCases, addAuditLog } from '../mockDb';
import type { Case, Subject, CaseStatus } from '../mockDb';
import {
  Search,
  AlertCircle,
  Shield,
  ClipboardCheck,
  Archive,
  FolderPlus,
  Briefcase,
} from 'lucide-react';

const STAGE_CONFIG: Record<string, {
  status: CaseStatus;
  title: string;
  description: string;
  color: string;
  icon: React.ReactNode;
  filterFn?: (c: Case) => boolean;
}> = {
  '1': {
    status: 'PRELIMINARY',
    title: '1단계 · 조사 계획',
    description: '비위사실 혐의점을 기반으로 조사 목적, 대상 및 일정, 조사관 편성을 수립하고 조사 명령서를 등록하는 단계입니다.',
    color: '#8b5cf6',
    icon: <Search size={22} />,
    filterFn: (c) => c.status === 'PRELIMINARY' || c.status === 'INTAKE',
  },
  '2': {
    status: 'MAIN',
    title: '2단계 · 본조사(증거/출석)',
    description: '피조사자 출석 요구, 문답서·진술조서 작성, 디지털 증거물 수집 및 등록이 진행되는 단계입니다.',
    color: '#3b82f6',
    icon: <Shield size={22} />,
  },
  '3': {
    status: 'REPORTING',
    title: '3단계 · 조사 결과',
    description: '감찰결과보고서 파일 첨부 및 조사관 종합의견서 기록이 진행되는 단계입니다.',
    color: '#10b981',
    icon: <ClipboardCheck size={22} />,
  },
  '4': {
    status: 'DISPOSITION',
    title: '처분심의',
    description: '처분심의위원회 운영, 심의 의결 및 징계 양정 검토가 진행되는 화면입니다.',
    color: '#6366f1',
    icon: <ClipboardCheck size={22} />,
    filterFn: (c) => (c.intakeRoute === '감찰 처분' || c.intakeRoute === '감사 처분') && (c.status === 'DISPOSITION' || !c.finalDisposition),
  },
  '5': {
    status: 'ARCHIVED',
    title: '처분 재심의',
    description: '처분 결과에 이의를 제기하여 재심의가 신청된 목록입니다.',
    color: '#f97316',
    icon: <Archive size={22} />,
    filterFn: (c) => (c.intakeRoute === '감찰 처분' || c.intakeRoute === '감사 처분') && (c as any).appealStatus === 'REQUESTED',
  },
  '6': {
    status: 'ARCHIVED',
    title: '재심의 결과',
    description: '재심의 진행 후 최종 결과가 확정된 목록입니다.',
    color: '#ec4899',
    icon: <Archive size={22} />,
    filterFn: (c) => (c.intakeRoute === '감찰 처분' || c.intakeRoute === '감사 처분') && (c as any).appealStatus === 'RESOLVED',
  },
};

const STAGE_NAV_ITEMS = [
  { key: '1', path: '/cases/stage/1', label: '1. 조사 계획' },
  { key: '2', path: '/cases/stage/2', label: '2. 본조사' },
  { key: '3', path: '/cases/stage/3', label: '3. 조사 결과' },
];

export default function CasesByStage() {
  const { stage } = useParams<{ stage: string }>();
  const navigate = useNavigate();
  const [cases, setCases] = useState<Case[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // 처분심의(4단계) 대상자 직접 등록 모달 상태
  const [isDispModalOpen, setIsDispModalOpen] = useState(false);
  const [dispCategory, setDispCategory] = useState<'감찰 처분' | '감사 처분'>('감찰 처분');
  const [dispNumber, setDispNumber] = useState('');
  const [dispTargetName, setDispTargetName] = useState('');
  const [dispViolation, setDispViolation] = useState('');
  const [dispSummary, setDispSummary] = useState('');

  // 0단계(사건등록)나 7단계(종결사건) 접근 시 적절한 화면으로 이동
  useEffect(() => {
    if (stage === '0') {
      navigate('/cases/stage/1', { replace: true });
    } else if (stage === '7') {
      navigate('/', { replace: true });
    }
  }, [stage, navigate]);

  const currentStageKey = stage && STAGE_CONFIG[stage] ? stage : '1';
  const config = STAGE_CONFIG[currentStageKey];

  useEffect(() => {
    if (!config) return;
    const db = loadDb();
    setSubjects(db.subjects);
    const filteredCases = config.filterFn
      ? db.cases.filter(config.filterFn)
      : db.cases.filter(c => c.status === config.status);
    setCases(filteredCases);
  }, [stage, config]);

  if (!config) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <p style={{ color: 'var(--text-muted)' }}>유효하지 않은 진행 단계입니다.</p>
        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/cases/stage/1')}>
          1단계 조사 계획으로 이동
        </button>
      </div>
    );
  }

  // 심플 1줄 검색 필터링
  const filtered = cases.filter(c => {
    if (!searchTerm) return true;
    const query = searchTerm.toLowerCase();
    const subject = subjects.find(s => s.id === c.subjectId);
    return (
      (c.caseNumber || '').toLowerCase().includes(query) ||
      (c.violationType || '').toLowerCase().includes(query) ||
      (c.summary || '').toLowerCase().includes(query) ||
      (subject?.name || '').toLowerCase().includes(query) ||
      (subject?.militaryId || '').toLowerCase().includes(query) ||
      (subject?.affiliation || '').toLowerCase().includes(query) ||
      (subject?.rank || '').toLowerCase().includes(query)
    );
  });

  return (
    <div>
      {/* 단계별 헤더 */}
      <div className="page-header" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            padding: '0.75rem',
            borderRadius: '0.75rem',
            background: `${config.color}22`,
            color: config.color,
          }}>
            {config.icon}
          </div>
          <div>
            <h1 className="page-title" style={{ color: config.color, margin: 0 }}>{config.title}</h1>
            <p className="page-description" style={{ margin: 0, marginTop: '0.25rem' }}>{config.description}</p>
          </div>
        </div>
        {currentStageKey === '1' && (
          <button
            className="btn btn-primary"
            onClick={() => navigate('/register')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              whiteSpace: 'nowrap',
              padding: '0.6rem 1.1rem',
              fontSize: '0.9rem',
            }}
          >
            <FolderPlus size={18} />
            신규 사건 등록
          </button>
        )}
        {currentStageKey === '4' && (
          <button
            className="btn btn-primary"
            onClick={() => {
              setDispNumber(`처분-${new Date().getFullYear()}-${String(cases.length + 1).padStart(3, '0')}`);
              setIsDispModalOpen(true);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              whiteSpace: 'nowrap',
              padding: '0.6rem 1.1rem',
              fontSize: '0.9rem',
            }}
          >
            <FolderPlus size={18} />
            처분심의 대상자 등록
          </button>
        )}
      </div>

      {/* 단계 바로가기 네비게이터 (감찰조사 진행관리 1~3단계에서만 표시) */}
      {['1', '2', '3'].includes(currentStageKey) && (
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          {STAGE_NAV_ITEMS.map((item) => {
            const isSelected = item.key === currentStageKey;
            return (
              <button
                key={item.key}
                onClick={() => navigate(item.path)}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '999px',
                  border: `1px solid ${isSelected ? config.color : 'var(--surface-border)'}`,
                  background: isSelected ? `${config.color}22` : 'rgba(255,255,255,0.03)',
                  color: isSelected ? config.color : 'var(--text-muted)',
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  fontWeight: isSelected ? 'bold' : 'normal',
                  transition: 'all 0.15s',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* 단일 간결 검색 바 (다중 필터는 직무감찰 현황 전용으로 이전) */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '0.85rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder={`${config.title} 사건 검색 (사건번호, 관련자 성명, 계급, 소속, 비위유형 입력)...`}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-main)',
              fontSize: '0.9rem',
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '0.8rem',
              }}
            >
              초기화
            </button>
          )}
        </div>
      </div>

      {/* 단계별 사건 매트릭스 표 */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <AlertCircle size={44} color="var(--text-muted)" style={{ margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginBottom: '1rem' }}>
            {searchTerm ? '검색어와 일치하는 사건이 없습니다.' : '현재 단계에 등록된 사건이 없습니다.'}
          </p>
          {searchTerm && (
            <button className="btn btn-outline" onClick={() => setSearchTerm('')}>
              검색창 비우기
            </button>
          )}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ maxHeight: '650px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 2 }}>
                <tr style={{ borderBottom: '2px solid var(--surface-border)' }}>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '50px' }}>순번</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>사건번호</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>관련자 (대상자)</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap', minWidth: '150px' }}>비위 유형</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>발생일자</th>
                  {currentStageKey === '4' && (
                    <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap' }}>처분결과</th>
                  )}
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', width: '35%' }}>비위 사실 요지</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '90px' }}>관리</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, idx) => {
                  const subject = subjects.find(s => s.id === c.subjectId);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/cases/${c.id}`)}
                      style={{
                        cursor: 'pointer',
                        borderBottom: '1px solid var(--surface-border)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f1f5f9')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {idx + 1}
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: 'bold', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                        {c.caseNumber}
                      </td>
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        {c.inspectionType === '직무감찰' && c.hasTargetPersons === false ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <span style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: '#f5f3ff',
                              color: '#8b5cf6',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}>
                              <Briefcase size={14} />
                            </span>
                            <div>
                              <div style={{ fontWeight: '700', color: '#64748b', fontSize: '0.88rem' }}>
                                대상자 없음
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#8b5cf6' }}>
                                {c.targetDepartment || c.departmentCode} (업무 실태)
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <span style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: c.inspectionType === '직무감찰' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(59, 130, 246, 0.2)',
                              color: c.inspectionType === '직무감찰' ? '#8b5cf6' : 'var(--primary)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.75rem',
                              fontWeight: 'bold',
                            }}>
                              {c.targetPersonNames
                                ? c.targetPersonNames.slice(0, 1)
                                : (subject?.name?.slice(0, 1) || '관')}
                            </span>
                            <div>
                              <div style={{ fontWeight: '600', color: '#0f172a' }}>
                                {c.targetPersonNames || subject?.name || '미등록'}
                                {subject?.rank && !c.targetPersonNames && (
                                  <span style={{ fontSize: '0.75rem', color: '#475569' }}>
                                    {' '}({subject.rank})
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                                {subject ? `${subject.affiliation} · ${subject.militaryId}` : (c.targetDepartment || '')}
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
                          {(c.violationType || '').split(',').map(s => s.trim()).filter(Boolean).map((v, i) => (
                            <span
                              key={i}
                              style={{
                                display: 'inline-block',
                                whiteSpace: 'nowrap',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '0.35rem',
                                background: '#f1f5f9',
                                color: '#0f172a',
                                fontWeight: '600',
                                fontSize: '0.78rem',
                                border: '1px solid #cbd5e1',
                              }}
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {c.incidentDate}
                      </td>
                      {currentStageKey === '4' && (
                        <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                          {c.finalDisposition ? (
                            <span style={{ color: 'var(--primary)', fontWeight: 'bold', fontSize: '0.82rem' }}>
                              {c.finalDisposition}
                            </span>
                          ) : (
                            <span style={{ padding: '0.2rem 0.55rem', borderRadius: '999px', background: '#fef3c7', color: '#b45309', fontSize: '0.76rem', fontWeight: 'bold' }}>
                              진행 중
                            </span>
                          )}
                        </td>
                      )}
                      <td style={{ padding: '0.75rem', color: 'var(--text-main)', fontSize: '0.8rem' }} title={c.summary}>
                        <div style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: '380px',
                        }}>
                          {c.summary}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/cases/${c.id}`);
                          }}
                        >
                          조회
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 처분심의(4단계) 대상자 등록 모달 */}
      {isDispModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(3px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dispNumber.trim() || !dispTargetName.trim()) {
                alert('처분번호와 대상자를 모두 입력해주세요.');
                return;
              }
              const db = loadDb();
              const newCase: Case = {
                id: `disp-${Date.now()}`,
                caseNumber: dispNumber.trim(),
                subjectId: '',
                inspectionType: dispCategory === '감찰 처분' ? '대인감찰' : '직무감찰',
                hasTargetPersons: true,
                targetPersonNames: dispTargetName.trim(),
                targetDepartment: dispCategory,
                departmentCode: dispCategory,
                violationType: dispViolation.trim() || '규정 위반',
                incidentDate: new Date().toISOString().split('T')[0],
                intakeRoute: dispCategory,
                summary: dispSummary.trim() || `${dispCategory} 처분심의 대상 건 (${dispTargetName.trim()})`,
                status: 'DISPOSITION',
                investigatorId: 'inv-1',
                preliminaryLogs: [],
                summons: [],
                evidence: [],
                seizedItems: [],
                interrogations: [],
              };
              const nextCases = [newCase, ...db.cases];
              saveCases(nextCases);
              addAuditLog(newCase.id, `처분심의 대상자 등록 (${dispCategory} / ${dispNumber.trim()})`);
              setCases(nextCases.filter(c => c.status === 'DISPOSITION'));
              setDispNumber('');
              setDispTargetName('');
              setDispViolation('');
              setDispSummary('');
              setIsDispModalOpen(false);
            }}
            style={{
              width: '100%',
              maxWidth: '520px',
              background: '#ffffff',
              borderRadius: '1rem',
              border: '1px solid #cbd5e1',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '1.15rem 1.5rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a' }}>처분심의 대상자 등록</h3>
              <button type="button" onClick={() => setIsDispModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '1.2rem' }}>
                ✕
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.4rem' }}>
                  처분 구분 *
                </label>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  {(['감찰 처분', '감사 처분'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDispCategory(cat)}
                      style={{
                        flex: 1,
                        padding: '0.6rem',
                        borderRadius: '0.5rem',
                        border: `2px solid ${dispCategory === cat ? 'var(--primary)' : '#cbd5e1'}`,
                        background: dispCategory === cat ? '#eff6ff' : '#ffffff',
                        color: dispCategory === cat ? 'var(--primary)' : '#475569',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  처분번호 *
                </label>
                <input
                  type="text"
                  placeholder="예: 처분-2026-001"
                  value={dispNumber}
                  onChange={e => setDispNumber(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  대상자 (성명 또는 부서·기관) *
                </label>
                <input
                  type="text"
                  placeholder="예: 홍길동 소령 / 제1여단 군수과"
                  value={dispTargetName}
                  onChange={e => setDispTargetName(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  비위유형 / 처분 사유
                </label>
                <input
                  type="text"
                  placeholder="예: 복무규율 위반, 회계 부적정 집행 등"
                  value={dispViolation}
                  onChange={e => setDispViolation(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  심의 요지
                </label>
                <textarea
                  rows={3}
                  placeholder="처분심의 안건 요약 내용을 입력하세요"
                  value={dispSummary}
                  onChange={e => setDispSummary(e.target.value)}
                  style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem', resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', background: '#f8fafc' }}>
              <button type="button" className="btn btn-outline" onClick={() => setIsDispModalOpen(false)}>
                취소
              </button>
              <button type="submit" className="btn btn-primary">
                등록하기
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
