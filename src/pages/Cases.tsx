import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadDb, CASE_STATUS_LABELS } from '../mockDb';
import type { Case, Subject } from '../mockDb';
import { Search, AlertCircle } from 'lucide-react';

export default function Cases() {
  const [cases, setCases] = useState<Case[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const db = loadDb();
    setCases(db.cases.filter(c => c.status !== 'ARCHIVED'));
    setSubjects(db.subjects);
  }, []);

  const filteredCases = cases.filter(c => {
    if (!searchTerm) return true;
    const query = searchTerm.toLowerCase();
    const subject = subjects.find(s => s.id === c.subjectId);
    return (
      (c.caseNumber || '').toLowerCase().includes(query) ||
      (c.violationType || '').toLowerCase().includes(query) ||
      (c.summary || '').toLowerCase().includes(query) ||
      (subject?.name || '').toLowerCase().includes(query) ||
      (subject?.militaryId || '').toLowerCase().includes(query) ||
      (subject?.affiliation || '').toLowerCase().includes(query)
    );
  });

  return (
    <div>
      <div className="page-header" style={{ marginBottom: '1.25rem' }}>
        <h1 className="page-title">진행 중인 사건 전체 목록</h1>
        <p className="page-description">종결되지 않고 현재 진행 중인 모든 감찰 사건을 표 형태로 확인하고 상세 처리 단계로 진입합니다.</p>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '0.85rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="사건 검색 (사건번호, 관련자 성명, 계급, 부서, 비위유형)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'white',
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
              <thead style={{ position: 'sticky', top: 0, background: '#1e212b', zIndex: 2 }}>
                <tr style={{ borderBottom: '2px solid var(--surface-border)' }}>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '50px' }}>순번</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>사건번호</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>진행 상태</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>관련자 (대상자)</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', whiteSpace: 'nowrap', minWidth: '150px' }}>비위 유형</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>발생일자</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', width: '35%' }}>비위 사실 요지</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '90px' }}>관리</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.map((c, idx) => {
                  const subject = subjects.find(s => s.id === c.subjectId);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/cases/${c.id}`)}
                      style={{
                        cursor: 'pointer',
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.08)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {idx + 1}
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: 'bold', color: 'white', whiteSpace: 'nowrap' }}>
                        {c.caseNumber}
                      </td>
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        <span className={`badge ${c.status}`}>
                          {CASE_STATUS_LABELS[c.status] || c.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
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
                            {subject?.name?.slice(0, 1) || '관'}
                          </span>
                          <div>
                            <div style={{ fontWeight: '600', color: '#f1f5f9' }}>
                              {subject?.name || '미등록'} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({subject?.rank || ''})</span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {subject?.affiliation} · {subject?.militaryId}
                            </div>
                          </div>
                        </div>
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
                                background: 'rgba(255, 255, 255, 0.08)',
                                color: '#e2e8f0',
                                fontSize: '0.78rem',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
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
                      <td style={{ padding: '0.75rem', color: '#cbd5e1', fontSize: '0.8rem' }} title={c.summary}>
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
    </div>
  );
}
