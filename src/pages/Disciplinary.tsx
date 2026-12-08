import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  loadDb,
  addDisciplinaryRecord,
  CIVIL_SERVICE_DISCIPLINARY_STANDARDS,
} from '../mockDb';
import type { Subject, Case, DisciplinaryRecord } from '../mockDb';
import {
  Scale,
  Search,
  Filter,
  PlusCircle,
  Download,
  AlertTriangle,
  RotateCcw,
  BookOpen,
  X,
  FileText,
  Shield,
  Gavel,
  ExternalLink,
} from 'lucide-react';

export default function Disciplinary() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [records, setRecords] = useState<DisciplinaryRecord[]>([]);

  // 검색 및 필터
  const [searchTerm, setSearchTerm] = useState('');
  const [penaltyFilter, setPenaltyFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');

  // 모달 및 폼 상태
  const [showForm, setShowForm] = useState(false);
  const [showStandardModal, setShowStandardModal] = useState(false);

  // 신규 징계 등록 상태
  const [targetSubjectId, setTargetSubjectId] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('성실의무 위반');
  const [selectedSubItem, setSelectedSubItem] = useState<string>('직무태만 및 직무유기');
  const [severity, setSeverity] = useState<'고의' | '중과실' | '경과실' | '경미'>('경과실');
  const [finalPenalty, setFinalPenalty] = useState('경징계(감봉 1월)');
  const [penaltyType, setPenaltyType] = useState<'HEAVY' | 'LIGHT' | 'WARNING'>('LIGHT');
  const [penaltyAmount, setPenaltyAmount] = useState<number>(0);
  const [penaltyMultiplier, setPenaltyMultiplier] = useState<number>(0);
  const [decisionDate, setDecisionDate] = useState(new Date().toISOString().split('T')[0]);
  const [committeeName, setCommitteeName] = useState('보통징계위원회');
  const [reasonSummary, setReasonSummary] = useState('');

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    const db = loadDb();
    setSubjects(db.subjects);
    setCases(db.cases);
    setRecords(db.disciplinaryRecords || []);
    if (!targetSubjectId && db.subjects.length > 0) {
      setTargetSubjectId(db.subjects[0].id);
    }
  };

  // 선택된 징계기준 항목의 법정 권고 양정 계산
  const currentStandardItem = CIVIL_SERVICE_DISCIPLINARY_STANDARDS.find(
    item => item.category === selectedCategory && item.subItem === selectedSubItem
  ) || CIVIL_SERVICE_DISCIPLINARY_STANDARDS[0];

  const currentScale = currentStandardItem?.scales.find(s => s.severity === severity);
  const recommendedPenalty = currentScale?.standardPenalty || '정직~감봉';

  // 비위 분류 변경 시 첫 번째 세부 항목 자동 선택
  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    const subItems = CIVIL_SERVICE_DISCIPLINARY_STANDARDS.filter(s => s.category === cat);
    if (subItems.length > 0) {
      setSelectedSubItem(subItems[0].subItem);
    }
  };

  // 대상자 변경 시 관련 사건 목록 필터
  const subjectCases = cases.filter(c => c.subjectId === targetSubjectId);

  // 사건 선택 시 사건 요지 및 비위 유형 자동 반영
  const handleCaseSelect = (caseId: string) => {
    setSelectedCaseId(caseId);
    if (caseId) {
      const targetCase = cases.find(c => c.id === caseId);
      if (targetCase) {
        if (!reasonSummary) {
          setReasonSummary(targetCase.summary || '');
        }
      }
    }
  };

  // 신규 징계 등록 및 처분현황 실시간 연동 처리
  const handleSubmitDisciplinary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSubjectId || !finalPenalty.trim()) {
      alert('대상자와 최종 징계 처분을 지정해주세요.');
      return;
    }

    const linkedCase = cases.find(c => c.id === selectedCaseId);

    addDisciplinaryRecord({
      caseId: selectedCaseId || undefined,
      caseNumber: linkedCase?.caseNumber || undefined,
      subjectId: targetSubjectId,
      standardCategory: selectedCategory,
      standardSubItem: selectedSubItem,
      severity,
      recommendedPenalty,
      finalPenalty,
      penaltyType,
      penaltyAmount: penaltyAmount > 0 ? penaltyAmount : undefined,
      penaltyMultiplier: penaltyMultiplier > 0 ? penaltyMultiplier : undefined,
      decisionDate,
      committeeName,
      reasonSummary: reasonSummary || `${selectedSubItem} 비위에 따른 징계 의결`,
    });

    alert(`공무원 징계기준에 의거한 징계 처분(${finalPenalty})이 등록되었으며, 관련 감찰 사건의 처분 현황과 실시간 연동되었습니다.`);
    setShowForm(false);
    setSelectedCaseId('');
    setReasonSummary('');
    setPenaltyAmount(0);
    setPenaltyMultiplier(0);
    refreshData();
  };

  // 통계 집계
  const totalCount = records.length;
  const heavyCount = records.filter(r => r.penaltyType === 'HEAVY').length;
  const lightCount = records.filter(r => r.penaltyType === 'LIGHT').length;
  const warningCount = records.filter(r => r.penaltyType === 'WARNING').length;
  const totalPenaltySum = records.reduce((acc, r) => acc + (r.penaltyAmount || 0), 0);

  // 연도 목록
  const uniqueYears = Array.from(
    new Set(records.map(r => r.decisionDate.substring(0, 4)).filter(Boolean))
  ).sort().reverse();

  // 고유 비위 분류군
  const uniqueCategories = Array.from(
    new Set(CIVIL_SERVICE_DISCIPLINARY_STANDARDS.map(s => s.category))
  );

  // 필터링된 징계 목록
  const filteredRecords = records.filter(r => {
    const subject = subjects.find(s => s.id === r.subjectId);

    const matchSearch = !searchTerm ||
      (subject?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (subject?.militaryId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (subject?.affiliation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (subject?.rank || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.caseNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.standardSubItem || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.reasonSummary || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchPenalty = penaltyFilter === 'ALL' || r.penaltyType === penaltyFilter;
    const matchCategory = categoryFilter === 'ALL' || r.standardCategory === categoryFilter;
    const matchYear = yearFilter === 'ALL' || r.decisionDate.startsWith(yearFilter);

    return matchSearch && matchPenalty && matchCategory && matchYear;
  });

  // 엑셀 내보내기
  const exportCsv = () => {
    const headers = ['의결일자', '대상자명', '군번', '계급', '소속', '연동사건번호', '징계기준 비위군', '세부 비위항목', '비위정도', '권고양정', '최종처분', '징계부가금(원)', '의결위원회', '징계사유'];
    const rows = filteredRecords.map(r => {
      const sub = subjects.find(s => s.id === r.subjectId);
      return [
        r.decisionDate,
        sub?.name || '',
        sub?.militaryId || '',
        sub?.rank || '',
        sub?.affiliation || '',
        r.caseNumber || '-',
        `"${r.standardCategory}"`,
        `"${r.standardSubItem}"`,
        r.severity,
        `"${r.recommendedPenalty}"`,
        `"${r.finalPenalty}"`,
        r.penaltyAmount || 0,
        r.committeeName,
        `"${(r.reasonSummary || '').replace(/"/g, '""')}"`,
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `공무원징계기준_징계현황_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      {/* 헤더 */}
      <div className="page-header" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              padding: '0.75rem',
              borderRadius: '0.75rem',
              background: 'rgba(245, 158, 11, 0.15)',
              color: '#f59e0b',
            }}>
              <Scale size={28} />
            </div>
            <div>
              <h1 className="page-title" style={{ margin: 0 }}>징계 현황</h1>
              <p className="page-description" style={{ margin: 0, marginTop: '0.25rem' }}>
                공무원 징계기준(공무원 징계령 시행규칙 별표 1)에 의거한 징계의결 및 처분 결과를 통합 관리하며, 감찰 사건 처분현황과 실시간 연동됩니다.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowStandardModal(true)}
              className="btn btn-outline"
              style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem', color: '#60a5fa', borderColor: 'rgba(59, 130, 246, 0.4)' }}
            >
              <BookOpen size={15} /> 공무원 징계기준표 열람
            </button>
            <button
              onClick={exportCsv}
              className="btn btn-outline"
              style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.85rem' }}
            >
              <Download size={15} /> 엑셀 파일 저장
            </button>
            <button
              onClick={() => setShowForm(!showForm)}
              className="btn btn-primary"
              style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem' }}
            >
              <PlusCircle size={16} /> {showForm ? '등록창 닫기' : '신규 징계의결 등록'}
            </button>
          </div>
        </div>
      </div>

      {/* 상단 통계 지표 */}
      <div className="grid-5" style={{ marginBottom: '1.25rem' }}>
        <div className="card stat-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>총 징계처분 건수</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: 'var(--text-main)', marginTop: '0.2rem' }}>
              {totalCount}건
            </div>
          </div>
          <Gavel size={22} color="var(--primary)" style={{ opacity: 0.8, flexShrink: 0 }} />
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem 1rem', borderLeft: '3px solid var(--danger)' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>중징계 확정</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: 'var(--danger)', marginTop: '0.2rem' }}>
              {heavyCount}건
            </div>
          </div>
          <AlertTriangle size={22} color="var(--danger)" style={{ opacity: 0.8, flexShrink: 0 }} />
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem 1rem', borderLeft: '3px solid var(--warning)' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>경징계 확정</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: 'var(--warning)', marginTop: '0.2rem' }}>
              {lightCount}건
            </div>
          </div>
          <Shield size={22} color="var(--warning)" style={{ opacity: 0.8, flexShrink: 0 }} />
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem 1rem', borderLeft: '3px solid #3b82f6' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>경고 및 주의</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: '#60a5fa', marginTop: '0.2rem' }}>
              {warningCount}건
            </div>
          </div>
          <FileText size={22} color="#60a5fa" style={{ opacity: 0.8, flexShrink: 0 }} />
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem 1rem', borderLeft: '3px solid var(--success)' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>징계부가금 총액</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--success)', marginTop: '0.2rem', whiteSpace: 'nowrap' }}>
              {totalPenaltySum.toLocaleString()}원
            </div>
          </div>
          <Scale size={26} color="var(--success)" style={{ opacity: 0.8 }} />
        </div>
      </div>

      {/* 신규 징계의결 등록 폼 (공무원 징계기준 기반 & 처분현황 실시간 연동) */}
      {showForm && (
        <div className="card" style={{
          marginBottom: '1.5rem',
          padding: '1.5rem',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          background: '#f8fafc',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', color: '#f59e0b', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Scale size={20} /> 공무원 징계기준 리스트 기준 신규 징계의결 등록
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0.25rem 0 0 0' }}>
                법정 징계기준에 따라 비위 항목과 과실 정도를 선택하면 권고 양정이 계산되며, 관련 감찰 사건의 최종 처분결과와 즉시 연동됩니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmitDisciplinary} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            
            {/* 1행: 대상자 및 연동 감찰 사건 선택 */}
            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  1. 대상자 선택 (필수) *
                </label>
                <select
                  className="form-input"
                  value={targetSubjectId}
                  onChange={e => {
                    setTargetSubjectId(e.target.value);
                    setSelectedCaseId('');
                  }}
                  required
                  style={{ margin: 0 }}
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.rank} · {s.affiliation} · {s.militaryId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  2. 연동 감찰 사건 선택 (처분현황 실시간 동기화)
                </label>
                <select
                  className="form-input"
                  value={selectedCaseId}
                  onChange={e => handleCaseSelect(e.target.value)}
                  style={{ margin: 0 }}
                >
                  <option value="">사건 연동 없음 (별도 징계의결)</option>
                  {subjectCases.map(c => (
                    <option key={c.id} value={c.id}>
                      [{c.caseNumber}] {c.violationType} ({c.incidentDate})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 2행: 공무원 징계기준 리스트 선택 및 법정 권고 양정 가이드 */}
            <div style={{
              background: '#1e2129',
              padding: '1rem 1.25rem',
              borderRadius: '0.65rem',
              border: '1px solid rgba(59, 130, 246, 0.25)',
            }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 'bold', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <BookOpen size={16} /> 공무원 징계기준(별표 1) 비위 유형 및 정도 매핑
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.5fr 1fr', gap: '0.85rem', marginBottom: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                    비위 유형군 *
                  </label>
                  <select
                    className="form-input"
                    value={selectedCategory}
                    onChange={e => handleCategoryChange(e.target.value)}
                    style={{ margin: 0 }}
                  >
                    {uniqueCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                    세부 비위 항목 *
                  </label>
                  <select
                    className="form-input"
                    value={selectedSubItem}
                    onChange={e => setSelectedSubItem(e.target.value)}
                    style={{ margin: 0 }}
                  >
                    {CIVIL_SERVICE_DISCIPLINARY_STANDARDS.filter(s => s.category === selectedCategory).map(item => (
                      <option key={item.subItem} value={item.subItem}>{item.subItem}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                    비위의 정도 및 과실 유무 *
                  </label>
                  <select
                    className="form-input"
                    value={severity}
                    onChange={e => setSeverity(e.target.value as any)}
                    style={{ margin: 0 }}
                  >
                    <option value="고의">고의 (중대 위법)</option>
                    <option value="중과실">중과실 (현저한 주의의무 태만)</option>
                    <option value="경과실">경과실 (통상 과실)</option>
                    <option value="경미">경미 (경미한 부주의)</option>
                  </select>
                </div>
              </div>

              {/* 법정 권고 양정 실시간 안내 박스 */}
              <div style={{
                background: 'rgba(59, 130, 246, 0.1)',
                border: '1px dashed rgba(59, 130, 246, 0.4)',
                borderRadius: '0.5rem',
                padding: '0.65rem 1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}>
                <div style={{ fontSize: '0.82rem', color: '#93c5fd' }}>
                  기준 설명: {currentStandardItem?.description}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>법정 권고 양정:</span>
                  <span style={{
                    fontSize: '0.9rem',
                    fontWeight: 'bold',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '0.3rem',
                    background: 'var(--primary)',
                    color: 'white',
                  }}>
                    {recommendedPenalty}
                  </span>
                </div>
              </div>
            </div>

            {/* 3행: 최종 징계 처분 결정 및 징계부가금 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  최종 결정 징계 처분 *
                </label>
                <select
                  className="form-input"
                  value={finalPenalty}
                  onChange={e => {
                    const val = e.target.value;
                    setFinalPenalty(val);
                    if (val.includes('파면') || val.includes('해임') || val.includes('강등') || val.includes('정직')) {
                      setPenaltyType('HEAVY');
                    } else if (val.includes('감봉') || val.includes('견책')) {
                      setPenaltyType('LIGHT');
                    } else {
                      setPenaltyType('WARNING');
                    }
                  }}
                  style={{ margin: 0 }}
                >
                  <optgroup label="중징계">
                    <option value="중징계(파면)">중징계(파면) - 공직 배제 및 연금 삭감</option>
                    <option value="중징계(해임)">중징계(해임) - 공직 배제</option>
                    <option value="중징계(강등)">중징계(강등) - 1계급 강등 및 3월 정직</option>
                    <option value="중징계(정직 3월)">중징계(정직 3월)</option>
                    <option value="중징계(정직 2월)">중징계(정직 2월)</option>
                    <option value="중징계(정직 1월)">중징계(정직 1월)</option>
                  </optgroup>
                  <optgroup label="경징계">
                    <option value="경징계(감봉 3월)">경징계(감봉 3월)</option>
                    <option value="경징계(감봉 2월)">경징계(감봉 2월)</option>
                    <option value="경징계(감봉 1월)">경징계(감봉 1월)</option>
                    <option value="경징계(견책)">경징계(견책)</option>
                  </optgroup>
                  <optgroup label="기타 처분">
                    <option value="경고/주의">경고 / 주의 (불문경고)</option>
                    <option value="혐의없음/면책">혐의없음 / 면책</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  징계부가금 부과액 (원)
                </label>
                <input
                  type="number"
                  className="form-input"
                  value={penaltyAmount}
                  onChange={e => setPenaltyAmount(Number(e.target.value))}
                  placeholder="0"
                  style={{ margin: 0 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  의결 일자 *
                </label>
                <input
                  type="date"
                  className="form-input"
                  value={decisionDate}
                  onChange={e => setDecisionDate(e.target.value)}
                  required
                  style={{ margin: 0 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  의결 징계위원회
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={committeeName}
                  onChange={e => setCommitteeName(e.target.value)}
                  placeholder="예: 보통징계위원회"
                  style={{ margin: 0 }}
                />
              </div>
            </div>

            {/* 4행: 징계 사유 요지 */}
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                징계 의결 사유 요지 및 양정 참작 사유 *
              </label>
              <textarea
                className="form-input"
                rows={3}
                value={reasonSummary}
                onChange={e => setReasonSummary(e.target.value)}
                placeholder="징계 혐의 사실, 공무원 징계기준 적용 근거, 정상 참작 또는 가중 사유를 기술하세요."
                required
                style={{ margin: 0, resize: 'vertical' }}
              />
            </div>

            {/* 하단 액션 버튼 */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowForm(false)}
                style={{ padding: '0.5rem 1rem' }}
              >
                취소
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{
                  padding: '0.5rem 1.4rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: 'var(--warning)',
                  borderColor: 'var(--warning)',
                  color: '#000',
                  fontWeight: 'bold',
                }}
              >
                <Scale size={16} /> 징계의결 등록 및 사건 처분 연동 확정
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 검색 및 다중 조건 필터 바 */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontWeight: 'bold', fontSize: '0.9rem' }}>
            <Filter size={16} /> 징계 처분 대장 검색 및 기준별 필터
          </div>
          {(searchTerm || penaltyFilter !== 'ALL' || categoryFilter !== 'ALL' || yearFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setPenaltyFilter('ALL');
                setCategoryFilter('ALL');
                setYearFilter('ALL');
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--danger)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.8rem',
              }}
            >
              <RotateCcw size={13} /> 필터 초기화
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '0.75rem' }}>
          {/* 사람/키워드 검색 */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem' }} />
            <input
              type="text"
              placeholder="사람 검색(성명, 군번, 소속부서), 사건번호, 징계 요지..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem 0.55rem 2.2rem',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '0.5rem',
                color: 'var(--text-main)',
                fontSize: '0.85rem',
              }}
            />
          </div>

          {/* 징계 수위 구분 필터 */}
          <div>
            <select
              className="form-input"
              value={penaltyFilter}
              onChange={e => setPenaltyFilter(e.target.value)}
              style={{ margin: 0, padding: '0.55rem', fontSize: '0.85rem' }}
            >
              <option value="ALL">전체 징계 수위</option>
              <option value="HEAVY">중징계 (파면·해임·강등·정직)</option>
              <option value="LIGHT">경징계 (감봉·견책)</option>
              <option value="WARNING">경고 / 주의</option>
            </select>
          </div>

          {/* 공무원 징계기준 비위군 필터 */}
          <div>
            <select
              className="form-input"
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              style={{ margin: 0, padding: '0.55rem', fontSize: '0.85rem' }}
            >
              <option value="ALL">전체 비위 유형군</option>
              {uniqueCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* 연도 필터 */}
          <div>
            <select
              className="form-input"
              value={yearFilter}
              onChange={e => setYearFilter(e.target.value)}
              style={{ margin: 0, padding: '0.55rem', fontSize: '0.85rem' }}
            >
              <option value="ALL">전체 의결 연도</option>
              {uniqueYears.map(yr => (
                <option key={yr} value={yr}>{yr}년도</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span>
            검색 결과: <strong style={{ color: 'var(--text-main)' }}>{filteredRecords.length}</strong>건 (전체 {records.length}건 중)
          </span>
          <span style={{ fontSize: '0.78rem' }}>
            연동된 감찰 사건번호 클릭 시 상세 조사 워크플로우로 이동합니다.
          </span>
        </div>
      </div>

      {/* 징계 처분 대장 매트릭스 표 */}
      {filteredRecords.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <Scale size={44} color="var(--text-muted)" style={{ margin: '0 auto 1rem', opacity: 0.8 }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginBottom: '0.5rem' }}>
            검색 조건에 부합하는 징계 처분 기록이 없습니다.
          </p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ maxHeight: '650px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 2 }}>
                <tr style={{ borderBottom: '2px solid var(--surface-border)' }}>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '50px' }}>순번</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap' }}>의결일자</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap' }}>대상자 (성명/계급/소속)</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap' }}>연동 사건번호</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap', minWidth: '150px' }}>공무원 징계기준 분류</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>비위 정도</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap' }}>최종 징계 처분</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'right', whiteSpace: 'nowrap' }}>징계부가금</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', minWidth: '220px' }}>징계 사유 요지</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>의결 위원회</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r, idx) => {
                  const subject = subjects.find(s => s.id === r.subjectId);
                  const isHeavy = r.penaltyType === 'HEAVY';
                  const isLight = r.penaltyType === 'LIGHT';

                  return (
                    <tr
                      key={r.id}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(245, 158, 11, 0.08)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      {/* 순번 */}
                      <td style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {idx + 1}
                      </td>

                      {/* 의결일자 */}
                      <td style={{ padding: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {r.decisionDate}
                      </td>

                      {/* 대상자 */}
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <span style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            background: 'rgba(245, 158, 11, 0.2)',
                            color: '#f59e0b',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                            fontWeight: 'bold',
                          }}>
                            {subject?.name?.slice(0, 1) || '대'}
                          </span>
                          <div>
                            <div style={{ fontWeight: '600', color: '#0f172a' }}>
                              {subject?.name || '미등록'} <span style={{ fontSize: '0.75rem', color: '#475569' }}>({subject?.rank || ''})</span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                              {subject?.affiliation} · {subject?.militaryId}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 연동 사건번호 */}
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        {r.caseNumber ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (r.caseId) navigate(`/cases/${r.caseId}`);
                            }}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--primary)',
                              cursor: 'pointer',
                              fontWeight: '600',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              padding: 0,
                            }}
                            title="해당 사건 상세 워크플로우로 이동"
                          >
                            {r.caseNumber} <ExternalLink size={12} />
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>별도 의결</span>
                        )}
                      </td>

                      {/* 공무원 징계기준 분류 */}
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {r.standardCategory}
                          </span>
                          <span style={{
                            display: 'inline-block',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '0.35rem',
                            background: '#f1f5f9',
                            color: '#0f172a',
                            fontSize: '0.8rem',
                            fontWeight: '600',
                            border: '1px solid #cbd5e1',
                            whiteSpace: 'nowrap',
                          }}>
                            {r.standardSubItem}
                          </span>
                        </div>
                      </td>

                      {/* 비위 정도 */}
                      <td style={{ padding: '0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <span style={{
                          fontSize: '0.75rem',
                          padding: '0.15rem 0.45rem',
                          borderRadius: '0.25rem',
                          background: r.severity === '고의' ? 'rgba(239, 68, 68, 0.15)' : r.severity === '중과실' ? 'rgba(245, 158, 11, 0.15)' : '#f1f5f9',
                          color: r.severity === '고의' ? 'var(--danger)' : r.severity === '중과실' ? 'var(--warning)' : '#475569',
                          fontWeight: 'bold',
                        }}>
                          {r.severity}
                        </span>
                      </td>

                      {/* 최종 징계 처분 */}
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        <span style={{
                          padding: '0.25rem 0.65rem',
                          borderRadius: '0.35rem',
                          fontWeight: 'bold',
                          fontSize: '0.8rem',
                          background: isHeavy
                            ? 'rgba(239, 68, 68, 0.15)'
                            : isLight
                            ? 'rgba(245, 158, 11, 0.15)'
                            : 'rgba(37, 99, 235, 0.15)',
                          color: isHeavy
                            ? 'var(--danger)'
                            : isLight
                            ? 'var(--warning)'
                            : '#1d4ed8',
                          border: `1px solid ${isHeavy ? 'rgba(239, 68, 68, 0.3)' : isLight ? 'rgba(245, 158, 11, 0.3)' : 'rgba(37, 99, 235, 0.3)'}`,
                        }}>
                          {r.finalPenalty}
                        </span>
                      </td>

                      {/* 징계부가금 */}
                      <td style={{ padding: '0.75rem', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: r.penaltyAmount ? 'bold' : 'normal', color: r.penaltyAmount ? 'var(--warning)' : 'var(--text-muted)' }}>
                        {r.penaltyAmount ? `${r.penaltyAmount.toLocaleString()}원` : '-'}
                      </td>

                      {/* 징계 사유 요지 */}
                      <td style={{ padding: '0.75rem', color: 'var(--text-main)', fontSize: '0.82rem', lineHeight: 1.4 }} title={r.reasonSummary}>
                        {r.reasonSummary}
                      </td>

                      {/* 의결 위원회 */}
                      <td style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {r.committeeName}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================= 공무원 징계기준 리스트 (별표 1) 열람 모달 ======================= */}
      {showStandardModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.78)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '920px',
            maxHeight: '88vh',
            background: '#22252d',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '1rem',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            {/* 모달 헤더 */}
            <div style={{
              padding: '1.25rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <BookOpen size={22} color="#f59e0b" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>
                    공무원 징계기준 (공무원 징계령 시행규칙 별표 1 표준 양정표)
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: '#475569' }}>
                    비위 유형 및 과실 정도에 따른 공무원·군인 법정 징계양정 기준입니다.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStandardModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '0.3rem',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* 모달 본문 표 */}
            <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#191b22', borderBottom: '2px solid var(--surface-border)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left', width: '140px' }}>비위 유형군</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', width: '200px' }}>세부 비위 항목</th>
                    <th style={{ padding: '0.75rem', textAlign: 'center', width: '90px' }}>비위의 정도</th>
                    <th style={{ padding: '0.75rem', textAlign: 'center', width: '120px' }}>법정 권고 양정</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>비위 기준 설명</th>
                  </tr>
                </thead>
                <tbody>
                  {CIVIL_SERVICE_DISCIPLINARY_STANDARDS.flatMap((item, itemIdx) =>
                    item.scales.map((scale, scaleIdx) => (
                      <tr
                        key={`${item.subItem}-${scale.severity}`}
                        style={{
                          borderBottom: scaleIdx === item.scales.length - 1 ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(255,255,255,0.03)',
                          background: itemIdx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent',
                        }}
                      >
                        {scaleIdx === 0 && (
                          <td
                            rowSpan={item.scales.length}
                            style={{
                              padding: '0.75rem',
                              fontWeight: 'bold',
                              color: 'var(--primary)',
                              verticalAlign: 'top',
                              borderRight: '1px solid rgba(255,255,255,0.06)',
                            }}
                          >
                            {item.category}
                          </td>
                        )}
                        {scaleIdx === 0 && (
                          <td
                            rowSpan={item.scales.length}
                            style={{
                              padding: '0.75rem',
                              fontWeight: '600',
                              color: 'white',
                              verticalAlign: 'top',
                              borderRight: '1px solid rgba(255,255,255,0.06)',
                            }}
                          >
                            {item.subItem}
                          </td>
                        )}
                        <td style={{
                          padding: '0.55rem',
                          textAlign: 'center',
                          color: scale.severity === '고의' ? 'var(--danger)' : scale.severity === '중과실' ? 'var(--warning)' : 'var(--text-muted)',
                          fontWeight: 'bold',
                          fontSize: '0.8rem',
                        }}>
                          {scale.severity}
                        </td>
                        <td style={{ padding: '0.55rem', textAlign: 'center' }}>
                          <span style={{
                            padding: '0.2rem 0.5rem',
                            borderRadius: '0.3rem',
                            fontSize: '0.78rem',
                            fontWeight: 'bold',
                            background: scale.standardPenalty.includes('파면') || scale.standardPenalty.includes('해임')
                              ? 'rgba(239, 68, 68, 0.2)'
                              : scale.standardPenalty.includes('정직') || scale.standardPenalty.includes('강등')
                              ? 'rgba(245, 158, 11, 0.2)'
                              : 'rgba(59, 130, 246, 0.15)',
                            color: scale.standardPenalty.includes('파면') || scale.standardPenalty.includes('해임')
                              ? 'var(--danger)'
                              : scale.standardPenalty.includes('정직') || scale.standardPenalty.includes('강등')
                              ? 'var(--warning)'
                              : '#60a5fa',
                          }}>
                            {scale.standardPenalty}
                          </span>
                        </td>
                        {scaleIdx === 0 && (
                          <td
                            rowSpan={item.scales.length}
                            style={{
                              padding: '0.75rem',
                              color: 'var(--text-muted)',
                              fontSize: '0.8rem',
                              verticalAlign: 'top',
                              lineHeight: 1.4,
                            }}
                          >
                            {item.description}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* 모달 푸터 */}
            <div style={{
              padding: '0.85rem 1.5rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#1a1c23',
              display: 'flex',
              justifyContent: 'flex-end',
            }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowStandardModal(false)}
                style={{ padding: '0.45rem 1.25rem', fontSize: '0.85rem' }}
              >
                확인 및 닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
