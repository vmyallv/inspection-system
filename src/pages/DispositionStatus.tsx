import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadDb, saveCases, CASE_STATUS_LABELS } from '../mockDb';
import type { Case } from '../mockDb';
import { Gavel, Search, Eye, Plus, Minus, Trash2 } from 'lucide-react';

export default function DispositionStatus() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<Case[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | '감찰 처분' | '감사 처분'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DISPOSITION' | 'APPEAL_REQ' | 'APPEAL_RES' | 'ARCHIVED'>('ALL');

  const isFinalizedDisposition = (c: Case) =>
    (c.intakeRoute === '감찰 처분' || c.intakeRoute === '감사 처분' || (c.caseNumber || '').includes('처분-')) &&
    c.status === 'ARCHIVED' &&
    Boolean(c.finalDisposition);

  useEffect(() => {
    const db = loadDb();
    // 최종 처분 확정(종결)이 완료된 감찰·감사 처분 건만 조회
    setCases(db.cases.filter(isFinalizedDisposition));
  }, []);

  const getStatusLabel = (c: Case) => {
    if (c.appealStatus === 'REQUESTED') return '재심의 신청';
    if (c.appealStatus === 'RESOLVED') return '재심의 결과';
    if (!c.finalDisposition) return '처분심의';
    return CASE_STATUS_LABELS[c.status] || c.status;
  };

  const handleUpdateEthicsCount = (caseId: string, delta: number) => {
    const db = loadDb();
    const updatedCases = db.cases.map(item => {
      if (item.id === caseId) {
        const nextCount = Math.max(0, (item.ethicsCommitteeCount || 0) + delta);
        return { ...item, ethicsCommitteeCount: nextCount };
      }
      return item;
    });
    saveCases(updatedCases);
    setCases(updatedCases.filter(isFinalizedDisposition));
  };

  const handleDeleteCase = (caseItem: Case) => {
    if (!confirm(`'${caseItem.caseNumber}' 처분 건을 삭제하시겠습니까?`)) return;
    const db = loadDb();
    const nextCases = db.cases.filter(item => item.id !== caseItem.id);
    saveCases(nextCases);
    setCases(prev => prev.filter(item => item.id !== caseItem.id));
  };

  const filtered = cases.filter(c => {
    if (categoryFilter !== 'ALL' && c.intakeRoute !== categoryFilter) return false;
    if (statusFilter === 'DISPOSITION' && c.status !== 'DISPOSITION') return false;
    if (statusFilter === 'APPEAL_REQ' && c.appealStatus !== 'REQUESTED') return false;
    if (statusFilter === 'APPEAL_RES' && c.appealStatus !== 'RESOLVED') return false;
    if (statusFilter === 'ARCHIVED' && c.status !== 'ARCHIVED') return false;

    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.caseNumber.toLowerCase().includes(q) ||
      (c.targetPersonNames || '').toLowerCase().includes(q) ||
      (c.violationType || '').toLowerCase().includes(q) ||
      (c.summary || '').toLowerCase().includes(q) ||
      (c.intakeRoute || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="animate-fade-in">
      {/* 상단 헤더 */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
          <Gavel size={26} color="var(--primary)" />
          처분 결과
        </h1>
        <p className="page-description" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
          처분심의에 등록된 감찰 처분 및 감사 처분 내역을 기준별로 검색하고 처분 결과를 확인합니다.
        </p>
      </div>

      {/* 검색 및 기준 필터 영역 */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 280px' }}>
            <Search
              size={18}
              color="#64748b"
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="처분번호, 대상자, 비위유형, 심의 요지로 검색..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.9rem 0.6rem 2.5rem',
                borderRadius: '0.5rem',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                outline: 'none',
              }}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value as any)}
            style={{
              padding: '0.6rem 0.85rem',
              borderRadius: '0.5rem',
              border: '1px solid #cbd5e1',
              fontSize: '0.88rem',
              background: '#ffffff',
            }}
          >
            <option value="ALL">처분 구분: 전체</option>
            <option value="감찰 처분">감찰 처분</option>
            <option value="감사 처분">감사 처분</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            style={{
              padding: '0.6rem 0.85rem',
              borderRadius: '0.5rem',
              border: '1px solid #cbd5e1',
              fontSize: '0.88rem',
              background: '#ffffff',
            }}
          >
            <option value="ALL">진행 상태: 전체</option>
            <option value="DISPOSITION">처분심의</option>
            <option value="APPEAL_REQ">재심의 신청</option>
            <option value="APPEAL_RES">재심의 결과</option>
            <option value="ARCHIVED">종결 확정</option>
          </select>

          <span style={{ fontSize: '0.85rem', color: '#475569', whiteSpace: 'nowrap' }}>
            총 <strong>{filtered.length}</strong>건
          </span>
        </div>
      </div>

      {/* 처분현황 리스트 */}
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
              <th style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>처분번호</th>
              <th style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>구분</th>
              <th style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>대상자</th>
              <th style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>비위유형 / 처분 사유</th>
              <th style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>처분결과</th>
              <th style={{ padding: '0.75rem 0.65rem', textAlign: 'center', whiteSpace: 'nowrap' }}>윤리검증 정보제공</th>
              <th style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>진행 상태</th>
              <th style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>등록일</th>
              <th style={{ padding: '0.75rem 0.65rem', textAlign: 'center', whiteSpace: 'nowrap' }}>관리</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                  조건에 해당하는 처분 결과 내역이 없습니다.
                </td>
              </tr>
            ) : (
              filtered.map(c => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  style={{ borderBottom: '1px solid #e2e8f0', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '0.75rem 0.65rem', fontWeight: 'bold', color: '#0f172a', whiteSpace: 'nowrap' }}>
                    {c.caseNumber}
                  </td>
                  <td style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>
                    <span
                      style={{
                        padding: '0.18rem 0.45rem',
                        borderRadius: '999px',
                        fontSize: '0.74rem',
                        fontWeight: 'bold',
                        background: c.intakeRoute === '감찰 처분' ? '#eff6ff' : '#f5f3ff',
                        color: c.intakeRoute === '감찰 처분' ? 'var(--primary)' : '#7c3aed',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.intakeRoute}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 0.65rem', color: '#1e293b', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    {c.targetPersonNames || '-'}
                  </td>
                  <td style={{ padding: '0.75rem 0.65rem', color: '#334155', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.violationType}>
                    {c.violationType}
                  </td>
                  <td style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>
                    {c.finalDisposition ? (
                      <span style={{ color: 'var(--primary)', fontWeight: 'bold', fontSize: '0.82rem' }}>
                        {c.finalDisposition}
                      </span>
                    ) : (
                      <span style={{ padding: '0.18rem 0.45rem', borderRadius: '999px', background: '#fef3c7', color: '#b45309', fontSize: '0.74rem', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                        진행 중
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '0.75rem 0.65rem', textAlign: 'center', whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.18rem 0.35rem', minWidth: 'unset', display: 'inline-flex', alignItems: 'center' }}
                        onClick={() => handleUpdateEthicsCount(c.id, -1)}
                        title="정보제공 횟수 감소"
                      >
                        <Minus size={11} />
                      </button>
                      <span style={{ minWidth: '30px', fontWeight: 'bold', fontSize: '0.82rem', color: (c.ethicsCommitteeCount || 0) > 0 ? 'var(--primary)' : '#64748b' }}>
                        {c.ethicsCommitteeCount || 0}회
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.18rem 0.35rem', minWidth: 'unset', display: 'inline-flex', alignItems: 'center' }}
                        onClick={() => handleUpdateEthicsCount(c.id, 1)}
                        title="정보제공 횟수 추가"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                  </td>
                  <td style={{ padding: '0.75rem 0.65rem', whiteSpace: 'nowrap' }}>
                    <span className={`badge ${!c.finalDisposition ? 'DISPOSITION' : c.status}`}>{getStatusLabel(c)}</span>
                  </td>
                  <td style={{ padding: '0.75rem 0.65rem', color: '#64748b', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                    {c.incidentDate}
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.22rem 0.5rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', whiteSpace: 'nowrap' }}
                        onClick={e => {
                          e.stopPropagation();
                          navigate(`/cases/${c.id}`);
                        }}
                      >
                        <Eye size={12} /> 조회
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.22rem 0.4rem', fontSize: '0.75rem', color: 'var(--danger)', borderColor: 'rgba(220, 38, 38, 0.35)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        onClick={e => {
                          e.stopPropagation();
                          handleDeleteCase(c);
                        }}
                        title="처분 건 삭제"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
