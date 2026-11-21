import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { loadDb, saveCases, addAuditLog, CASE_STATUS_LABELS } from '../mockDb';
import type { Case, Subject, PrelimPlan, CaseStatus } from '../mockDb';
import {
  ArrowLeft,
  Upload,
  Lock,
  ShieldCheck,
  FileText,
  Edit3,
  X,
  Check,
} from 'lucide-react';

// 감찰조사 진행관리의 6단계 체계와 1:1 완벽 일치
const TABS = [
  '조사 계획',
  '본조사(증거/출석)',
  '조사 결과',
  '처분심의',
  '재심의 신청',
  '재심의 결과',
];

export default function CaseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [allArchivedCases, setAllArchivedCases] = useState<Case[]>([]);
  const [activeTab, setActiveTab] = useState(0);

  // 하위 서식 상태
  const [newLog, setNewLog] = useState('');
  const [planDraft, setPlanDraft] = useState<Partial<PrelimPlan>>({});
  
  const [summonsName, setSummonsName] = useState('');
  const [summonsDate, setSummonsDate] = useState('');
  
  const [evName, setEvName] = useState('');
  const [evType, setEvType] = useState('문서');
  const [evSubmitter, setEvSubmitter] = useState('');

  const [qnaText, setQnaText] = useState('');
  const [qnaAttendees, setQnaAttendees] = useState('');

  // 관련자 직접 변경 모달 상태 (직무감찰용)
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [targetOption, setTargetOption] = useState<'NONE' | 'CUSTOM'>('NONE');
  const [customTargetText, setCustomTargetText] = useState('');

  useEffect(() => {
    refreshData();
  }, [id]);

  const refreshData = () => {
    const db = loadDb();
    const c = db.cases.find(c => c.id === id);
    setAllArchivedCases(db.cases.filter(item => item.status === 'ARCHIVED'));
    if (c) {
      setCaseData(c);
      const foundSub = db.subjects.find(s => s.id === c.subjectId) || null;
      setSubject(foundSub);
      
      // 6단계 탭 매핑
      if (c.status === 'ARCHIVED') {
        if (c.appealStatus === 'REQUESTED') {
          setActiveTab(4); // 5단계 재심의 신청
        } else if (c.appealStatus === 'RESOLVED') {
          setActiveTab(5); // 6단계 재심의 결과
        } else {
          setActiveTab(3); // 4단계 처분심의
        }
      } else if (c.status === 'MAIN') {
        setActiveTab(1); // 2단계 본조사
      } else if (c.status === 'REPORTING') {
        setActiveTab(2); // 3단계 조사 결과
      } else if (c.status === 'DISPOSITION') {
        setActiveTab(3); // 4단계 처분심의
      } else {
        setActiveTab(0); // 1단계 조사 계획 (INTAKE 및 PRELIMINARY)
      }

      if (c.preliminaryPlan) {
        setPlanDraft(c.preliminaryPlan);
      } else {
        const isTask = c.inspectionType === '직무감찰';
        const initialTarget = isTask
          ? (c.hasTargetPersons === false
              ? `${c.targetDepartment || c.departmentCode} 부서 및 소속 실무자 전원 (업무 실태 점검)`
              : (c.targetPersonNames || `${foundSub?.name || ''} 및 관련 실무자`))
          : `${foundSub?.name || '피조사자'}(${foundSub?.militaryId || ''}) 및 관련 부서 업무 담당자`;
        setPlanDraft({
          purpose: `${c.violationType} 관련 사실관계 및 규정 위반 여부 조사`,
          target: initialTarget,
          period: '2026-10-01 ~ 2026-10-25',
          personnel: '주무관 김감찰, 조사관 이수사',
          expected: '관련 행정 문서 및 장부 대조, 출석 문답서를 통한 사실관계 확인',
        });
      }

      // 문답서 기본 참석자
      const isTask = c.inspectionType === '직무감찰';
      setQnaAttendees(isTask
        ? (c.targetPersonNames ? `주무조사관, ${c.targetPersonNames}` : '주무조사관, 해당 부서 실무자')
        : `주무조사관, 피조사자(${foundSub?.name || ''})`);
    }
  };

  const updateCase = (updatedFields: Partial<Case>, logAction: string) => {
    if (!caseData) return;
    const updated = { ...caseData, ...updatedFields };
    const cases = loadDb().cases.map(c => c.id === updated.id ? updated : c);
    saveCases(cases);
    addAuditLog(updated.id, logAction);
    setCaseData(updated);
  };

  const changeStatus = (newStatus: CaseStatus, targetTab?: number) => {
    if (!caseData) return;
    updateCase({ status: newStatus }, `진행 단계 변경: ${caseData.status} -> ${newStatus}`);
    if (targetTab !== undefined) {
      setActiveTab(targetTab);
    }
    if (newStatus === 'ARCHIVED') {
      alert('사건 처분이 최종 확정 및 종결 처리되어 안전하게 보존되었습니다.');
      navigate('/cases');
    }
  };

  // 1단계 조사 계획 핸들러
  const savePlan = () => {
    updateCase({ preliminaryPlan: { ...planDraft } as PrelimPlan }, '조사 계획서 저장');
    alert('조사 계획서가 성공적으로 저장되었습니다.');
  };

  const handleOrderDocUpload = (file: File) => {
    const updatedPlan = {
      ...(caseData?.preliminaryPlan || planDraft),
      orderDocument: `[첨부 완료] ${file.name}`
    } as PrelimPlan;
    setPlanDraft(updatedPlan);
    updateCase({ preliminaryPlan: updatedPlan }, `조사 명령서 첨부: ${file.name}`);
    alert(`조사 명령서 파일(${file.name})이 정상적으로 첨부 등록되었습니다.`);
  };

  const addPrelimLog = () => {
    if (!newLog) return;
    const log = { id: Date.now().toString(), date: new Date().toLocaleString(), content: newLog };
    updateCase({ preliminaryLogs: [...(caseData?.preliminaryLogs || []), log] }, '기초 정보 수집 일지 추가');
    setNewLog('');
  };

  // 2단계 본조사 핸들러
  const addSummons = () => {
    if (!summonsName || !summonsDate) return;
    const s = { id: Date.now().toString(), personName: summonsName, date: summonsDate, noShowCount: 0, status: 'SCHEDULED' as any };
    updateCase({ summons: [...(caseData?.summons || []), s] }, '출석 요구서 캘린더 등록');
    setSummonsName(''); setSummonsDate('');
  };

  const addInterrogation = () => {
    if (!qnaText) return;
    const i = {
      id: Date.now().toString(),
      type: '문답서',
      date: new Date().toLocaleString(),
      attendees: qnaAttendees || '주무조사관, 피조사자',
      content: qnaText
    };
    updateCase({ interrogations: [...(caseData?.interrogations || []), i] }, '문답서(조서) 작성');
    setQnaText('');
  };

  const addEvidence = () => {
    if (!evName || !evSubmitter) return;
    const count = (caseData?.evidence?.length || 0) + 1;
    const hash = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const e = { id: Date.now().toString(), evNumber: `EV-${caseData?.caseNumber}-${count}`, type: evType, summary: evName, submitter: evSubmitter, date: new Date().toLocaleString(), hash };
    updateCase({ evidence: [...(caseData?.evidence || []), e] }, `디지털 증거물 추가 (해시: ${hash.substring(0, 8)}...)`);
    setEvName(''); setEvSubmitter('');
  };

  // 관련자 직접 설정 저장 핸들러
  const handleSaveCustomTarget = () => {
    if (targetOption === 'NONE') {
      updateCase({
        hasTargetPersons: false,
        targetPersonNames: '대상자 없음 (부서·기관 업무 중심 직무감찰)',
      }, '관련자 설정 변경: 대상자 없음');
      setPlanDraft(prev => ({
        ...prev,
        target: `${caseData?.targetDepartment || caseData?.departmentCode} 부서 및 소속 실무자 전원 (업무 실태 점검)`
      }));
    } else {
      if (!customTargetText.trim()) {
        alert('관련 대상자 성명 또는 인적사항을 입력해주세요.');
        return;
      }
      updateCase({
        hasTargetPersons: true,
        targetPersonNames: customTargetText.trim(),
      }, `관련자 직접 설정: ${customTargetText.trim()}`);
      setPlanDraft(prev => ({
        ...prev,
        target: `${customTargetText.trim()} 및 관련 부서`
      }));
    }
    setIsTargetModalOpen(false);
  };

  if (!caseData) {
    return <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>사건 정보를 불러오는 중입니다...</div>;
  }

  const isArchived = caseData.status === 'ARCHIVED';
  const isTaskInspection = caseData.inspectionType === '직무감찰';

  // 관련자 표시 텍스트 생성
  let relatedPersonText = '';
  if (isTaskInspection) {
    if (caseData.hasTargetPersons === false) {
      relatedPersonText = '대상자 없음 (부서·기관 업무 중심 직무감찰)';
    } else {
      relatedPersonText = caseData.targetPersonNames || (subject ? `${subject.name} (${subject.rank} · ${subject.affiliation})` : '직접 지정된 관련자');
    }
  } else {
    relatedPersonText = subject
      ? `${subject.name} (${subject.rank} · ${subject.affiliation} · ${subject.militaryId})`
      : '관련자 정보 없음';
  }

  return (
    <div style={{ pointerEvents: isArchived ? 'none' : 'auto', opacity: isArchived ? 0.85 : 1 }}>
      
      {/* 최상단 네비게이션 및 사건 헤더 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <button onClick={() => navigate('/cases')} className="btn btn-outline" style={{ pointerEvents: 'auto' }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <h1 className="page-title" style={{ margin: 0, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0f172a' }}>
              {caseData.caseNumber} {isArchived && <Lock color="var(--danger)" size={22} />}
            </h1>
            <span style={{
              padding: '0.2rem 0.6rem',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 'bold',
              background: isTaskInspection ? '#f5f3ff' : '#eff6ff',
              color: isTaskInspection ? '#8b5cf6' : 'var(--primary)',
              border: `1px solid ${isTaskInspection ? '#8b5cf6' : 'var(--primary)'}44`
            }}>
              {isTaskInspection ? '직무감찰' : '대인감찰'}
            </span>
            <span className={`badge ${caseData.status}`}>
              {CASE_STATUS_LABELS[caseData.status] || caseData.status}
            </span>
          </div>

          {/* 관련자 정보 표시 및 직무감찰 직접입력/수정 버튼 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
            <p className="page-description" style={{ margin: 0, fontSize: '0.88rem', color: '#334155' }}>
              {isTaskInspection ? (
                <>
                  대상 기관/부서: <strong style={{ color: '#0f172a' }}>{caseData.targetDepartment || caseData.departmentCode}</strong>
                  {caseData.targetTask && <> │ 점검 분야: <strong>{caseData.targetTask}</strong></>}
                  {' '}│ 관련자: <strong style={{ color: caseData.hasTargetPersons === false ? '#64748b' : '#0f172a' }}>{relatedPersonText}</strong>
                </>
              ) : (
                <>
                  관련자(피조사자): <strong style={{ color: '#0f172a' }}>{relatedPersonText}</strong>
                </>
              )}
              {' '}│ 비위유형: <strong style={{ color: 'var(--warning)' }}>{caseData.violationType}</strong>
            </p>

            {/* 직무감찰일 때 관련자 직접 변경 버튼 */}
            {isTaskInspection && !isArchived && (
              <button
                type="button"
                className="btn btn-outline"
                style={{
                  padding: '0.2rem 0.55rem',
                  fontSize: '0.75rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  color: '#8b5cf6',
                  borderColor: '#8b5cf6',
                  background: '#ffffff',
                  pointerEvents: 'auto',
                }}
                onClick={() => {
                  setTargetOption(caseData.hasTargetPersons === false ? 'NONE' : 'CUSTOM');
                  setCustomTargetText(caseData.targetPersonNames || subject?.name || '');
                  setIsTargetModalOpen(true);
                }}
              >
                <Edit3 size={13} />
                관련자 변경 / 직접입력
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 상시 사건 기초 인지정보 요약 카드 */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem', background: '#ffffff', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <FileText size={16} /> 사건 인지 기본 정보
          </div>
          <span style={{ fontSize: '0.78rem', color: '#475569' }}>
            발생/인지 일자: {caseData.incidentDate} │ 인지 경로: {caseData.intakeRoute}
          </span>
        </div>
        <div style={{ fontSize: '0.85rem', color: '#0f172a', lineHeight: 1.4, background: '#f8fafc', border: '1px solid #e2e8f0', padding: '0.65rem 0.85rem', borderRadius: '0.4rem' }}>
          <span style={{ color: '#475569', fontWeight: 'bold', marginRight: '0.5rem' }}>
            {isTaskInspection ? '[직무감찰 착수 배경 및 점검 쟁점]' : '[비위 사실 요지]'}
          </span>
          {caseData.summary}
        </div>
      </div>

      {/* 6단계 워크플로우 탭 바 (1.조사계획 ~ 6.재심의결과) */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--surface-border)', overflowX: 'auto', paddingBottom: '0.25rem' }}>
        {TABS.map((tab, idx) => {
          const isSelected = activeTab === idx;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(idx)}
              style={{
                background: 'transparent',
                border: 'none',
                color: isSelected ? 'var(--primary)' : '#475569',
                fontWeight: isSelected ? 'bold' : 'normal',
                fontSize: '0.95rem',
                cursor: 'pointer',
                padding: '0.6rem 0.9rem',
                borderBottom: isSelected ? '3px solid var(--primary)' : '3px solid transparent',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              {idx + 1}. {tab}
            </button>
          );
        })}
      </div>

      <div className="card" style={{ minHeight: '550px' }}>
        
        {/* ===================== 1. 조사 계획 (1단계) ===================== */}
        {activeTab === 0 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h2 className="card-title" style={{ margin: 0 }}>1단계: 조사 계획 수립 및 조사 명령서</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  인지된 혐의점을 기반으로 조사 목적, 일정 및 조사관을 편성하고 지휘관 조사 명령서를 등록합니다.
                </p>
              </div>
            </div>

            <div className="grid-2" style={{ gap: '1.25rem' }}>
              {/* 좌측: 조사 계획서 상세 작성 */}
              <div className="inner-card">
                <h3 style={{ color: '#60a5fa', marginBottom: '1rem', fontSize: '1rem' }}>조사 계획서 작성</h3>
                
                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>조사 목적 및 배경 *</label>
                  <input
                    placeholder="예: 비위 제보 사실관계 규명 및 규정 위반 여부 조사"
                    className="form-input"
                    value={planDraft.purpose || `${caseData.violationType} 혐의 관련 사실관계 규명`}
                    onChange={e => setPlanDraft({ ...planDraft, purpose: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>조사 대상 및 범위 *</label>
                    {isTaskInspection && !isArchived && (
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.15rem 0.45rem', fontSize: '0.72rem' }}
                          onClick={() => setPlanDraft({ ...planDraft, target: `${caseData.targetDepartment || caseData.departmentCode} 부서 업무 전반 및 소속 실무자 (대상자 없음)` })}
                        >
                          대상자 없음 적용
                        </button>
                      </div>
                    )}
                  </div>
                  <input
                    placeholder="조사 대상자 및 관련자 (직접 입력 가능)"
                    className="form-input"
                    value={planDraft.target || ''}
                    onChange={e => setPlanDraft({ ...planDraft, target: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>조사 예정 기간 *</label>
                    <input
                      placeholder="예: 2026-10-01 ~ 2026-10-25"
                      className="form-input"
                      value={planDraft.period || '2026-10-01 ~ 2026-10-25'}
                      onChange={e => setPlanDraft({ ...planDraft, period: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>담당 조사관 편성 *</label>
                    <input
                      placeholder="예: 주무관 김감찰, 조사관 이수사"
                      className="form-input"
                      value={planDraft.personnel || '주무관 김감찰, 조사관 이수사'}
                      onChange={e => setPlanDraft({ ...planDraft, personnel: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>중점 확인 사항 및 예상 쟁점</label>
                  <textarea
                    placeholder="디지털 증거 확보, 참고인 진술 대조, 규정 위반 양정 검토 등 기술"
                    className="form-input"
                    rows={2}
                    style={{ resize: 'vertical' }}
                    value={planDraft.expected || '관련 회계 장부 대조 및 출석 문답서를 통한 사실관계 확인'}
                    onChange={e => setPlanDraft({ ...planDraft, expected: e.target.value })}
                  />
                </div>

                {/* 조사 명령서 첨부 파일 업로드 란 */}
                <div style={{
                  background: 'rgba(59, 130, 246, 0.08)',
                  border: '1px dashed rgba(59, 130, 246, 0.4)',
                  borderRadius: '0.5rem',
                  padding: '1rem',
                  marginBottom: '1rem',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#60a5fa', margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Upload size={15} /> 지휘관 조사 명령서 첨부 파일
                    </label>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>공문/전자문서(PDF, HWP 등)</span>
                  </div>
                  <input
                    type="file"
                    id="order-doc-input"
                    style={{ display: 'none' }}
                    onChange={e => {
                      if (e.target.files && e.target.files[0]) {
                        handleOrderDocUpload(e.target.files[0]);
                      }
                    }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                      onClick={() => document.getElementById('order-doc-input')?.click()}
                    >
                      조사 명령서 파일 선택...
                    </button>
                    <span style={{ fontSize: '0.82rem', color: (caseData.preliminaryPlan?.orderDocument || planDraft.orderDocument) ? 'var(--success)' : 'var(--text-muted)' }}>
                      {(caseData.preliminaryPlan?.orderDocument || planDraft.orderDocument) || '등록된 조사 명령서 파일이 없습니다.'}
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <button className="btn btn-outline" onClick={savePlan} style={{ fontSize: '0.85rem' }}>
                    조사 계획서 저장
                  </button>
                </div>
              </div>

              {/* 우측: 기초 정보 수집 일지 */}
              <div className="inner-card">
                <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>기초 정보 수집 일지</h3>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                  <input
                    placeholder="수집 일지 요약 입력..."
                    className="form-input"
                    style={{ margin: 0 }}
                    value={newLog}
                    onChange={e => setNewLog(e.target.value)}
                  />
                  <button className="btn btn-primary" onClick={addPrelimLog} style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                    추가
                  </button>
                </div>
                <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {(caseData.preliminaryLogs || []).length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem' }}>
                      등록된 기초 수집 일지가 없습니다.
                    </p>
                  ) : (
                    caseData.preliminaryLogs.map(l => (
                      <div key={l.id} style={{ background: '#1c1e27', padding: '0.65rem 0.85rem', borderRadius: '0.4rem', borderLeft: '3px solid var(--primary)', fontSize: '0.85rem' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>{l.date}</span>
                        {l.content}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div style={{ marginTop: '2rem', textAlign: 'right', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
              <button className="btn btn-primary" onClick={() => changeStatus('MAIN', 1)}>
                2단계(본조사)로 전환 및 착수
              </button>
            </div>
          </div>
        )}

        {/* ===================== 2. 본조사 (2단계) ===================== */}
        {activeTab === 1 && (
          <div className="animate-fade-in">
            <h2 className="card-title">2단계: 본조사(증거/출석)</h2>
            <div className="grid-3" style={{ gap: '1rem' }}>
              
              {/* 1. 출석 요구 */}
              <div className="inner-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <h3 style={{ fontSize: '0.95rem', margin: 0 }}>출석 요구서 발송 및 일정</h3>
                  {isTaskInspection && caseData.hasTargetPersons === false && (
                    <span style={{ fontSize: '0.72rem', color: '#8b5cf6', background: '#f5f3ff', padding: '0.1rem 0.4rem', borderRadius: '0.25rem' }}>
                      직무감찰 실무자 직접지정
                    </span>
                  )}
                </div>

                <div style={{ marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.75rem', color: '#475569', display: 'block', marginBottom: '0.2rem' }}>출석 대상자 성명 (직접 입력 또는 선택)</label>
                  <input
                    placeholder="출석 대상자 성명 (예: 인사과장 김군수, 담당 주무관 등)"
                    className="form-input"
                    value={summonsName}
                    onChange={e=>setSummonsName(e.target.value)}
                  />
                  {isTaskInspection && (
                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.15rem 0.4rem', fontSize: '0.7rem' }}
                        onClick={() => setSummonsName(`${caseData.targetDepartment || '해당부서'} 총괄업무담당관`)}
                      >
                        + 총괄담당관
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.15rem 0.4rem', fontSize: '0.7rem' }}
                        onClick={() => setSummonsName(`${caseData.targetDepartment || '해당부서'} 실무주무관`)}
                      >
                        + 실무주무관
                      </button>
                      {subject?.name && (
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.15rem 0.4rem', fontSize: '0.7rem' }}
                          onClick={() => setSummonsName(subject.name)}
                        >
                          + {subject.name}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.75rem', color: '#475569', display: 'block', marginBottom: '0.2rem' }}>출석 일시</label>
                  <input type="datetime-local" className="form-input" value={summonsDate} onChange={e=>setSummonsDate(e.target.value)} />
                </div>

                <button className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem', fontSize: '0.85rem' }} onClick={addSummons}>출석 요구 등록</button>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {caseData.summons?.map(s => (
                    <div key={s.id} style={{ padding: '0.5rem', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '0.35rem', marginBottom: '0.5rem', fontSize: '0.8rem' }}>
                      <strong style={{ color: '#0f172a' }}>{s.personName}</strong>: {s.date.replace('T', ' ')}
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. 문답서 작성 */}
              <div className="inner-card">
                <h3 style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>문답서 (진술조서) 작성</h3>
                <div style={{ marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.75rem', color: '#475569', display: 'block', marginBottom: '0.2rem' }}>참석자 (직접 입력 및 수정 가능)</label>
                  <input
                    placeholder="참석자 명단 (예: 주무조사관 이감찰, 피조사자 홍길동)"
                    className="form-input"
                    value={qnaAttendees}
                    onChange={e=>setQnaAttendees(e.target.value)}
                  />
                </div>
                <div style={{ marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.75rem', color: '#475569', display: 'block', marginBottom: '0.2rem' }}>문답 내용</label>
                  <textarea
                    className="form-input"
                    placeholder="문: 당시 업무 집행 및 관리 감독 상황에 대해 진술하시오.&#10;답: ..."
                    style={{ minHeight: '110px', fontSize: '0.85rem' }}
                    value={qnaText}
                    onChange={e=>setQnaText(e.target.value)}
                  />
                </div>
                <button className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem', fontSize: '0.85rem' }} onClick={addInterrogation}>문답서 등록 완료</button>
                <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                  {caseData.interrogations?.map(i => (
                    <div key={i.id} style={{ padding: '0.5rem', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '0.35rem', marginBottom: '0.5rem', fontSize: '0.8rem' }}>
                      <span style={{ color: '#475569' }}>{i.date} ({i.attendees})</span>
                      <p style={{ margin: '0.2rem 0 0', whiteSpace: 'pre-wrap', color: '#0f172a' }}>{i.content}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. 디지털 증거물 */}
              <div className="inner-card">
                <h3 style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>디지털 증거물 및 해시 관리</h3>
                <input placeholder="증거물 명칭 및 내용" className="form-input" value={evName} onChange={e=>setEvName(e.target.value)} />
                <select className="form-input" value={evType} onChange={e=>setEvType(e.target.value)}>
                  <option value="문서">문서 / 서류</option>
                  <option value="디지털파일">디지털 파일 / 저장매체</option>
                  <option value="녹취">녹취록 / 영상</option>
                  <option value="물품">물품 / 압수품</option>
                </select>
                <input placeholder="제출자 및 수집처" className="form-input" value={evSubmitter} onChange={e=>setEvSubmitter(e.target.value)} />
                <button className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem', fontSize: '0.85rem' }} onClick={addEvidence}>증거물 등록</button>
                <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                  {caseData.evidence?.map(e => (
                    <div key={e.id} style={{ padding: '0.5rem', background: '#1c1e27', borderRadius: '0.35rem', marginBottom: '0.5rem', fontSize: '0.75rem' }}>
                      <strong>{e.evNumber}</strong>: {e.summary} ({e.type})
                      <div style={{ color: 'var(--text-muted)', fontFamily: 'monospace', wordBreak: 'break-all' }}>해시: {e.hash}</div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            <div style={{ marginTop: '2rem', textAlign: 'right', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
              <button className="btn btn-primary" onClick={() => changeStatus('REPORTING', 2)}>
                3단계(조사 결과) 보고로 전환
              </button>
            </div>
          </div>
        )}

        {/* ===================== 3. 조사 결과 (3단계) ===================== */}
        {activeTab === 2 && (
          <div className="animate-fade-in">
            <h2 className="card-title">3단계: 조사 결과 (감찰결과보고서 및 처분 의견)</h2>
            <div className="grid-2" style={{ gap: '1.25rem' }}>
              <div className="inner-card">
                <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>감찰결과보고서 파일 첨부</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>최종 감찰결과보고서 문서(PDF/HWP)를 등록하여 보고를 완료합니다.</p>
                <input
                  type="file"
                  id="report-file-input"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      const fname = e.target.files[0].name;
                      updateCase({ reportDraft: `[첨부 완료] ${fname}` }, `결과보고서 첨부: ${fname}`);
                    }
                  }}
                />
                <button className="btn btn-outline" style={{ marginTop: '0.5rem' }} onClick={() => document.getElementById('report-file-input')?.click()}>
                  <Upload size={16} /> 결과보고서 파일 선택
                </button>
                {caseData.reportDraft && (
                  <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(16,185,129,0.1)', borderRadius: '0.5rem', color: 'var(--success)', fontSize: '0.85rem' }}>
                    ✓ {caseData.reportDraft}
                  </div>
                )}
              </div>
              <div className="inner-card">
                <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>조사관 종합 처분 의견서</h3>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                  관련 법규, 양정 기준 및 조사관 종합 검토 의견
                </label>
                <textarea
                  className="form-input"
                  placeholder="조사관 처분 의견 (관련 법규, 징계 양정 기준, 정상 참작 사유 등)"
                  style={{ minHeight: '160px', marginBottom: '1rem' }}
                  value={caseData.investigatorOpinion || ''}
                  onChange={e => updateCase({ investigatorOpinion: e.target.value }, '조사관 의견 갱신')}
                />
              </div>
            </div>

            <div style={{ marginTop: '2rem', textAlign: 'right', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
              <button className="btn btn-primary" onClick={() => changeStatus('DISPOSITION', 3)}>
                4단계(처분심의)로 전환
              </button>
            </div>
          </div>
        )}

        {/* ===================== 4. 처분심의 및 최종 결재 (4단계) ===================== */}
        {activeTab === 3 && (
          <div className="animate-fade-in">
            <h2 className="card-title">4단계: 처분심의 (위원회 심의의결, 처분결정 및 최종 결재)</h2>
            
            {/* 1열: 위원회 심의의결 및 처분 입력 */}
            <div className="grid-2" style={{ gap: '1.25rem', marginBottom: '1.25rem' }}>
              <div className="inner-card">
                <h3 style={{ marginBottom: '0.75rem', fontSize: '0.98rem' }}>처분심의위원회 심의의결</h3>
                <div style={{ marginBottom: '0.65rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>개최 일자</label>
                  <input
                    placeholder="예: 2026-10-15"
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.committee?.date || ''}
                    onChange={e => updateCase({ committee: { ...(caseData.committee as any), date: e.target.value } }, '위원회 개최 일자 등록')}
                  />
                </div>
                <div style={{ marginBottom: '0.65rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>참석 위원</label>
                  <input
                    placeholder="참석 위원 명단"
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.committee?.attendees || ''}
                    onChange={e => updateCase({ committee: { ...(caseData.committee as any), attendees: e.target.value } }, '위원회 참석자 등록')}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>의결 요지</label>
                  <textarea
                    className="form-input"
                    placeholder="의결 요지 및 위원회 결정 내용"
                    style={{ minHeight: '75px', margin: 0 }}
                    value={caseData.committee?.decision || ''}
                    onChange={e => updateCase({ committee: { ...(caseData.committee as any), decision: e.target.value } }, '위원회 의결사항 등록')}
                  />
                </div>
              </div>

              {/* 처분 결정 및 징계부가금 */}
              <div className="inner-card">
                <h3 style={{ marginBottom: '0.75rem', fontSize: '0.98rem' }}>최종 처분 결정 및 부가금</h3>
                <div style={{ marginBottom: '0.65rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>처분 종류 *</label>
                  <select
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.finalDisposition || ''}
                    onChange={e => updateCase({ finalDisposition: e.target.value }, '처분 종류 등록')}
                  >
                    <option value="">선택 안됨</option>
                    {isTaskInspection && (
                      <>
                        <option value="기관경고">기관경고 (기관/부서)</option>
                        <option value="기관주의">기관주의 (기관/부서)</option>
                        <option value="시정요구/개선권고">시정요구 / 개선권고 (업무 개선)</option>
                        <option value="통보(제도개선)">통보 (제도 개선·보완)</option>
                      </>
                    )}
                    <option value="중징계(파면)">중징계(파면)</option>
                    <option value="중징계(해임)">중징계(해임)</option>
                    <option value="중징계(강등)">중징계(강등)</option>
                    <option value="중징계(정직 3월)">중징계(정직 3월)</option>
                    <option value="중징계(정직 1월)">중징계(정직 1월)</option>
                    <option value="경징계(감봉 2월)">경징계(감봉 2월)</option>
                    <option value="경징계(감봉 1월)">경징계(감봉 1월)</option>
                    <option value="경징계(견책)">경징계(견책)</option>
                    <option value="경고/주의">경고 / 주의 (개인)</option>
                    <option value="혐의없음/면책">혐의없음 / 면책</option>
                  </select>
                </div>
                <div style={{ marginBottom: '0.65rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>징계 부가금 액수 (원)</label>
                  <input
                    type="number"
                    className="form-input"
                    style={{ margin: 0 }}
                    placeholder="0"
                    value={caseData.penaltyAmount || ''}
                    onChange={e => updateCase({ penaltyAmount: Number(e.target.value) }, '부가금 등록')}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>처분 확정 일자</label>
                  <input
                    type="date"
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.dispositionDate || ''}
                    onChange={e => updateCase({ dispositionDate: e.target.value }, '처분 일자 등록')}
                  />
                </div>
              </div>
            </div>

            {/* 상급자(지휘관) 최종 결재 승인란 */}
            <div className="inner-card" style={{ border: '1px solid rgba(59, 130, 246, 0.35)', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, color: '#60a5fa', fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <ShieldCheck size={18} /> 상급자(지휘관) 최종 처분 결재 승인
                </h3>
                <span style={{
                  padding: '0.2rem 0.55rem',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  background: caseData.finalApprovalStatus === 'APPROVED' ? 'rgba(16, 185, 129, 0.2)' : caseData.finalApprovalStatus === 'PENDING' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                  color: caseData.finalApprovalStatus === 'APPROVED' ? 'var(--success)' : caseData.finalApprovalStatus === 'PENDING' ? 'var(--warning)' : 'var(--text-muted)'
                }}>
                  {caseData.finalApprovalStatus === 'APPROVED' ? '최종 결재 승인 완료' : caseData.finalApprovalStatus === 'PENDING' ? '결재 대기 중' : '결재 미상신'}
                </span>
              </div>

              <div className="grid-2" style={{ gap: '0.75rem', marginBottom: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>최종 결재권자</label>
                  <input
                    className="form-input"
                    style={{ margin: 0, padding: '0.45rem' }}
                    value={caseData.finalApproverName || '직무감찰단장 대령 박지휘'}
                    onChange={e => updateCase({ finalApproverName: e.target.value }, '결재권자 변경')}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>결재 의견 기술</label>
                  <input
                    className="form-input"
                    style={{ margin: 0, padding: '0.45rem' }}
                    placeholder="조사 결과 및 처분 양정 검토 의견"
                    value={caseData.finalApprovalComment || ''}
                    onChange={e => updateCase({ finalApprovalComment: e.target.value }, '결재 의견 작성')}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {caseData.finalApprovalStatus !== 'APPROVED' ? (
                  <>
                    <button
                      className="btn btn-outline"
                      style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
                      onClick={() => {
                        updateCase({
                          finalApprovalStatus: 'PENDING',
                          finalApprovalDate: new Date().toISOString().split('T')[0]
                        }, '최종 처분 결재 상신');
                        alert('상급자(지휘관)에게 최종 처분 결재가 상신되었습니다.');
                      }}
                    >
                      결재 상신
                    </button>
                    <button
                      className="btn btn-primary"
                      style={{ background: 'var(--success)', fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
                      onClick={() => {
                        updateCase({
                          finalApprovalStatus: 'APPROVED',
                          finalApprovalDate: new Date().toISOString().split('T')[0],
                          finalApprovalComment: caseData.finalApprovalComment || '조사 결과 및 처분 양정 승인함.'
                        }, '최종 결재 승인 완료');
                        alert('상급자 최종 결재 승인이 완료되었습니다. 이제 사건을 최종 종결 처리할 수 있습니다.');
                      }}
                    >
                      상급자 결재 승인 처리
                    </button>
                  </>
                ) : (
                  <div style={{ color: 'var(--success)', fontWeight: 'bold', fontSize: '0.85rem' }}>
                    ✓ {caseData.finalApprovalDate} 상급자 최종 결재 승인 완료 ({caseData.finalApproverName || '결재관'})
                  </div>
                )}
              </div>
            </div>

            {/* 과거 종결 선례 매트릭스 표 */}
            <div className="inner-card" style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.92rem', color: '#60a5fa' }}>
                  동일 비위 유형 과거 종결사건 선례 조회 ({caseData.violationType})
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  기록된 선례: {allArchivedCases.filter(c => c.id !== caseData.id).length}건
                </span>
              </div>
              <div style={{ maxHeight: '160px', overflowY: 'auto' }}>
                <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--surface-border)', color: 'var(--text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '0.4rem' }}>사건번호</th>
                      <th style={{ padding: '0.4rem' }}>비위유형</th>
                      <th style={{ padding: '0.4rem' }}>최종처분</th>
                      <th style={{ padding: '0.4rem' }}>부가금</th>
                      <th style={{ padding: '0.4rem' }}>처분일자</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allArchivedCases.filter(c => c.id !== caseData.id).map(ac => {
                      const isMatch = (ac.violationType || '').includes(caseData.violationType);
                      return (
                        <tr
                          key={ac.id}
                          style={{
                            borderBottom: '1px solid rgba(255,255,255,0.05)',
                            background: isMatch ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                          }}
                        >
                          <td style={{ padding: '0.4rem', fontWeight: isMatch ? 'bold' : 'normal', color: isMatch ? 'white' : 'var(--text-muted)' }}>
                            {ac.caseNumber} {isMatch ? '★' : ''}
                          </td>
                          <td style={{ padding: '0.4rem', color: isMatch ? '#60a5fa' : 'var(--text-muted)' }}>{ac.violationType}</td>
                          <td style={{ padding: '0.4rem', color: 'var(--warning)', fontWeight: 'bold' }}>{ac.finalDisposition || '미등록'}</td>
                          <td style={{ padding: '0.4rem' }}>{ac.penaltyAmount ? `${ac.penaltyAmount.toLocaleString()}원` : '-'}</td>
                          <td style={{ padding: '0.4rem', color: 'var(--text-muted)' }}>{ac.dispositionDate || '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 하단 종결 처리 및 재심의 이동 */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--surface-border)', paddingTop: '1.25rem' }}>
              <button className="btn btn-outline" onClick={() => setActiveTab(4)} style={{ fontSize: '0.85rem' }}>
                처분 불복 시: 5단계(재심의 신청)로 이동 →
              </button>

              {caseData.status !== 'ARCHIVED' && (
                <button
                  className="btn btn-primary"
                  style={{
                    background: caseData.finalApprovalStatus === 'APPROVED' ? 'var(--danger)' : 'rgba(255,255,255,0.1)',
                    cursor: caseData.finalApprovalStatus === 'APPROVED' ? 'pointer' : 'not-allowed',
                    color: caseData.finalApprovalStatus === 'APPROVED' ? 'white' : 'var(--text-muted)'
                  }}
                  disabled={caseData.finalApprovalStatus !== 'APPROVED'}
                  onClick={() => changeStatus('ARCHIVED')}
                >
                  <Lock size={16} style={{ marginRight: '0.4rem' }} /> 최종 처분 확정 및 사건 종결 처리 {caseData.finalApprovalStatus !== 'APPROVED' ? '(상급자 결재 필요)' : ''}
                </button>
              )}
            </div>
          </div>
        )}

        {/* ===================== 5. 재심의 신청 (5단계) ===================== */}
        {activeTab === 4 && (
          <div className="animate-fade-in">
            <h2 className="card-title">5단계: 재심의 신청 (처분 이의신청 접수 및 트래킹)</h2>
            <div className="grid-2" style={{ gap: '1.25rem' }}>
              <div className="inner-card">
                <h3 style={{ marginBottom: '0.75rem', fontSize: '0.98rem' }}>처분 통보 및 이의신청 기한 트래킹</h3>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>처분 통보일 (기한 기산일)</label>
                <input
                  type="date"
                  className="form-input"
                  value={caseData.appealDeadline || ''}
                  onChange={e => updateCase({ appealDeadline: e.target.value }, '이의신청 기준일 등록')}
                />
                {caseData.appealDeadline && (
                  <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '0.4rem', fontSize: '0.85rem', fontWeight: 'bold' }}>
                    이의신청 기한 D-Day 트래킹 중 (통보일로부터 30일 이내)
                  </div>
                )}
              </div>

              <div className="inner-card">
                <h3 style={{ marginBottom: '0.75rem', fontSize: '0.98rem' }}>이의신청(재심의) 접수 정보</h3>
                <div style={{ marginBottom: '0.65rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>접수 상태</label>
                  <select
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.appealStatus || 'NONE'}
                    onChange={e => updateCase({ appealStatus: e.target.value as any }, '이의신청 상태 변경')}
                  >
                    <option value="NONE">미접수 (이의 없음)</option>
                    <option value="REQUESTED">이의신청 접수 완료 (재심의 진행)</option>
                    <option value="RESOLVED">재심의 의결 완료</option>
                  </select>
                </div>
                <div style={{ marginBottom: '0.65rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>신청 일자</label>
                  <input
                    type="date"
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.appealRequestDate || ''}
                    onChange={e => updateCase({ appealRequestDate: e.target.value }, '이의신청 일자 등록')}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>불복 및 이의신청 사유 요지</label>
                  <textarea
                    className="form-input"
                    placeholder="피조사자 이의신청 사유 및 제출 서류 요약..."
                    style={{ minHeight: '80px', margin: 0 }}
                    value={caseData.appealReason || ''}
                    onChange={e => updateCase({ appealReason: e.target.value }, '이의신청 사유 등록')}
                  />
                </div>
              </div>
            </div>

            <div style={{ marginTop: '2rem', textAlign: 'right', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
              <button className="btn btn-primary" onClick={() => setActiveTab(5)}>
                6단계(재심의 결과)로 이동
              </button>
            </div>
          </div>
        )}

        {/* ===================== 6. 재심의 결과 (6단계) ===================== */}
        {activeTab === 5 && (
          <div className="animate-fade-in">
            <h2 className="card-title">6단계: 재심의 결과 (재심의위원회 심의 및 최종 확정)</h2>
            <div className="grid-2" style={{ gap: '1.25rem' }}>
              <div className="inner-card">
                <h3 style={{ marginBottom: '0.75rem', fontSize: '0.98rem' }}>신청 사유 요약</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>신청일: {caseData.appealRequestDate || '미등록'}</p>
                <div style={{ padding: '0.85rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.4rem', minHeight: '100px', fontSize: '0.85rem', color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>
                  {caseData.appealReason || '등록된 이의신청 사유가 없습니다.'}
                </div>
              </div>

              <div className="inner-card">
                <h3 style={{ marginBottom: '0.75rem', fontSize: '0.98rem' }}>재심의위원회 의결 등록</h3>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>재심의 결정 유형 *</label>
                  <select
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.appealResult || ''}
                    onChange={e => updateCase({ appealResult: e.target.value, appealStatus: 'RESOLVED' }, '재심의 결과 등록')}
                  >
                    <option value="">결정 선택</option>
                    <option value="원처분 유지">원처분 유지 (기각)</option>
                    <option value="감경 처분">감경 처분 (인용)</option>
                    <option value="처분 취소">처분 취소 (인용)</option>
                    <option value="재조사 결정">재조사 결정</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>재심의 의결 일자</label>
                  <input
                    type="date"
                    className="form-input"
                    style={{ margin: 0 }}
                    value={caseData.appealResultDate || ''}
                    onChange={e => updateCase({ appealResultDate: e.target.value }, '재심의 일자 등록')}
                  />
                </div>
              </div>
            </div>

            <div style={{ marginTop: '2rem', textAlign: 'right', borderTop: '1px solid var(--surface-border)', paddingTop: '1rem' }}>
              <button className="btn btn-outline" onClick={() => navigate('/cases')}>
                사건 목록 전체로 돌아가기
              </button>
            </div>
          </div>
        )}

      </div>
      <style>{`.inner-card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 1.25rem; border-radius: 0.75rem; } .form-input { width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid #cbd5e1; background: #ffffff; color: var(--text-main); display: block; margin-bottom: 0.5rem; }`}</style>

      {/* 직무감찰 관련자 직접 변경 모달 */}
      {isTargetModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '560px',
            background: '#ffffff',
            borderRadius: '1rem',
            border: '1px solid #cbd5e1',
            boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '1.15rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#ffffff'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Edit3 size={18} color="#8b5cf6" />
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a' }}>직무감찰 관련자 설정 변경</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTargetModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#0f172a', display: 'block', marginBottom: '0.6rem' }}>
                  관련자(대상자) 모드 선택
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.88rem', color: '#334155' }}>
                    <input
                      type="radio"
                      name="targetModalOption"
                      checked={targetOption === 'NONE'}
                      onChange={() => setTargetOption('NONE')}
                    />
                    <strong>대상자 없음</strong> (부서·기관·업무 대상 직무감찰)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.88rem', color: '#334155' }}>
                    <input
                      type="radio"
                      name="targetModalOption"
                      checked={targetOption === 'CUSTOM'}
                      onChange={() => setTargetOption('CUSTOM')}
                    />
                    <strong>관련자 직접 지정 / 입력</strong> (1명 또는 복수 인원)
                  </label>
                </div>
              </div>

              {targetOption === 'CUSTOM' && (
                <div>
                  <label style={{ fontSize: '0.82rem', color: '#475569', display: 'block', marginBottom: '0.35rem' }}>
                    관련 대상자 명단 (직접 입력) *
                  </label>
                  <input
                    className="form-input"
                    value={customTargetText}
                    onChange={e => setCustomTargetText(e.target.value)}
                    placeholder="예: 홍길동(대위), 김철수(사무관), 박민수(소령)"
                    style={{ margin: 0 }}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem', display: 'block' }}>
                    여러 명일 경우 쉼표(,)로 구분하여 입력하시면 각 진행 단계와 조사 계획서에 자동 반영됩니다.
                  </span>
                </div>
              )}

              {targetOption === 'NONE' && (
                <div style={{
                  padding: '0.85rem',
                  background: '#f8fafc',
                  borderRadius: '0.5rem',
                  border: '1px dashed #cbd5e1',
                  fontSize: '0.82rem',
                  color: '#475569',
                  lineHeight: 1.4
                }}>
                  본 사건을 <strong>'대상자 없음'</strong>으로 전환합니다. 사건 목록 및 조사 계획서에 특정 개인 피조사자가 아닌 대상 기관({caseData.targetDepartment || caseData.departmentCode}) 중심의 실태 감찰로 표기됩니다.
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsTargetModalOpen(false)}
                  style={{ padding: '0.5rem 1rem' }}
                >
                  취소
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSaveCustomTarget}
                  style={{ padding: '0.5rem 1.25rem', background: '#8b5cf6', borderColor: '#8b5cf6' }}
                >
                  <Check size={16} /> 설정 반영
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
