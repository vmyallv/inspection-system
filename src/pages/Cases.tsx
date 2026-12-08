import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadDb, CASE_STATUS_LABELS } from '../mockDb';
import type { Case, Subject } from '../mockDb';
import {
  Search,
  FolderPlus,
  ChevronRight,
  AlertCircle,
  Briefcase,
} from 'lucide-react';

export default function Cases() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<Case[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const db = loadDb();
    // 종결되지 않은 진행 중인 사건만 필터링 (INTAKE, PRELIMINARY, MAIN, REPORTING, DISPOSITION)
    const activeCases = db.cases.filter(c => c.status !== 'ARCHIVED');
    setCases(activeCases);
    setSubjects(db.subjects);
  }, []);

  const filteredCases = cases.filter(c => {
    const sub = subjects.find(s => s.id === c.subjectId);
    const searchLower = searchTerm.toLowerCase();
    const caseNumMatch = (c.caseNumber || '').toLowerCase().includes(searchLower);
    const violationMatch = (c.violationType || '').toLowerCase().includes(searchLower);
    const typeMatch = (c.inspectionType || '대인감찰').toLowerCase().includes(searchLower);
    const deptMatch = (c.targetDepartment || c.departmentCode || '').toLowerCase().includes(searchLower);
    const targetNamesMatch = (c.targetPersonNames || '').toLowerCase().includes(searchLower);
    const subMatch = sub ? (
      sub.name.toLowerCase().includes(searchLower) ||
      sub.militaryId.toLowerCase().includes(searchLower) ||
      sub.affiliation.toLowerCase().includes(searchLower) ||
      sub.rank.toLowerCase().includes(searchLower)
    ) : false;

    return caseNumMatch || violationMatch || typeMatch || deptMatch || targetNamesMatch || subMatch;
  });

  return (
    <div>
      <div className="page-header" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">진행 중인 사건 전체 목록</h1>
          <p className="page-description">대인감찰 및 직무감찰 등 현재 진행 중인 모든 감찰 사건을 확인하고 단계별 상세 조사로 진입합니다.</p>
        </div>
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
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '0.85rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="사건 검색 (사건번호, 부서명, 관련자 성명, 직급, 비위유형, 감찰구분)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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

      {filteredCases.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <AlertCircle size={44} color="var(--text-muted)" style={{ margin: '0 auto 1rem' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
            {searchTerm ? '검색어와 일치하는 진행 중 사건이 없습니다.' : '현재 진행 중인 사건이 없습니다.'}
          </p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container" style={{ maxHeight: '650px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 2 }}>
                <tr style={{ borderBottom: '2px solid var(--surface-border)' }}>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '50px' }}>순번</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>사건번호</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center' }}>구분</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>진행 상태</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>관련자 (대상자)</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap', minWidth: '150px' }}>비위 유형</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>발생일자</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', width: '30%' }}>비위 사실 요지</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '90px' }}>관리</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.map((c, idx) => {
                  const subject = subjects.find(s => s.id === c.subjectId);
                  const isTask = c.inspectionType === '직무감찰';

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
                      <td style={{ padding: '0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <span style={{
                          padding: '0.15rem 0.5rem',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 'bold',
                          background: isTask ? '#f5f3ff' : '#eff6ff',
                          color: isTask ? '#8b5cf6' : 'var(--primary)',
                          border: `1px solid ${isTask ? '#ddd6fe' : '#bfdbfe'}`
                        }}>
                          {isTask ? '직무감찰' : '대인감찰'}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        <span className={`badge ${c.status}`}>
                          {CASE_STATUS_LABELS[c.status] || c.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        {isTask && c.hasTargetPersons === false ? (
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
                              <div style={{ fontSize: '0.78rem', color: '#8b5cf6', fontWeight: '500' }}>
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
                              background: isTask ? 'rgba(139, 92, 246, 0.15)' : 'rgba(59, 130, 246, 0.2)',
                              color: isTask ? '#8b5cf6' : 'var(--primary)',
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
                              <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '0.9rem' }}>
                                {c.targetPersonNames || subject?.name || '미등록'}
                                {subject?.rank && !c.targetPersonNames && (
                                  <span style={{ fontSize: '0.78rem', color: '#475569', fontWeight: '500' }}>
                                    {' '}({subject.rank})
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: '#334155' }}>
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
                      <td style={{ padding: '0.75rem', color: 'var(--text-main)', fontSize: '0.82rem', lineHeight: 1.4 }} title={c.summary}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                          {c.summary}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap', flexShrink: 0 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/cases/${c.id}`);
                          }}
                        >
                          상세보기 <ChevronRight size={13} style={{ flexShrink: 0 }} />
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
  );
}
