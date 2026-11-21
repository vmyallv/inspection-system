import { useState, useEffect } from 'react';
import { loadDb, addPreventionLog } from '../mockDb';
import type { Subject, PreventionActivityLog } from '../mockDb';
import {
  ShieldCheck,
  Search,
  Filter,
  PlusCircle,
  Download,
  RotateCcw,
  CheckCircle,
  Users,
  ClipboardList,
  AlertTriangle,
} from 'lucide-react';

const RISK_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  '정상': { label: '정상', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  '관심': { label: '관심', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  '주의': { label: '주의', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  '중점관리': { label: '중점관리', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

export default function Prevention() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [logs, setLogs] = useState<PreventionActivityLog[]>([]);

  // 검색 및 필터
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');

  // 신규 등록 폼 상태
  const [showForm, setShowForm] = useState(false);
  const [targetSubjectId, setTargetSubjectId] = useState('');
  const [actDate, setActDate] = useState(new Date().toISOString().split('T')[0]);
  const [actRisk, setActRisk] = useState<'정상' | '관심' | '주의' | '중점관리'>('관심');
  const [actInspector, setActInspector] = useState('김감찰관');
  const [actContent, setActContent] = useState('');

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    const db = loadDb();
    setSubjects(db.subjects);
    setLogs(db.preventionLogs || []);
    if (!targetSubjectId && db.subjects.length > 0) {
      setTargetSubjectId(db.subjects[0].id);
    }
  };

  // 신규 예방활동 등록 핸들러 (활동구분 및 후속조치 계획 제거)
  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSubjectId || !actContent.trim()) {
      alert('대상자와 예방감찰 내용을 모두 입력해주세요.');
      return;
    }

    addPreventionLog({
      subjectId: targetSubjectId,
      date: actDate,
      riskLevel: actRisk,
      inspector: actInspector || '담당감찰관',
      content: actContent,
    });

    setActContent('');
    setShowForm(false);
    refreshData();
    alert('예방감찰 내용이 성공적으로 등록되었습니다.');
  };

  // 통계 집계
  const totalLogsCount = logs.length;
  const criticalCount = subjects.filter(s => {
    const sLogs = logs.filter(l => l.subjectId === s.id);
    return sLogs.length > 0 && sLogs[0].riskLevel === '중점관리';
  }).length;
  const warningCount = subjects.filter(s => {
    const sLogs = logs.filter(l => l.subjectId === s.id);
    return sLogs.length > 0 && sLogs[0].riskLevel === '주의';
  }).length;
  const normalCount = subjects.filter(s => {
    const sLogs = logs.filter(l => l.subjectId === s.id);
    return sLogs.length === 0 || sLogs[0].riskLevel === '정상' || sLogs[0].riskLevel === '관심';
  }).length;

  // 필터링
  const filteredLogs = logs.filter(l => {
    const sub = subjects.find(s => s.id === l.subjectId);

    // 검색어
    const matchSearch = !searchTerm ||
      (sub?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sub?.militaryId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sub?.affiliation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sub?.rank || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (l.content || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (l.inspector || '').toLowerCase().includes(searchTerm.toLowerCase());

    // 관리구분 필터
    const matchRisk = riskFilter === 'ALL' || l.riskLevel === riskFilter;

    return matchSearch && matchRisk;
  });

  // 엑셀(CSV) 저장 (활동구분, 후속조치 제외 및 '예방감찰 내용' 반영)
  const exportCsv = () => {
    const headers = ['활동일자', '대상자명', '군번', '계급', '소속', '관리구분', '예방감찰 내용', '담당감찰관'];
    const rows = filteredLogs.map(l => {
      const sub = subjects.find(s => s.id === l.subjectId);
      return [
        l.date,
        sub?.name || '',
        sub?.militaryId || '',
        sub?.rank || '',
        sub?.affiliation || '',
        l.riskLevel,
        `"${(l.content || '').replace(/"/g, '""')}"`,
        l.inspector,
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `예방감찰_활동기록_${new Date().toISOString().slice(0, 10)}.csv`);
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
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#10b981',
            }}>
              <ShieldCheck size={28} />
            </div>
            <div>
              <h1 className="page-title" style={{ margin: 0 }}>예방 감찰</h1>
              <p className="page-description" style={{ margin: 0, marginTop: '0.25rem' }}>
                사전 비위 예방 및 공직기강 확립을 위한 대상자별 예방감찰 내용과 관리 등급을 총괄 관리합니다.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={exportCsv}
              className="btn btn-outline"
              style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem' }}
            >
              <Download size={15} /> 엑셀 파일 저장
            </button>
            <button
              onClick={() => setShowForm(!showForm)}
              className="btn btn-primary"
              style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem' }}
            >
              <PlusCircle size={16} /> {showForm ? '입력창 닫기' : '신규 예방활동 등록'}
            </button>
          </div>
        </div>
      </div>

      {/* 상단 통계 카드 */}
      <div className="grid-4" style={{ marginBottom: '1.25rem' }}>
        <div className="card stat-card" style={{ padding: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>총 예방감찰 기록</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--text-main)', marginTop: '0.2rem' }}>
              {totalLogsCount}건
            </div>
          </div>
          <ClipboardList size={28} color="var(--primary)" style={{ opacity: 0.8 }} />
        </div>

        <div className="card stat-card" style={{ padding: '1rem', borderLeft: '3px solid var(--danger)' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>중점관리 대상 인원</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--danger)', marginTop: '0.2rem' }}>
              {criticalCount}명
            </div>
          </div>
          <AlertTriangle size={28} color="var(--danger)" style={{ opacity: 0.8 }} />
        </div>

        <div className="card stat-card" style={{ padding: '1rem', borderLeft: '3px solid var(--warning)' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>주의 관리 대상 인원</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--warning)', marginTop: '0.2rem' }}>
              {warningCount}명
            </div>
          </div>
          <Users size={28} color="var(--warning)" style={{ opacity: 0.8 }} />
        </div>

        <div className="card stat-card" style={{ padding: '1rem', borderLeft: '3px solid var(--success)' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>정상·관심 관리 인원</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--success)', marginTop: '0.2rem' }}>
              {normalCount}명
            </div>
          </div>
          <ShieldCheck size={28} color="var(--success)" style={{ opacity: 0.8 }} />
        </div>
      </div>

      {/* 신규 예방활동 등록 폼 (활동구분 및 후속조치 계획 제거, '예방감찰 내용'으로 통일) */}
      {showForm && (
        <div className="card" style={{
          marginBottom: '1.25rem',
          padding: '1.25rem',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          background: '#f8fafc',
        }}>
          <h3 style={{ fontSize: '1rem', color: '#10b981', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <PlusCircle size={18} /> 신규 예방감찰 내용 등록
          </h3>
          <form onSubmit={handleAddLog} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  대상자 선택 *
                </label>
                <select
                  className="form-input"
                  value={targetSubjectId}
                  onChange={e => setTargetSubjectId(e.target.value)}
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
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  활동 일자 *
                </label>
                <input
                  type="date"
                  className="form-input"
                  value={actDate}
                  onChange={e => setActDate(e.target.value)}
                  required
                  style={{ margin: 0 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  관리 구분 *
                </label>
                <select
                  className="form-input"
                  value={actRisk}
                  onChange={e => setActRisk(e.target.value as any)}
                  style={{ margin: 0 }}
                >
                  <option value="정상">정상</option>
                  <option value="관심">관심</option>
                  <option value="주의">주의</option>
                  <option value="중점관리">중점관리</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                  담당 감찰관/조사관
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={actInspector}
                  onChange={e => setActInspector(e.target.value)}
                  placeholder="예: 김감찰관"
                  style={{ margin: 0 }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                예방감찰 내용 *
              </label>
              <textarea
                className="form-input"
                rows={3}
                value={actContent}
                onChange={e => setActContent(e.target.value)}
                placeholder="예방감찰 내용, 면담 요지, 직무 점검 결과 및 사전 지도 사항을 구체적으로 기술하세요."
                required
                style={{ margin: 0, resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowForm(false)}
                style={{ padding: '0.45rem 1rem' }}
              >
                취소
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ padding: '0.45rem 1.25rem' }}
              >
                기록 등록 완료
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 검색 및 필터 패널 (활동구분 필터 제거) */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary)', fontWeight: 'bold', fontSize: '0.9rem' }}>
            <Filter size={16} /> 예방감찰 기록 검색 및 분류 필터
          </div>
          {(searchTerm || riskFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setRiskFilter('ALL');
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

        <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '0.75rem' }}>
          {/* 사람/키워드 검색 */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem' }} />
            <input
              type="text"
              placeholder="대상자 성명, 군번, 소속부서, 계급, 예방감찰 내용 검색..."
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

          {/* 관리구분 필터 */}
          <div>
            <select
              className="form-input"
              value={riskFilter}
              onChange={e => setRiskFilter(e.target.value)}
              style={{ margin: 0, padding: '0.55rem', fontSize: '0.85rem' }}
            >
              <option value="ALL">전체 관리구분</option>
              <option value="중점관리">중점관리</option>
              <option value="주의">주의</option>
              <option value="관심">관심</option>
              <option value="정상">정상</option>
            </select>
          </div>
        </div>

        <div style={{ marginTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span>
            검색 결과: <strong style={{ color: 'var(--text-main)' }}>{filteredLogs.length}</strong>건 (전체 {logs.length}건 중)
          </span>
          <span style={{ fontSize: '0.78rem' }}>
            비위 발생 전 선제적 예방감찰 내용을 정기적으로 기록·관리합니다.
          </span>
        </div>
      </div>

      {/* 활동 기록 데이터베이스 매트릭스 표 (활동구분, 후속조치 제거 및 '예방감찰 내용'으로 이름 변경) */}
      {filteredLogs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <CheckCircle size={40} color="var(--text-muted)" style={{ margin: '0 auto 1rem', opacity: 0.8 }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginBottom: '0.5rem' }}>
            검색 조건에 일치하는 예방감찰 기록이 없습니다.
          </p>
          {(searchTerm || riskFilter !== 'ALL') && (
            <button
              className="btn btn-outline"
              style={{ fontSize: '0.85rem' }}
              onClick={() => {
                setSearchTerm('');
                setRiskFilter('ALL');
              }}
            >
              검색 필터 초기화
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
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', width: '110px', whiteSpace: 'nowrap' }}>활동일자</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left', width: '220px', whiteSpace: 'nowrap' }}>대상자 (성명/계급/소속)</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '100px', whiteSpace: 'nowrap' }}>관리 구분</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'left' }}>예방감찰 내용</th>
                  <th style={{ padding: '0.85rem 0.75rem', textAlign: 'center', width: '110px', whiteSpace: 'nowrap' }}>담당관</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, idx) => {
                  const subject = subjects.find(s => s.id === log.subjectId);
                  const riskStyle = RISK_CONFIG[log.riskLevel] || RISK_CONFIG['정상'];

                  return (
                    <tr
                      key={log.id}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(16, 185, 129, 0.08)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      {/* 순번 */}
                      <td style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {idx + 1}
                      </td>

                      {/* 활동일자 */}
                      <td style={{ padding: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {log.date}
                      </td>

                      {/* 대상자 */}
                      <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <span style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            background: 'rgba(16, 185, 129, 0.2)',
                            color: '#10b981',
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

                      {/* 관리 구분 배지 */}
                      <td style={{ padding: '0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <span style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '999px',
                          fontWeight: 'bold',
                          fontSize: '0.75rem',
                          background: riskStyle.bg,
                          color: riskStyle.color,
                          border: `1px solid ${riskStyle.color}44`,
                        }}>
                          {log.riskLevel}
                        </span>
                      </td>

                      {/* 예방감찰 내용 */}
                      <td style={{ padding: '0.75rem', color: 'var(--text-main)', fontSize: '0.85rem', lineHeight: 1.5 }}>
                        {log.content}
                      </td>

                      {/* 담당관 */}
                      <td style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {log.inspector}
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
