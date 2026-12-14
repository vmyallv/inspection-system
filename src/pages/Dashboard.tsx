import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadDb, CASE_STATUS_LABELS } from '../mockDb';
import type { Case, Subject } from '../mockDb';
import {
  Activity,
  Users,
  ShieldAlert,
  Archive,
  FileText,
  Calendar,
  Search,
  User,
  Filter,
  RotateCcw,
  Download,
  ArrowUpDown,
  ChevronRight,
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<{ cases: Case[]; subjects: Subject[] }>({ cases: [], subjects: [] });
  const [selectedYear, setSelectedYear] = useState<string>('ALL');

  // 종결사건 데이터베이스 검색 및 다중 조건 필터 상태
  const [searchTerm, setSearchTerm] = useState('');
  const [personQuery, setPersonQuery] = useState('');
  const [selectedViolations, setSelectedViolations] = useState<string[]>([]);
  const [dispositionFilter, setDispositionFilter] = useState('ALL');
  const [archiveYearFilter, setArchiveYearFilter] = useState('ALL');
  const [appealFilter, setAppealFilter] = useState('ALL');

  // 정렬 상태
  const [sortBy, setSortBy] = useState<'dispositionDate' | 'incidentDate' | 'caseNumber' | 'subjectName' | 'penaltyAmount'>('dispositionDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    setData(loadDb());
  }, []);

  // 전체 사건 중 연도 목록 추출
  const availableYears = Array.from(
    new Set(data.cases.map(c => c.incidentDate?.substring(0, 4)).filter(Boolean))
  ).sort((a, b) => b.localeCompare(a));

  // 상단 진행 중 사건용 연도 필터링
  const filteredActiveCases = selectedYear === 'ALL'
    ? data.cases.filter(c => c.status !== 'ARCHIVED')
    : data.cases.filter(c => c.status !== 'ARCHIVED' && c.incidentDate?.startsWith(selectedYear));

  const activeCasesAll = data.cases.filter(c => c.status !== 'ARCHIVED');
  const totalActiveCases = activeCasesAll.length;
  const totalArchivedCases = data.cases.filter(c => c.status === 'ARCHIVED').length;
  const stage1Cases = data.cases.filter(c => c.status === 'INTAKE' || c.status === 'PRELIMINARY').length;
  const stage2Cases = data.cases.filter(c => c.status === 'MAIN').length;
  const stage3Cases = data.cases.filter(c => c.status === 'REPORTING').length;
  const dispositionCases = data.cases.filter(c => c.status === 'DISPOSITION').length;

  // 종결사건 전체 목록
  const archivedCasesList = data.cases.filter(c => c.status === 'ARCHIVED');

  // 종결사건 연도 고유 목록
  const uniqueArchiveYears = Array.from(
    new Set(archivedCasesList.map(c => (c.dispositionDate || c.incidentDate || '').substring(0, 4)).filter(Boolean))
  ).sort().reverse();

  // 필터 초기화
  const resetFilters = () => {
    setSearchTerm('');
    setPersonQuery('');
    setSelectedViolations([]);
    setDispositionFilter('ALL');
    setArchiveYearFilter('ALL');
    setAppealFilter('ALL');
  };

  const getInspectorName = (c: Case) => {
    if (c.preliminaryPlan?.personnel) return c.preliminaryPlan.personnel;
    const map: Record<string, string> = {
      A01: '김감찰관',
      A02: '이조사관',
      A03: '박감찰관',
      A04: '최감찰관',
      'inv-1': '김감찰관',
    };
    return map[c.investigatorId] || c.investigatorId || '담당 감찰관';
  };

  // 정렬 핸들러
  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  // 종결사건 필터링 로직
  const filteredArchivedCases = archivedCasesList.filter(c => {
    const subject = data.subjects.find(s => s.id === c.subjectId);

    // 1) 통합 검색 (사건번호, 비위유형, 요지)
    const matchMain = !searchTerm ||
      (c.caseNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.violationType || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.summary || '').toLowerCase().includes(searchTerm.toLowerCase());

    // 2) 인물(사람) 검색 (이름, 군번, 소속부서, 직급)
    const matchPerson = !personQuery || (
      (subject?.name || '').toLowerCase().includes(personQuery.toLowerCase()) ||
      (subject?.militaryId || '').toLowerCase().includes(personQuery.toLowerCase()) ||
      (subject?.affiliation || '').toLowerCase().includes(personQuery.toLowerCase()) ||
      (subject?.departmentGroup || '').toLowerCase().includes(personQuery.toLowerCase()) ||
      (subject?.rank || '').toLowerCase().includes(personQuery.toLowerCase())
    );

    // 3) 비위 유형 복수 선택 필터
    const matchViolation = selectedViolations.length === 0 ||
      selectedViolations.some(v => (c.violationType || '').includes(v));

    // 4) 처분 결과 필터
    let matchDisposition = true;
    if (dispositionFilter && dispositionFilter !== 'ALL') {
      const disp = c.finalDisposition || '';
      if (dispositionFilter === 'EXONERATED') {
        matchDisposition = disp.includes('혐의없음') || disp.includes('면책');
      } else {
        matchDisposition = disp.includes(dispositionFilter);
      }
    }

    // 5) 연도 필터
    let matchYear = true;
    if (archiveYearFilter && archiveYearFilter !== 'ALL') {
      const yr = (c.dispositionDate || c.incidentDate || '').substring(0, 4);
      matchYear = yr === archiveYearFilter;
    }

    // 6) 재심의 필터
    let matchAppeal = true;
    if (appealFilter && appealFilter !== 'ALL') {
      if (appealFilter === 'REQUESTED') {
        matchAppeal = c.appealStatus === 'REQUESTED';
      } else if (appealFilter === 'RESOLVED') {
        matchAppeal = c.appealStatus === 'RESOLVED';
      } else if (appealFilter === 'NONE') {
        matchAppeal = !c.appealStatus || c.appealStatus === 'NONE';
      }
    }

    return matchMain && matchPerson && matchViolation && matchDisposition && matchYear && matchAppeal;
  });

  // 종결사건 정렬
  const sortedArchivedCases = [...filteredArchivedCases].sort((a, b) => {
    let valA: any = '';
    let valB: any = '';

    if (sortBy === 'dispositionDate') {
      valA = a.dispositionDate || a.incidentDate || '';
      valB = b.dispositionDate || b.incidentDate || '';
    } else if (sortBy === 'incidentDate') {
      valA = a.incidentDate || '';
      valB = b.incidentDate || '';
    } else if (sortBy === 'caseNumber') {
      valA = a.caseNumber || '';
      valB = b.caseNumber || '';
    } else if (sortBy === 'penaltyAmount') {
      valA = a.penaltyAmount || 0;
      valB = b.penaltyAmount || 0;
    } else if (sortBy === 'subjectName') {
      valA = data.subjects.find(s => s.id === a.subjectId)?.name || '';
      valB = data.subjects.find(s => s.id === b.subjectId)?.name || '';
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // 종결사건 통계 집계
  const heavyCount = filteredArchivedCases.filter(c => (c.finalDisposition || '').includes('중징계')).length;
  const lightCount = filteredArchivedCases.filter(c => (c.finalDisposition || '').includes('경징계')).length;
  const warningCount = filteredArchivedCases.filter(c => (c.finalDisposition || '').includes('경고') || (c.finalDisposition || '').includes('주의')).length;
  const totalPenalty = filteredArchivedCases.reduce((acc, c) => acc + (c.penaltyAmount || 0), 0);

  // 엑셀 파일 저장 핸들러
  const exportCsv = () => {
    const headers = ['사건번호', '관련자명', '군번', '계급', '소속', '비위유형', '발생일자', '최종처분', '징계부가금(원)', '처분일자', '재심의상태', '재심의결과', '비위요지'];
    const rows = sortedArchivedCases.map(c => {
      const sub = data.subjects.find(s => s.id === c.subjectId);
      return [
        c.caseNumber,
        sub?.name || '',
        sub?.militaryId || '',
        sub?.rank || '',
        sub?.affiliation || '',
        `"${c.violationType}"`,
        c.incidentDate,
        c.finalDisposition || '미등록',
        c.penaltyAmount || 0,
        c.dispositionDate || '',
        c.appealStatus || '미신청',
        c.appealResult || '',
        `"${(c.summary || '').replace(/"/g, '""')}"`
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `직무감찰_종결사건_데이터베이스_매트릭스_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      {/* 최상단 페이지 헤더 */}
      <div className="page-header" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">직무감찰 현황</h1>
          <p className="page-description">
            진행 중인 직무감찰 사건 및 종결사건 현황을 통합 관리하고 검색합니다.
          </p>
        </div>
      </div>

      {/* 효율적이고 컴팩트한 상단 요약 통계 바 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '0.85rem', marginBottom: '1.5rem' }}>
        <div className="card stat-card" style={{ padding: '0.85rem' }}>
          <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: 'var(--primary)' }}>
            <ShieldAlert size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>진행 중 사건</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '700', lineHeight: 1.2, color: 'var(--primary)' }}>{totalActiveCases}건</div>
          </div>
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem', cursor: 'pointer' }} onClick={() => navigate('/cases/stage/1')}>
          <div className="stat-icon" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6' }}>
            <FileText size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>1. 조사 계획</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '700', lineHeight: 1.2 }}>{stage1Cases}건</div>
          </div>
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem', cursor: 'pointer' }} onClick={() => navigate('/cases/stage/2')}>
          <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--warning)' }}>
            <Activity size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>2. 본조사</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '700', lineHeight: 1.2 }}>{stage2Cases}건</div>
          </div>
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem', cursor: 'pointer' }} onClick={() => navigate('/cases/stage/3')}>
          <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)' }}>
            <Users size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>3. 조사 결과</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '700', lineHeight: 1.2 }}>{stage3Cases}건</div>
          </div>
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem', cursor: 'pointer' }} onClick={() => navigate('/cases/stage/4')}>
          <div className="stat-icon" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>
            <FileText size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>처분 심의</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '700', lineHeight: 1.2, color: '#6366f1' }}>{dispositionCases}건</div>
          </div>
        </div>

        <div className="card stat-card" style={{ padding: '0.85rem' }}>
          <div className="stat-icon" style={{ background: 'rgba(148, 163, 184, 0.15)', color: 'var(--text-muted)' }}>
            <Archive size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>종결 및 처분 완료</div>
            <div style={{ fontSize: '1.3rem', fontWeight: '700', lineHeight: 1.2 }}>{totalArchivedCases}건</div>
          </div>
        </div>
      </div>

      {/* ======================== 1. 진행 중인 직무감찰 사건 목록 ======================== */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 className="card-title" style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldAlert size={19} color="var(--primary)" /> 진행 중인 직무감찰 사건 목록
            </h2>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              현재 1단계(조사 계획)부터 처분심의까지 조사 진행 중인 사건입니다. (총 {filteredActiveCases.length}건)
            </span>
          </div>

          {/* 연도 필터 버튼 */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'rgba(0,0,0,0.25)',
            border: '1px solid var(--surface-border)',
            padding: '0.3rem 0.6rem',
            borderRadius: '0.5rem',
          }}>
            <Calendar size={15} color="var(--primary)" />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>연도:</span>
            <button
              type="button"
              onClick={() => setSelectedYear('ALL')}
              style={{
                padding: '0.2rem 0.5rem',
                borderRadius: '0.3rem',
                border: 'none',
                background: selectedYear === 'ALL' ? 'var(--primary)' : 'transparent',
                color: selectedYear === 'ALL' ? 'white' : 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: selectedYear === 'ALL' ? 'bold' : 'normal',
              }}
            >
              전체
            </button>
            {availableYears.map(yr => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                style={{
                  padding: '0.2rem 0.5rem',
                  borderRadius: '0.3rem',
                  border: 'none',
                  background: selectedYear === yr ? 'var(--primary)' : 'transparent',
                  color: selectedYear === yr ? 'white' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: selectedYear === yr ? 'bold' : 'normal',
                }}
              >
                {yr}년
              </button>
            ))}
          </div>
        </div>

        <div className="table-container">
          <table style={{ width: '100%', fontSize: '0.81rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--surface-border)' }}>
                <th style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>사건번호</th>
                <th style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>발생일자</th>
                <th style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>관련자(대상자)</th>
                <th style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>담당 감찰관</th>
                <th style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>비위 유형</th>
                <th style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>진행 단계</th>
                <th style={{ padding: '0.6rem 0.45rem', textAlign: 'center', whiteSpace: 'nowrap' }}>조회</th>
              </tr>
            </thead>
            <tbody>
              {filteredActiveCases.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    해당 연도에 진행 중인 사건이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredActiveCases.map(c => {
                  const subject = data.subjects.find(s => s.id === c.subjectId);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/cases/${c.id}`)}
                      style={{ cursor: 'pointer', transition: 'background 0.15s', borderBottom: '1px solid #f1f5f9' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.08)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ fontWeight: '600', padding: '0.6rem 0.5rem', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>{c.caseNumber}</td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>{c.incidentDate}</td>
                      <td style={{ padding: '0.6rem 0.5rem', maxWidth: '175px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.inspectionType === '직무감찰' && c.hasTargetPersons === false ? (
                          <>
                            <strong style={{ color: '#64748b' }}>대상자 없음</strong>{' '}
                            <span style={{ fontSize: '0.74rem', color: '#8b5cf6' }}>({c.targetDepartment || c.departmentCode})</span>
                          </>
                        ) : c.targetPersonNames ? (
                          <>
                            <strong>{c.targetPersonNames}</strong>{' '}
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>({c.targetDepartment || c.departmentCode || c.intakeRoute})</span>
                          </>
                        ) : (
                          <>
                            <strong>{subject?.name || '미등록'}</strong>{' '}
                            {subject && <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>({subject.affiliation} · {subject.rank})</span>}
                          </>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', color: '#334155', fontSize: '0.78rem', maxWidth: '115px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={getInspectorName(c)}>
                        {getInspectorName(c)}
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', maxWidth: '165px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.violationType}>
                        <span
                          style={{
                            display: 'inline-block',
                            maxWidth: '155px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            padding: '0.18rem 0.5rem',
                            borderRadius: '0.35rem',
                            background: '#f1f5f9',
                            color: '#0f172a',
                            fontWeight: '600',
                            fontSize: '0.75rem',
                            border: '1px solid #cbd5e1',
                            verticalAlign: 'middle',
                          }}
                        >
                          {c.violationType}
                        </span>
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', whiteSpace: 'nowrap' }}>
                        <span className={`badge ${c.status}`} style={{ whiteSpace: 'nowrap' }}>
                          {CASE_STATUS_LABELS[c.status] || c.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.6rem 0.45rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '0.22rem 0.5rem', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.15rem', whiteSpace: 'nowrap' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/cases/${c.id}`);
                          }}
                        >
                          조회 <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================== 2. 종결사건 데이터베이스 매트릭스 (통합 영역) ======================== */}
      <div id="archive-matrix" style={{ marginTop: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 className="card-title" style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0f172a' }}>
              <Archive size={22} color="var(--primary)" /> 종결사건 현황
            </h2>
            <p className="page-description" style={{ margin: 0, marginTop: '0.25rem' }}>
              모든 조사가 종결되고 최종 처분이 확정된 사건 기록입니다. 사람, 비위 유형, 처분 결과 등으로 정밀 검색할 수 있습니다.
            </p>
          </div>

          {/* 엑셀 파일 내보내기 */}
          <button
            onClick={exportCsv}
            className="btn btn-outline"
            style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem' }}
            title="현재 필터링된 종결사건 목록을 엑셀 CSV 파일로 저장합니다"
          >
            <Download size={15} /> 엑셀 파일 저장
          </button>
        </div>

        {/* 종결사건 통계 요약 배너 */}
        <div className="grid-5" style={{ marginBottom: '1.25rem' }}>
          <div className="card stat-card" style={{ padding: '0.9rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>종결 사건 총계</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: 'var(--text-main)', marginTop: '0.2rem' }}>
                {filteredArchivedCases.length}건
              </div>
            </div>
          </div>
          <div className="card stat-card" style={{ padding: '0.9rem', borderLeft: '3px solid var(--danger)' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>중징계 확정</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: 'var(--danger)', marginTop: '0.2rem' }}>
                {heavyCount}건
              </div>
            </div>
          </div>
          <div className="card stat-card" style={{ padding: '0.9rem', borderLeft: '3px solid var(--warning)' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>경징계 확정</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: 'var(--warning)', marginTop: '0.2rem' }}>
                {lightCount}건
              </div>
            </div>
          </div>
          <div className="card stat-card" style={{ padding: '0.9rem', borderLeft: '3px solid #3b82f6' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>경고 및 주의</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 'bold', color: '#60a5fa', marginTop: '0.2rem' }}>
                {warningCount}건
              </div>
            </div>
          </div>
          <div className="card stat-card" style={{ padding: '0.9rem', borderLeft: '3px solid var(--success)' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>징계 부가금 총액</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 'bold', color: 'var(--success)', marginTop: '0.2rem' }}>
                {totalPenalty.toLocaleString()}원
              </div>
            </div>
          </div>
        </div>

        {/* 종결사건 전용 다차원 검색 및 조건 필터 패널 */}
        <div className="card" style={{ marginBottom: '1.25rem', padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontWeight: 'bold', fontSize: '0.9rem' }}>
              <Filter size={16} /> 종결사건 다차원 정밀 검색 및 필터
            </div>
            {(searchTerm || personQuery || selectedViolations.length > 0 || dispositionFilter !== 'ALL' || archiveYearFilter !== 'ALL' || appealFilter !== 'ALL') && (
              <button
                onClick={resetFilters}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--danger)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.78rem',
                }}
              >
                <RotateCcw size={13} /> 검색 조건 초기화
              </button>
            )}
          </div>

          {/* 1행: 사람 검색 & 통합 검색 */}
          <div className="grid-2" style={{ gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <User size={16} color="var(--primary)" style={{ position: 'absolute', left: '0.75rem' }} />
              <input
                type="text"
                placeholder="사람 검색 (대상자 이름, 군번, 소속부서, 계급 입력)..."
                value={personQuery}
                onChange={e => setPersonQuery(e.target.value)}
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

            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem' }} />
              <input
                type="text"
                placeholder="통합 검색 (사건번호, 비위 요지 내용 검색)..."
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
          </div>

          {/* 3행: 처분결과 / 연도 / 재심의 드롭다운 필터 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.65rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>처분 결과</label>
              <select
                className="form-input"
                style={{ margin: 0, padding: '0.45rem', fontSize: '0.82rem' }}
                value={dispositionFilter}
                onChange={e => setDispositionFilter(e.target.value)}
              >
                <option value="ALL">전체 처분유형</option>
                <option value="파면">파면</option>
                <option value="해임">해임</option>
                <option value="강등">강등</option>
                <option value="정직">정직</option>
                <option value="감봉">감봉</option>
                <option value="견책">견책</option>
                <option value="경고">경고</option>
                <option value="주의">주의</option>
                <option value="EXONERATED">혐의없음 / 면책</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>발생/처분 연도</label>
              <select
                className="form-input"
                style={{ margin: 0, padding: '0.45rem', fontSize: '0.82rem' }}
                value={archiveYearFilter}
                onChange={e => setArchiveYearFilter(e.target.value)}
              >
                <option value="ALL">전체 연도</option>
                {uniqueArchiveYears.map(y => (
                  <option key={y} value={y}>{y}년도</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>재심의 진행 여부</label>
              <select
                className="form-input"
                style={{ margin: 0, padding: '0.45rem', fontSize: '0.82rem' }}
                value={appealFilter}
                onChange={e => setAppealFilter(e.target.value)}
              >
                <option value="ALL">전체</option>
                <option value="REQUESTED">재심의 신청 중</option>
                <option value="RESOLVED">재심의 의결 완료</option>
                <option value="NONE">재심의 없음</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <span>
              검색 결과: <strong style={{ color: 'var(--text-main)' }}>{sortedArchivedCases.length}</strong>건 (전체 {archivedCasesList.length}건 중)
            </span>
            <span style={{ fontSize: '0.78rem' }}>
              행을 클릭하면 해당 사건의 상세 페이지로 이동합니다.
            </span>
          </div>
        </div>

        {/* 종결사건 데이터베이스 매트릭스 표 */}
        {sortedArchivedCases.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <Archive size={40} color="var(--text-muted)" style={{ margin: '0 auto 1rem' }} />
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '1rem' }}>
              검색 조건에 일치하는 종결 사건 기록이 없습니다.
            </p>
            <button className="btn btn-outline" onClick={resetFilters}>
              검색 조건 초기화
            </button>
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-container" style={{ maxHeight: '600px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 2 }}>
                  <tr style={{ borderBottom: '2px solid var(--surface-border)' }}>
                    <th style={{ padding: '0.8rem 0.7rem', textAlign: 'center', width: '45px' }}>#</th>
                    <th
                      onClick={() => handleSort('caseNumber')}
                      style={{ padding: '0.8rem 0.7rem', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        사건번호 <ArrowUpDown size={13} color="var(--text-muted)" />
                      </span>
                    </th>
                    <th
                      onClick={() => handleSort('subjectName')}
                      style={{ padding: '0.8rem 0.7rem', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        관련자(사람) <ArrowUpDown size={13} color="var(--text-muted)" />
                      </span>
                    </th>
                    <th style={{ padding: '0.8rem 0.7rem', whiteSpace: 'nowrap' }}>담당 감찰관</th>
                    <th style={{ padding: '0.8rem 0.7rem', whiteSpace: 'nowrap', minWidth: '160px' }}>비위 유형</th>
                    <th
                      onClick={() => handleSort('incidentDate')}
                      style={{ padding: '0.8rem 0.7rem', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        발생일자 <ArrowUpDown size={13} color="var(--text-muted)" />
                      </span>
                    </th>
                    <th style={{ padding: '0.8rem 0.7rem' }}>최종 처분</th>
                    <th
                      onClick={() => handleSort('penaltyAmount')}
                      style={{ padding: '0.8rem 0.7rem', textAlign: 'right', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'flex-end' }}>
                        징계부가금 <ArrowUpDown size={13} color="var(--text-muted)" />
                      </span>
                    </th>
                    <th
                      onClick={() => handleSort('dispositionDate')}
                      style={{ padding: '0.8rem 0.7rem', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        처분일자 <ArrowUpDown size={13} color="var(--text-muted)" />
                      </span>
                    </th>
                    <th style={{ padding: '0.8rem 0.7rem' }}>재심의</th>
                    <th style={{ padding: '0.8rem 0.7rem', width: '22%' }}>비위 사실 요지</th>
                    <th style={{ padding: '0.8rem 0.7rem', textAlign: 'center' }}>상세</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedArchivedCases.map((c, idx) => {
                    const subject = data.subjects.find(s => s.id === c.subjectId);
                    const isHeavy = (c.finalDisposition || '').includes('중징계');
                    const isLight = (c.finalDisposition || '').includes('경징계');
                    const isWarning = (c.finalDisposition || '').includes('경고') || (c.finalDisposition || '').includes('주의');

                    return (
                      <tr
                        key={c.id}
                        onClick={() => navigate(`/cases/${c.id}`)}
                        style={{
                          cursor: 'pointer',
                          borderBottom: '1px solid rgba(255,255,255,0.05)',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#f1f5f9')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      >
                        <td style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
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
                                fontSize: '0.75rem',
                                fontWeight: 'bold',
                              }}>
                                직
                              </span>
                              <div>
                                <div style={{ fontWeight: '600', color: '#64748b' }}>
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
                                background: 'rgba(59, 130, 246, 0.2)',
                                color: 'var(--primary)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.75rem',
                                fontWeight: 'bold',
                              }}>
                                {c.targetPersonNames ? c.targetPersonNames.slice(0, 1) : (subject?.name?.slice(0, 1) || '관')}
                              </span>
                              <div>
                                <div style={{ fontWeight: '600', color: '#0f172a' }}>
                                  {c.targetPersonNames || subject?.name || '미등록'} <span style={{ fontSize: '0.75rem', color: '#475569' }}>({subject?.rank || ''})</span>
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                                  {subject ? `${subject.affiliation} · ${subject.militaryId}` : (c.targetDepartment || '')}
                                </div>
                              </div>
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem', color: '#334155', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                          {getInspectorName(c)}
                        </td>
                        <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
                            {(c.violationType || '').split(',').map(s => s.trim()).filter(Boolean).map((v, i) => (
                              <span
                                key={i}
                                style={{
                                  display: 'inline-block',
                                  whiteSpace: 'nowrap',
                                  padding: '0.25rem 0.6rem',
                                  borderRadius: '0.35rem',
                                  background: '#f1f5f9',
                                  color: '#0f172a',
                                  fontWeight: '600',
                                  fontSize: '0.8rem',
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
                        <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                          {c.finalDisposition ? (
                            <span style={{
                              padding: '0.25rem 0.6rem',
                              borderRadius: '0.35rem',
                              fontWeight: 'bold',
                              fontSize: '0.78rem',
                              background: isHeavy
                                ? 'rgba(239, 68, 68, 0.18)'
                                : isLight
                                ? 'rgba(245, 158, 11, 0.18)'
                                : isWarning
                                ? 'rgba(59, 130, 246, 0.18)'
                                : 'rgba(255,255,255,0.1)',
                              color: isHeavy
                                ? 'var(--danger)'
                                : isLight
                                ? 'var(--warning)'
                                : isWarning
                                ? '#60a5fa'
                                : 'white',
                              border: `1px solid ${isHeavy ? 'rgba(239, 68, 68, 0.3)' : isLight ? 'rgba(245, 158, 11, 0.3)' : 'transparent'}`,
                            }}>
                              {c.finalDisposition}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>미확정</span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: c.penaltyAmount ? 'bold' : 'normal', color: c.penaltyAmount ? 'var(--warning)' : 'var(--text-muted)' }}>
                          {c.penaltyAmount ? `${c.penaltyAmount.toLocaleString()}원` : '-'}
                        </td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {c.dispositionDate || '-'}
                        </td>
                        <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                          {c.appealResult ? (
                            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '0.25rem', background: 'rgba(236, 72, 153, 0.15)', color: '#f472b6', fontSize: '0.75rem', fontWeight: 'bold' }}>
                              {c.appealResult}
                            </span>
                          ) : c.appealStatus === 'REQUESTED' ? (
                            <span style={{ padding: '0.2rem 0.5rem', borderRadius: '0.25rem', background: 'rgba(249, 115, 22, 0.15)', color: '#fb923c', fontSize: '0.75rem' }}>
                              신청중
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>-</span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-main)', fontSize: '0.8rem', maxWidth: '240px' }} title={c.summary}>
                          <div style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}>
                            {c.summary}
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <button
                            className="btn btn-outline"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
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
      </div>
    </div>
  );
}
