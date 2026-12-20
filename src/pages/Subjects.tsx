import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadDb, CASE_STATUS_LABELS } from '../mockDb';
import type { Case, Subject, PreventionActivityLog } from '../mockDb';
import {
  Search,
  User,
  History,
  Link as LinkIcon,
  ShieldAlert,
  ShieldCheck,
  Network,
  X,
  Building2,
  ChevronRight,
  ExternalLink,
  FileText,
  Plus,
  Trash2,
} from 'lucide-react';

interface VulnerableRecord {
  id: string;
  subjectId?: string;
  personName: string;
  grade: '가급' | '나급' | '다급';
  detail: string;
  registeredDate: string;
}

const VULN_STORAGE_KEY = 'inspection_vulnerable_persons_v1';

const GRADE_STYLE: Record<'가급' | '나급' | '다급', { color: string; bg: string; border: string }> = {
  '가급': { color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
  '나급': { color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
  '다급': { color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
};

const RISK_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  '정상': { label: '정상', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  '관심': { label: '관심', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  '주의': { label: '주의', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  '중점관리': { label: '중점관리', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

export default function Subjects() {
  const navigate = useNavigate();
  const [data, setData] = useState<{
    cases: Case[];
    subjects: Subject[];
    preventionLogs: PreventionActivityLog[];
  }>({ cases: [], subjects: [], preventionLogs: [] });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');

  // 조직도 모달 상태
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
  const [selectedDeptGroup, setSelectedDeptGroup] = useState<string>('전체');
  const [orgSearchTerm, setOrgSearchTerm] = useState('');

  // 방첩취약인물 대상자 등록 및 요약 리스트 상태
  const [vulnList, setVulnList] = useState<VulnerableRecord[]>([]);
  const [showVulnForm, setShowVulnForm] = useState(false);
  const [vulnSubjectId, setVulnSubjectId] = useState('');
  const [vulnPersonName, setVulnPersonName] = useState('');
  const [vulnGrade, setVulnGrade] = useState<'가급' | '나급' | '다급'>('가급');
  const [vulnDetail, setVulnDetail] = useState('');
  const [vulnGradeFilter, setVulnGradeFilter] = useState<'전체' | '가급' | '나급' | '다급'>('전체');
  const [showVulnOrgPicker, setShowVulnOrgPicker] = useState(false);

  useEffect(() => {
    refreshData();
    const saved = localStorage.getItem(VULN_STORAGE_KEY);
    if (saved) {
      try {
        setVulnList(JSON.parse(saved));
      } catch {
        setVulnList([]);
      }
    }
  }, []);

  const saveVulnList = (next: VulnerableRecord[]) => {
    setVulnList(next);
    localStorage.setItem(VULN_STORAGE_KEY, JSON.stringify(next));
  };

  const handleAddVulnPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vulnPersonName.trim() || !vulnDetail.trim()) {
      alert('대상자와 세부 내용을 모두 입력해주세요.');
      return;
    }
    const newItem: VulnerableRecord = {
      id: `vuln-${Date.now()}`,
      subjectId: vulnSubjectId || undefined,
      personName: vulnPersonName.trim(),
      grade: vulnGrade,
      detail: vulnDetail.trim(),
      registeredDate: new Date().toISOString().split('T')[0],
    };
    saveVulnList([newItem, ...vulnList]);
    setVulnSubjectId('');
    setVulnPersonName('');
    setVulnGrade('가급');
    setVulnDetail('');
    setShowVulnOrgPicker(false);
    setShowVulnForm(false);
  };

  const handleDeleteVulnPerson = (item: VulnerableRecord) => {
    if (!confirm(`'${item.personName}' (${item.grade}) 방첩취약인물 내역을 삭제하시겠습니까?`)) return;
    saveVulnList(vulnList.filter(v => v.id !== item.id));
  };

  const refreshData = () => {
    const db = loadDb();
    setData({
      cases: db.cases,
      subjects: db.subjects,
      preventionLogs: db.preventionLogs || [],
    });
  };

  // 검색 필터링된 대상자 목록
  const filteredSubjects = data.subjects.filter(s =>
    (s.name || '').includes(searchTerm) || (s.militaryId || '').includes(searchTerm) || (s.affiliation || '').includes(searchTerm)
  );

  // 검색어 입력 시 첫 매칭 인물 자동 선택 (검색어 비우면 선택 해제)
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (value.trim()) {
      const match = data.subjects.find(s =>
        (s.name || '').includes(value) || (s.militaryId || '').includes(value) || (s.affiliation || '').includes(value)
      );
      if (match) {
        setSelectedSubjectId(match.id);
      } else {
        setSelectedSubjectId('');
      }
    } else {
      setSelectedSubjectId('');
    }
  };

  const selectedSubject = data.subjects.find(s => s.id === selectedSubjectId) || null;

  // 선택된 인물 관련 사건들
  const subjectCases = selectedSubject ? data.cases.filter(c => c.subjectId === selectedSubject.id) : [];
  const relatedCases = selectedSubject ? data.cases.filter(c => c.relatedPersons?.includes(selectedSubject.id)) : [];
  
  // 선택된 인물의 예방감찰 활동 기록
  const subjectPreventionLogs = selectedSubject ? data.preventionLogs.filter(o => o.subjectId === selectedSubject.id) : [];

  // 최근 예방관리 등급 판정
  const latestRisk = subjectPreventionLogs.length > 0 ? subjectPreventionLogs[0].riskLevel : '정상';

  // 조직도 부서 그룹 추출
  const deptGroups = ['전체', ...Array.from(new Set(data.subjects.map(s => s.departmentGroup || s.affiliation)))];

  // 조직도 모달 내 인원 필터링
  const orgFilteredSubjects = data.subjects.filter(s => {
    const matchDept = selectedDeptGroup === '전체' || (s.departmentGroup || s.affiliation) === selectedDeptGroup;
    const matchSearch = (s.name || '').includes(orgSearchTerm) || (s.militaryId || '').includes(orgSearchTerm) || (s.affiliation || '').includes(orgSearchTerm);
    return matchDept && matchSearch;
  });

  return (
    <div>
      <div className="page-header" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>방첩취약인물(대상자별 관찰결과)</h1>
          <p className="page-description" style={{ margin: 0, marginTop: '0.25rem' }}>
            방첩취약인물(가·나·다급)을 등록·관리하고, 조직도 및 검색을 통해 대상자별 관찰결과와 이력을 통합 조회합니다.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowVulnForm(!showVulnForm)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          {showVulnForm ? <X size={17} /> : <Plus size={17} />}
          {showVulnForm ? '등록창 닫기' : '방첩취약인물 대상자 등록'}
        </button>
      </div>

      {/* 방첩취약인물 대상자 등록 인라인 카드 */}
      {showVulnForm && (
        <form
          onSubmit={handleAddVulnPerson}
          className="card"
          style={{
            marginBottom: '1.25rem',
            padding: '1.25rem 1.5rem',
            border: '1px solid rgba(59, 130, 246, 0.35)',
            background: '#ffffff',
          }}
        >
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <ShieldAlert size={18} /> 방첩취약인물 대상자 등록
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '1rem', alignItems: 'start' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  대상자 (성명·계급·소속) *
                </label>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ margin: 0, flex: 1, height: '40px' }}
                    placeholder="조직도 선택 또는 직접 입력"
                    value={vulnPersonName}
                    onChange={e => {
                      setVulnPersonName(e.target.value);
                      setVulnSubjectId('');
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setShowVulnOrgPicker(!showVulnOrgPicker)}
                    style={{ padding: '0 0.75rem', height: '40px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                  >
                    {showVulnOrgPicker ? '닫기' : '조직도 선택'}
                  </button>
                </div>

                {showVulnOrgPicker && (
                  <div style={{
                    maxHeight: '145px',
                    overflowY: 'auto',
                    border: '1px solid #cbd5e1',
                    borderRadius: '0.5rem',
                    background: '#f8fafc',
                    padding: '0.45rem',
                    marginTop: '0.45rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.28rem',
                  }}>
                    {data.subjects.map(sub => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setVulnSubjectId(sub.id);
                          setVulnPersonName(`${sub.name} ${sub.rank} (${sub.affiliation})`);
                          setShowVulnOrgPicker(false);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '0.38rem 0.6rem',
                          borderRadius: '0.35rem',
                          border: '1px solid #e2e8f0',
                          background: '#ffffff',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          color: '#0f172a',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span><strong>{sub.name}</strong> ({sub.rank})</span>
                        <span style={{ color: '#64748b', fontSize: '0.74rem' }}>{sub.affiliation}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  관리 구분 (가·나·다급) *
                </label>
                <div style={{ display: 'flex', gap: '0.45rem', height: '40px' }}>
                  {(['가급', '나급', '다급'] as const).map(g => {
                    const st = GRADE_STYLE[g];
                    const selected = vulnGrade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setVulnGrade(g)}
                        style={{
                          flex: 1,
                          height: '40px',
                          borderRadius: '0.45rem',
                          border: `2px solid ${selected ? st.color : '#cbd5e1'}`,
                          background: selected ? st.bg : '#ffffff',
                          color: selected ? st.color : '#475569',
                          fontWeight: 'bold',
                          fontSize: '0.86rem',
                          cursor: 'pointer',
                        }}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.3rem' }}>
                세부 내용 (관찰결과 및 취약 사유) *
              </label>
              <textarea
                rows={4}
                className="form-input"
                style={{ margin: 0, resize: 'vertical', lineHeight: 1.5 }}
                placeholder="방첩 취약 사유, 특이 동향, 관찰 결과 및 중점 관리 사항을 구체적으로 입력하세요."
                value={vulnDetail}
                onChange={e => setVulnDetail(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setShowVulnForm(false)}>
                취소
              </button>
              <button type="submit" className="btn btn-primary">
                등록 완료
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 컴팩트한 대상자 검색 바 & 조직도 선택 (요약 리스트 상단 배치) */}
      <div className="card" style={{ marginBottom: '1rem', padding: '0.55rem 0.85rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', position: 'relative' }}>
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '0.45rem',
            padding: '0.1rem 0.7rem',
            position: 'relative',
          }}>
            <Search size={16} color="var(--primary)" />
            <input
              type="text"
              placeholder="대상자 조회 (이름, 군번/순번, 소속 부서 검색)..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              style={{
                flex: 1,
                padding: '0.42rem 0',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-main)',
                fontSize: '0.85rem',
                outline: 'none',
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedSubjectId('');
                }}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
              >
                <X size={14} />
              </button>
            )}

            {/* 검색어 입력 시 드롭다운 결과 */}
            {searchTerm.trim() && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '0.5rem',
                boxShadow: '0 12px 30px rgba(0,0,0,0.12)',
                zIndex: 50,
                marginTop: '0.35rem',
                maxHeight: '200px',
                overflowY: 'auto',
              }}>
                {filteredSubjects.length === 0 ? (
                  <div style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center' }}>
                    일치하는 대상자가 없습니다.
                  </div>
                ) : (
                  filteredSubjects.map(sub => (
                    <div
                      key={sub.id}
                      onClick={() => {
                        setSelectedSubjectId(sub.id);
                        setSearchTerm('');
                      }}
                      style={{
                        padding: '0.55rem 0.85rem',
                        borderBottom: '1px solid #f1f5f9',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.84rem',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f1f5f9')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div>
                        <strong style={{ color: 'var(--text-main)' }}>{sub.name}</strong>{' '}
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>({sub.rank} · {sub.affiliation})</span>
                      </div>
                      <span style={{ fontSize: '0.76rem', color: 'var(--primary)' }}>{sub.militaryId}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* 조직도 팝업 열기 버튼 */}
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setIsOrgModalOpen(true)}
            style={{
              padding: '0.45rem 0.85rem',
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              whiteSpace: 'nowrap',
            }}
          >
            <Network size={15} />
            조직도 선택
          </button>
        </div>
      </div>

      {/* 등록된 방첩취약인물 요약 리스트 */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '0.9rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', background: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={18} color="var(--danger)" />
            <h2 style={{ margin: 0, fontSize: '0.98rem', color: '#0f172a' }}>방첩취약인물 등록 현황 (요약)</h2>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              총 <strong>{vulnList.filter(v => vulnGradeFilter === '전체' || v.grade === vulnGradeFilter).length}</strong>명
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            {(['전체', '가급', '나급', '다급'] as const).map(g => (
              <button
                key={g}
                type="button"
                onClick={() => setVulnGradeFilter(g)}
                style={{
                  padding: '0.25rem 0.65rem',
                  borderRadius: '999px',
                  border: `1px solid ${vulnGradeFilter === g ? 'var(--primary)' : '#cbd5e1'}`,
                  background: vulnGradeFilter === g ? 'var(--primary)' : '#ffffff',
                  color: vulnGradeFilter === g ? '#ffffff' : '#475569',
                  fontSize: '0.76rem',
                  fontWeight: vulnGradeFilter === g ? 'bold' : 'normal',
                  cursor: 'pointer',
                }}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                <th style={{ padding: '0.7rem 0.65rem', textAlign: 'center', width: '48px', whiteSpace: 'nowrap' }}>순번</th>
                <th style={{ padding: '0.7rem 0.75rem', textAlign: 'center', width: '85px', whiteSpace: 'nowrap' }}>관리 구분</th>
                <th style={{ padding: '0.7rem 0.75rem', width: '210px', whiteSpace: 'nowrap' }}>대상자</th>
                <th style={{ padding: '0.7rem 0.75rem', whiteSpace: 'nowrap' }}>세부 내용 요약</th>
                <th style={{ padding: '0.7rem 0.75rem', width: '105px', whiteSpace: 'nowrap' }}>등록일</th>
                <th style={{ padding: '0.7rem 0.6rem', textAlign: 'center', width: '90px', whiteSpace: 'nowrap' }}>관리</th>
              </tr>
            </thead>
            <tbody>
              {vulnList.filter(v => vulnGradeFilter === '전체' || v.grade === vulnGradeFilter).length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                    등록된 방첩취약인물이 없습니다. 우측 상단의 <strong>방첩취약인물 대상자 등록</strong> 단추로 등록해 주세요.
                  </td>
                </tr>
              ) : (
                vulnList
                  .filter(v => vulnGradeFilter === '전체' || v.grade === vulnGradeFilter)
                  .map((item, idx) => {
                    const st = GRADE_STYLE[item.grade];
                    return (
                      <tr
                        key={item.id}
                        onClick={() => {
                          if (item.subjectId) {
                            setSelectedSubjectId(item.subjectId);
                          }
                        }}
                        style={{ borderBottom: '1px solid #e2e8f0', cursor: item.subjectId ? 'pointer' : 'default' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      >
                        <td style={{ padding: '0.7rem 0.65rem', textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                        <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <span style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: '999px',
                            fontWeight: 'bold',
                            fontSize: '0.76rem',
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                          }}>
                            {item.grade}
                          </span>
                        </td>
                        <td style={{ padding: '0.7rem 0.75rem', fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {item.personName}
                        </td>
                        <td style={{ padding: '0.7rem 0.75rem', color: '#334155', maxWidth: '380px' }} title={item.detail}>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.detail}
                          </div>
                        </td>
                        <td style={{ padding: '0.7rem 0.75rem', color: '#64748b', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {item.registeredDate}
                        </td>
                        <td style={{ padding: '0.7rem 0.6rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={e => {
                              e.stopPropagation();
                              handleDeleteVulnPerson(item);
                            }}
                            style={{ padding: '0.22rem 0.45rem', color: 'var(--danger)', borderColor: 'rgba(220, 38, 38, 0.35)', display: 'inline-flex', alignItems: 'center' }}
                            title="삭제"
                          >
                            <Trash2 size={13} />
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

      {/* 대상자 상세 프로파일 화면 (검색 또는 선택 시에만 표시) */}
      {selectedSubject && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* 상단: 인물 기본 신상 & 예방관리 바로가기 카드 */}
          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{
                width: '64px',
                height: '64px',
                background: 'rgba(59, 130, 246, 0.12)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
              }}>
                <User size={36} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: '700', margin: 0 }}>{selectedSubject.name}</h2>
                  <span style={{
                    fontSize: '0.8rem',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '0.35rem',
                    background: 'rgba(255, 255, 255, 0.08)',
                    color: 'var(--text-main)',
                  }}>
                    {selectedSubject.rank}
                  </span>
                  <span style={{
                    fontSize: '0.8rem',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    fontWeight: 'bold',
                    background: RISK_CONFIG[latestRisk]?.bg || 'rgba(16, 185, 129, 0.15)',
                    color: RISK_CONFIG[latestRisk]?.color || 'var(--success)',
                  }}>
                    예방관리: {latestRisk}
                  </span>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0 }}>
                  군번/사번: <strong style={{ color: 'var(--text-main)' }}>{selectedSubject.militaryId}</strong> │ 
                  소속: <strong style={{ color: 'var(--text-main)' }}>{selectedSubject.departmentGroup || ''} {selectedSubject.affiliation}</strong>
                </p>
              </div>
            </div>

            {/* 예방감찰 메뉴 연계 바로가기 버튼 및 미니 지표 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1.25rem', background: '#f8fafc', padding: '0.75rem 1.25rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>연루 감찰사건</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{subjectCases.length}건</div>
                </div>
                <div style={{ borderLeft: '1px solid rgba(255, 255, 255, 0.1)', paddingLeft: '1.25rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>예방활동 기록</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#10b981' }}>{subjectPreventionLogs.length}건</div>
                </div>
              </div>

              <button
                className="btn btn-outline"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.75rem 1rem',
                  fontSize: '0.85rem',
                  color: '#10b981',
                  borderColor: 'rgba(16, 185, 129, 0.3)',
                }}
                onClick={() => navigate('/prevention')}
              >
                <ShieldCheck size={16} />
                예방 감찰
                <ExternalLink size={14} />
              </button>

              <button
                className="btn btn-primary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.75rem 1rem',
                  fontSize: '0.85rem',
                  whiteSpace: 'nowrap',
                }}
                onClick={() => navigate(`/register?subjectId=${selectedSubject.id}`)}
              >
                <FileText size={16} />
                이 대상자로 조사사건 등록
              </button>
            </div>
          </div>

          {/* 중앙: 2단 분할 - [예방감찰 최근 요약] & [감찰/처분 이력] */}
          <div className="grid-2" style={{ gridTemplateColumns: '1.1fr 1fr', alignItems: 'start' }}>

            {/* [좌측]: 예방감찰 최근 요약 안내 (상세 및 등록은 예방 감찰 메뉴로 이관) */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.05rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981' }}>
                  <ShieldCheck size={20} /> 예방감찰 최근 활동 요약
                </h3>
                <button
                  className="btn btn-outline"
                  style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                  onClick={() => navigate('/prevention')}
                >
                  전체 내역 보기
                </button>
              </div>

              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                예방감찰 활동 기록 등록 및 전수 관리는 신설된 <strong>[예방 감찰]</strong> 메뉴에서 총괄 진행됩니다.
              </p>

              {subjectPreventionLogs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}>
                  <ShieldCheck size={28} color="#10b981" style={{ margin: '0 auto 0.5rem', opacity: 0.7 }} />
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>등록된 예방감찰 기록이 없습니다.</p>
                  <button
                    className="btn btn-primary"
                    style={{ marginTop: '0.75rem', padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                    onClick={() => navigate('/prevention')}
                  >
                    예방 감찰에서 활동 등록
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {subjectPreventionLogs.slice(0, 3).map(act => {
                    const riskStyle = RISK_CONFIG[act.riskLevel] || RISK_CONFIG['정상'];
                    return (
                      <div
                        key={act.id}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderLeft: `4px solid ${riskStyle.color}`,
                          borderRadius: '0.5rem',
                          padding: '0.85rem',
                          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 'bold',
                            padding: '0.15rem 0.45rem',
                            borderRadius: '999px',
                            background: riskStyle.bg,
                            color: riskStyle.color,
                          }}>
                            {act.riskLevel}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{act.date}</span>
                        </div>
                        <p style={{ fontSize: '0.85rem', margin: 0, color: 'var(--text-main)', lineHeight: 1.5, fontWeight: '500' }}>
                          {act.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* [우측]: 과거 처분완료 이력 & 현재 연루 사건 & 참고인 내역 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* 과거 징계 및 처분 이력 */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--warning)' }}>
                  <History size={18} /> 과거 징계 및 처분 이력
                </h3>
                {subjectCases.filter(c => c.status === 'ARCHIVED').length > 0 ? (
                  subjectCases.filter(c => c.status === 'ARCHIVED').map(c => (
                    <div
                      key={c.id}
                      style={{
                        padding: '0.85rem',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '0.5rem',
                        marginBottom: '0.6rem',
                        fontSize: '0.88rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <strong style={{ color: 'var(--text-main)' }}>{c.incidentDate.substring(0, 4)}년</strong>
                        <span className="badge ARCHIVED" style={{ padding: '0.15rem 0.5rem', fontSize: '0.72rem' }}>
                          처분완료
                        </span>
                      </div>
                      <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{c.violationType}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 'bold' }}>
                        최종 처분: {c.finalDisposition || '처분 확정'}
                      </div>
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, padding: '0.85rem', textAlign: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}>
                    과거 징계 및 처분 이력이 없습니다.
                  </p>
                )}
              </div>

              {/* 현재 주 혐의 연루 (진행 중인 사건) */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)' }}>
                  <ShieldAlert size={18} /> 현재 주 혐의 연루 (진행 중)
                </h3>
                {subjectCases.filter(c => c.status !== 'ARCHIVED').length > 0 ? (
                  subjectCases.filter(c => c.status !== 'ARCHIVED').map(c => (
                    <div
                      key={c.id}
                      onClick={() => navigate(`/cases/${c.id}`)}
                      style={{
                        padding: '0.85rem',
                        background: 'rgba(239, 68, 68, 0.08)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        borderRadius: '0.5rem',
                        marginBottom: '0.6rem',
                        fontSize: '0.88rem',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <strong style={{ color: 'var(--text-main)' }}>{c.caseNumber}</strong>
                        <span className={`badge ${c.status}`} style={{ padding: '0.15rem 0.5rem', fontSize: '0.72rem' }}>
                          {CASE_STATUS_LABELS[c.status] || c.status}
                        </span>
                      </div>
                      <div style={{ color: 'var(--danger)', fontWeight: '600' }}>{c.violationType}</div>
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, padding: '0.85rem', textAlign: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}>
                    현재 진행 중인 혐의 사건이 없습니다.
                  </p>
                )}
              </div>

              {/* 참고인 등 연관 감찰 내역 */}
              <div className="card">
                <h3 style={{ fontSize: '1rem', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
                  <LinkIcon size={18} /> 참고인 등 연관 감찰 내역
                </h3>
                {relatedCases.length > 0 ? (
                  relatedCases.map(c => (
                    <div
                      key={c.id}
                      onClick={() => navigate(`/cases/${c.id}`)}
                      style={{
                        padding: '0.85rem',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '0.5rem',
                        marginBottom: '0.6rem',
                        fontSize: '0.88rem',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontWeight: '600', marginBottom: '0.2rem', color: 'var(--text-main)' }}>{c.caseNumber}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        사건 주요 참고인으로 등재되어 조사 협조 내역이 있습니다.
                      </div>
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, padding: '0.85rem', textAlign: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}>
                    참고인으로 등재된 타 사건 기록이 없습니다.
                  </p>
                )}
              </div>

            </div>

          </div>

        </div>
      )}

      {/* ======================= 조직도 팝업 모달 ======================= */}
      {isOrgModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '850px',
            maxHeight: '85vh',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '1rem',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}>
            {/* 모달 상단 헤더 */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#ffffff',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Network size={22} color="var(--primary)" />
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>조직도 기반 대상자 선택</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOrgModalOpen(false)}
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

            {/* 모달 본문 */}
            <div style={{ display: 'flex', flex: 1, minHeight: '400px', overflow: 'hidden' }}>
              
              {/* 좌측: 부서/기관 목록 */}
              <div style={{
                width: '260px',
                borderRight: '1px solid #e2e8f0',
                background: '#f8fafc',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                overflowY: 'auto',
              }}>
                <div style={{ fontSize: '0.75rem', color: '#475569', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  소속 기관 / 부서 그룹
                </div>
                {deptGroups.map(dept => {
                  const isSelected = selectedDeptGroup === dept;
                  const count = dept === '전체'
                    ? data.subjects.length
                    : data.subjects.filter(s => (s.departmentGroup || s.affiliation) === dept).length;

                  return (
                    <button
                      type="button"
                      key={dept}
                      onClick={() => setSelectedDeptGroup(dept)}
                      style={{
                        padding: '0.6rem 0.85rem',
                        borderRadius: '0.4rem',
                        border: 'none',
                        background: isSelected ? '#eff6ff' : 'transparent',
                        color: isSelected ? 'var(--primary)' : '#334155',
                        cursor: 'pointer',
                        textAlign: 'left',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.85rem',
                        fontWeight: isSelected ? '700' : '500',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Building2 size={15} style={{ opacity: isSelected ? 1 : 0.6 }} />
                        {dept}
                      </span>
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '0.1rem 0.45rem',
                        borderRadius: '999px',
                        background: isSelected ? '#dbeafe' : '#e2e8f0',
                        color: isSelected ? '#1e40af' : '#475569',
                        fontWeight: '600',
                      }}>
                        {count}명
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 우측: 해당 부서 인원 목록 */}
              <div style={{ flex: 1, padding: '1.25rem', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="성명, 군번, 세부 부서 검색..."
                    value={orgSearchTerm}
                    onChange={(e) => setOrgSearchTerm(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '0.55rem 0.85rem',
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '0.4rem',
                      color: '#0f172a',
                      fontSize: '0.85rem',
                    }}
                  />
                  {orgSearchTerm && (
                    <button
                      type="button"
                      onClick={() => setOrgSearchTerm('')}
                      className="btn btn-outline"
                      style={{ padding: '0.5rem 0.8rem', fontSize: '0.8rem' }}
                    >
                      지우기
                    </button>
                  )}
                </div>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {orgFilteredSubjects.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b', fontSize: '0.9rem' }}>
                      선택된 부서에 인원이 없거나 검색 조건과 일치하지 않습니다.
                    </div>
                  ) : (
                    orgFilteredSubjects.map(sub => (
                      <div
                        key={sub.id}
                        onClick={() => {
                          setSelectedSubjectId(sub.id);
                          setIsOrgModalOpen(false);
                        }}
                        style={{
                          padding: '0.85rem 1rem',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '0.5rem',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.borderColor = 'var(--primary)';
                          e.currentTarget.style.background = '#eff6ff';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.borderColor = '#e2e8f0';
                          e.currentTarget.style.background = '#f8fafc';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: '#e2e8f0',
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 'bold',
                            fontSize: '0.85rem',
                          }}>
                            {sub.name.slice(0, 1)}
                          </span>
                          <div>
                            <div style={{ fontWeight: '600', color: '#0f172a' }}>
                              {sub.name} <span style={{ fontSize: '0.8rem', color: '#475569' }}>({sub.rank})</span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                              {sub.affiliation} · {sub.militaryId}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', fontSize: '0.82rem', fontWeight: '600' }}>
                          선택하기 <ChevronRight size={14} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* 모달 하단 닫기 바 */}
            <div style={{
              padding: '0.85rem 1.5rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#1a1c23',
              display: 'flex',
              justifyContent: 'flex-end',
            }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setIsOrgModalOpen(false)}
                style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
              >
                닫기
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
