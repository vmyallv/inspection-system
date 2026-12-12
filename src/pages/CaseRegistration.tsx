import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { addCaseAndSubject, loadDb } from '../mockDb';
import type { Subject, InspectionType } from '../mockDb';
import {
  FolderPlus,
  User,
  ShieldAlert,
  PlusCircle,
  Trash2,
  Network,
  Search,
  X,
  Building2,
  ChevronRight,
  Check,
  Briefcase,
  Users,
  Info,
  Paperclip
} from 'lucide-react';

const VIOLATION_TYPES = [
  '직무태만 및 직무유기', '직권남용', '비밀엄수 위반', '청렴의무 위반 (금품·향응 수수 등)',
  '품위유지 위반 (성비위)', '품위유지 위반 (음주운전)', '품위유지 위반 (폭행 등)',
  '복종의무 위반 (지시불이행 등)', '직장이탈 금지 위반', '영리업무 및 겸직 금지 위반',
  '정치운동 금지 위반', '공금 횡령·유용 및 회계 부정', '기타 (국가공무원법 및 징계령 위반)'
];
const INTAKE_ROUTES = ['내부감찰', '외부이첩', '민원', '진정', '정기감찰', '기획감찰'];

interface TargetPersonItem {
  name: string;
  rank: string;
  militaryId: string;
  affiliation: string;
}

export default function CaseRegistration() {
  const navigate = useNavigate();
  const location = useLocation();
  const [existingSubjects, setExistingSubjects] = useState<Subject[]>([]);
  
  // 1. 감찰 구분 ('대인감찰' vs '직무감찰')
  const [inspectionType, setInspectionType] = useState<InspectionType>('대인감찰');

  // 직무감찰 전용 상태
  const [hasTargetPersons, setHasTargetPersons] = useState(false); // 대상자 유무 (기본값: 대상자 없음)
  const [targetDepartment, setTargetDepartment] = useState(''); // 대상 기관/부서
  const [targetTask, setTargetTask] = useState(''); // 점검 업무/사업 분야
  const [taskTargets, setTaskTargets] = useState<TargetPersonItem[]>([]); // 직무감찰 복수 대상자

  // 대인감찰 주 피조사자 인적사항
  const [militaryId, setMilitaryId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [rank, setRank] = useState('');
  
  // 빠른 검색 및 조직도 모달 상태
  const [searchPersonTerm, setSearchPersonTerm] = useState('');
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
  const [selectedDeptGroup, setSelectedDeptGroup] = useState<string>('전체');
  const [orgSearchTerm, setOrgSearchTerm] = useState('');
  // 조직도 모달 열 때 호출 주체 ('PRIMARY' vs 'TASK_TARGET')
  const [orgModalTargetType, setOrgModalTargetType] = useState<'PRIMARY' | 'TASK_TARGET'>('PRIMARY');

  // 참고인 목록
  const [references, setReferences] = useState<Omit<Subject, 'id'>[]>([]);

  // 사건 인지 정보
  const [intakeRoute, setIntakeRoute] = useState(INTAKE_ROUTES[0]);
  const [deptCode, setDeptCode] = useState('인사');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedViolations, setSelectedViolations] = useState<string[]>([VIOLATION_TYPES[0]]);
  const [summary, setSummary] = useState('');
  const [attachments, setAttachments] = useState<{ id: string; name: string; size: string; dataUrl?: string }[]>([]);

  const toggleViolation = (type: string) => {
    if (selectedViolations.includes(type)) {
      if (selectedViolations.length === 1) {
        alert('최소 1개 이상의 비위 유형을 선택해야 합니다.');
        return;
      }
      setSelectedViolations(selectedViolations.filter(t => t !== type));
    } else {
      setSelectedViolations([...selectedViolations, type]);
    }
  };

  useEffect(() => {
    const db = loadDb();
    setExistingSubjects(db.subjects);
    const params = new URLSearchParams(location.search);
    const targetSubId = params.get('subjectId');
    if (targetSubId) {
      const targetSub = db.subjects.find(s => s.id === targetSubId);
      if (targetSub) {
        setInspectionType('대인감찰');
        setSubjectName(targetSub.name);
        setMilitaryId(targetSub.militaryId);
        setAffiliation(targetSub.affiliation);
        setRank(targetSub.rank);
        setDeptCode(targetSub.affiliation.substring(0, 2) || '감찰');
      }
    }
  }, [location.search]);

  const currentYear = new Date().getFullYear();
  const effectiveDeptCode = inspectionType === '직무감찰'
    ? (targetDepartment.substring(0, 2) || '직무')
    : deptCode;
  const casePrefix = `${currentYear}-${inspectionType}-`;
  const nextSeq = String((loadDb().cases.filter(c => (c.caseNumber || '').startsWith(casePrefix)).length) + 1).padStart(3, '0');
  const simulatedCaseNum = `${casePrefix}${nextSeq}`;

  // 인물 선택 핸들러
  const handleSelectPerson = (sub: Subject) => {
    if (inspectionType === '대인감찰' || orgModalTargetType === 'PRIMARY') {
      setSubjectName(sub.name);
      setMilitaryId(sub.militaryId);
      setAffiliation(sub.affiliation);
      setRank(sub.rank);
      setDeptCode(sub.affiliation.substring(0, 2) || '감찰');
    } else {
      // 직무감찰 복수 대상자 추가
      const exists = taskTargets.some(t => t.militaryId === sub.militaryId && t.name === sub.name);
      if (!exists) {
        setTaskTargets([...taskTargets, {
          name: sub.name,
          rank: sub.rank,
          militaryId: sub.militaryId,
          affiliation: sub.affiliation
        }]);
      }
    }
    setIsOrgModalOpen(false);
    setSearchPersonTerm('');
  };

  // 직무감찰 직접 대상자 추가
  const addTaskTargetManual = () => {
    setTaskTargets([...taskTargets, { name: '', rank: '', militaryId: '', affiliation: targetDepartment || '' }]);
  };

  const updateTaskTarget = (index: number, field: keyof TargetPersonItem, value: string) => {
    const updated = [...taskTargets];
    updated[index][field] = value;
    setTaskTargets(updated);
  };

  const removeTaskTarget = (index: number) => {
    setTaskTargets(taskTargets.filter((_, i) => i !== index));
  };

  // 실시간 검색어 일치 인물 목록
  const searchResults = searchPersonTerm.trim()
    ? existingSubjects.filter(s =>
        (s.name || '').includes(searchPersonTerm) ||
        (s.militaryId || '').includes(searchPersonTerm) ||
        (s.affiliation || '').includes(searchPersonTerm)
      )
    : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!summary) {
      alert('비위사실 요지 및 인지 경위를 입력해주세요.');
      return;
    }

    if (inspectionType === '대인감찰') {
      if (!subjectName || !militaryId || !affiliation) {
        alert('대인감찰의 경우 조사 대상자(성명, 군번, 소속)를 반드시 입력해야 합니다.');
        return;
      }

      const newCase = addCaseAndSubject(
        { militaryId, name: subjectName, affiliation, rank, type: 'PRIMARY' },
        references,
        {
          caseNumber: simulatedCaseNum,
          intakeRoute,
          inspectionType: '대인감찰',
          hasTargetPersons: true,
          targetPersonNames: `${subjectName}(${rank} · ${affiliation})`,
          departmentCode: deptCode,
          investigatorId: 'A01',
          violationType: selectedViolations.join(', '),
          incidentDate,
          summary,
          attachments: attachments.length > 0 ? attachments : undefined,
        }
      );

      alert('대인감찰 사건이 성공적으로 등록되었습니다. 1단계(조사 계획) 수립 화면으로 이동합니다.');
      navigate(`/cases/${newCase.id}`);
    } else {
      // 직무감찰
      if (!targetDepartment) {
        alert('직무감찰 대상 기관 또는 부서명을 입력해주세요.');
        return;
      }

      let primarySubject: Omit<Subject, 'id'> | null = null;
      let additionalSubjects: Omit<Subject, 'id'>[] = [];
      let targetNamesSummary = '대상자 없음 (기관/업무 중심 직무감찰)';

      if (hasTargetPersons && taskTargets.length > 0) {
        const validTargets = taskTargets.filter(t => t.name.trim() !== '');
        if (validTargets.length > 0) {
          primarySubject = {
            militaryId: validTargets[0].militaryId || '미입력',
            name: validTargets[0].name,
            affiliation: validTargets[0].affiliation || targetDepartment,
            rank: validTargets[0].rank || '직무관련자',
            type: 'PRIMARY'
          };
          additionalSubjects = validTargets.slice(1).map(t => ({
            militaryId: t.militaryId || '미입력',
            name: t.name,
            affiliation: t.affiliation || targetDepartment,
            rank: t.rank || '직무관련자',
            type: 'PRIMARY'
          }));
          targetNamesSummary = validTargets.map(t => `${t.name}(${t.rank || '직급'})`).join(', ');
        }
      }

      const newCase = addCaseAndSubject(
        primarySubject,
        references,
        {
          caseNumber: simulatedCaseNum,
          intakeRoute,
          inspectionType: '직무감찰',
          hasTargetPersons,
          targetDepartment,
          targetTask,
          targetPersonNames: targetNamesSummary,
          departmentCode: effectiveDeptCode,
          investigatorId: 'A01',
          violationType: selectedViolations.join(', '),
          incidentDate,
          summary,
          attachments: attachments.length > 0 ? attachments : undefined,
        },
        additionalSubjects
      );

      alert('직무감찰 사건이 성공적으로 등록되었습니다. 1단계(조사 계획) 수립 화면으로 이동합니다.');
      navigate(`/cases/${newCase.id}`);
    }
  };

  const addRef = () => setReferences([...references, { militaryId: '', name: '', affiliation: '', rank: '', type: 'REFERENCE' }]);
  const updateRef = (index: number, field: string, value: string) => {
    const newRefs = [...references];
    (newRefs[index] as any)[field] = value;
    setReferences(newRefs);
  };
  const removeRef = (index: number) => setReferences(references.filter((_, i) => i !== index));

  // 조직도 부서 그룹 추출
  const deptGroups = ['전체', ...Array.from(new Set(existingSubjects.map(s => s.departmentGroup || s.affiliation)))];

  // 조직도 모달 필터링
  const orgFilteredSubjects = existingSubjects.filter(s => {
    const matchDept = selectedDeptGroup === '전체' || (s.departmentGroup || s.affiliation) === selectedDeptGroup;
    const matchSearch = (s.name || '').includes(orgSearchTerm) || (s.militaryId || '').includes(orgSearchTerm) || (s.affiliation || '').includes(orgSearchTerm);
    return matchDept && matchSearch;
  });

  return (
    <div>
      <div className="page-header" style={{ marginBottom: '1.25rem' }}>
        <h1 className="page-title">신규 사건 등록</h1>
        <p className="page-description">
          감찰 유형(대인감찰 또는 직무감찰)을 선택하고, 대상 기관 및 관련자 인적사항과 비위 인지 사실을 등록하여 1단계(조사 계획) 수립으로 연계합니다.
        </p>
      </div>

      {/* ===================== 감찰 유형 선택 탭 바 ===================== */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}>
        {/* 대인감찰 카드 */}
        <div
          onClick={() => setInspectionType('대인감찰')}
          style={{
            padding: '1.15rem 1.25rem',
            borderRadius: '0.75rem',
            border: inspectionType === '대인감찰' ? '2px solid var(--primary)' : '1px solid #cbd5e1',
            background: inspectionType === '대인감찰' ? '#eff6ff' : '#ffffff',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: inspectionType === '대인감찰' ? '0 4px 12px rgba(59, 130, 246, 0.12)' : 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <User size={22} color={inspectionType === '대인감찰' ? 'var(--primary)' : '#475569'} />
              <strong style={{ fontSize: '1.1rem', color: inspectionType === '대인감찰' ? 'var(--primary)' : '#0f172a' }}>
                대인감찰 (개인 비위 조사)
              </strong>
            </div>
            {inspectionType === '대인감찰' && (
              <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem', borderRadius: '999px', background: 'var(--primary)', color: '#ffffff', fontWeight: 'bold' }}>
                선택됨
              </span>
            )}
          </div>
          <p style={{ margin: 0, fontSize: '0.83rem', color: '#475569', lineHeight: 1.4 }}>
            특정 공직자·군인 개인의 비위 혐의, 비위 제보 및 규정 위반 사건을 개별 피조사자 중심으로 조사합니다. (대상자 1명 필수 지정)
          </p>
        </div>

        {/* 직무감찰 카드 */}
        <div
          onClick={() => setInspectionType('직무감찰')}
          style={{
            padding: '1.15rem 1.25rem',
            borderRadius: '0.75rem',
            border: inspectionType === '직무감찰' ? '2px solid #8b5cf6' : '1px solid #cbd5e1',
            background: inspectionType === '직무감찰' ? '#f5f3ff' : '#ffffff',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: inspectionType === '직무감찰' ? '0 4px 12px rgba(139, 92, 246, 0.12)' : 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Briefcase size={22} color={inspectionType === '직무감찰' ? '#8b5cf6' : '#475569'} />
              <strong style={{ fontSize: '1.1rem', color: inspectionType === '직무감찰' ? '#8b5cf6' : '#0f172a' }}>
                직무감찰 (기관·부서 업무 실태 점검)
              </strong>
            </div>
            {inspectionType === '직무감찰' && (
              <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem', borderRadius: '999px', background: '#8b5cf6', color: '#ffffff', fontWeight: 'bold' }}>
                선택됨
              </span>
            )}
          </div>
          <p style={{ margin: 0, fontSize: '0.83rem', color: '#475569', lineHeight: 1.4 }}>
            기관·부서 단위의 행정 업무 집행, 사업·예산 운용 실태 및 기강 점검을 수행합니다. (대상자가 없거나 복수 인원 등록 가능)
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid-2" style={{ alignItems: 'start' }}>
        
        {/* ===================== 좌측: 감찰 대상 정보 영역 ===================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* A. 대인감찰일 경우의 대상자 폼 */}
          {inspectionType === '대인감찰' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', margin: 0 }}>
                  <User size={20}/> 조사 대상자(피조사자) 인적사항
                </h2>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setOrgModalTargetType('PRIMARY');
                    setIsOrgModalOpen(true);
                  }}
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <Network size={16} color="var(--primary)" />
                  조직도에서 선택
                </button>
              </div>

              {/* 빠른 검색 */}
              <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0.5rem',
                  padding: '0.5rem 0.85rem',
                }}>
                  <Search size={16} color="var(--primary)" />
                  <input
                    type="text"
                    placeholder="등록된 인원 검색(이름, 군번/순번 입력 시 자동 채우기)..."
                    value={searchPersonTerm}
                    onChange={e => setSearchPersonTerm(e.target.value)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-main)',
                      outline: 'none',
                      flex: 1,
                      fontSize: '0.88rem',
                    }}
                  />
                  {searchPersonTerm && (
                    <button type="button" onClick={() => setSearchPersonTerm('')} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                      <X size={16} />
                    </button>
                  )}
                </div>

                {searchResults.length > 0 && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '0.5rem',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                    zIndex: 20,
                    marginTop: '0.25rem',
                    maxHeight: '200px',
                    overflowY: 'auto',
                  }}>
                    {searchResults.map(sub => (
                      <div
                        key={sub.id}
                        onClick={() => handleSelectPerson(sub)}
                        style={{
                          padding: '0.65rem 0.85rem',
                          borderBottom: '1px solid #f1f5f9',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.88rem',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#f1f5f9')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div>
                          <strong style={{ color: 'var(--text-main)' }}>{sub.name}</strong> <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({sub.rank} · {sub.affiliation})</span>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub.militaryId}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 인적사항 입력 필드 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>성명 *</label>
                  <input type="text" className="form-input" value={subjectName} onChange={e => setSubjectName(e.target.value)} placeholder="예: 홍길동" required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>군번/순번 *</label>
                    <input type="text" className="form-input" value={militaryId} onChange={e => setMilitaryId(e.target.value)} placeholder="예: 2015-12345" required />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>직급/계급 *</label>
                    <input type="text" className="form-input" value={rank} onChange={e => setRank(e.target.value)} placeholder="예: 대위, 사무관" required />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>대상 기관/소속 부서 *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={affiliation}
                    onChange={e => {
                      setAffiliation(e.target.value);
                      setDeptCode(e.target.value.substring(0, 2) || '감찰');
                    }}
                    placeholder="예: 인사과, 작전사령부"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* B. 직무감찰일 경우의 대상 기관 및 관련자 폼 */}
          {inspectionType === '직무감찰' && (
            <div className="card">
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#8b5cf6', margin: 0 }}>
                  <Briefcase size={20}/> 직무감찰 대상 기관 및 업무 범위
                </h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: '#475569' }}>
                  직무감찰을 실시할 대상 기관·부서와 점검 분야를 지정합니다.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.25rem' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>대상 기관 / 부서명 *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={targetDepartment}
                    onChange={e => {
                      setTargetDepartment(e.target.value);
                      setDeptCode(e.target.value.substring(0, 2) || '직무');
                    }}
                    placeholder="예: 군수사령부 보급관리처, 정보사령부 기획부"
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>점검 대상 직무 / 사업 / 분야</label>
                  <input
                    type="text"
                    className="form-input"
                    value={targetTask}
                    onChange={e => setTargetTask(e.target.value)}
                    placeholder="예: 전투물자 조달 및 비축 관리 실태, 시설 공사 용역 발주 집행"
                  />
                </div>
              </div>

              {/* 직무감찰 대상자 유무 선택 라디오 */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '0.6rem',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#0f172a', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Users size={16} color="#8b5cf6" /> 관련자(대상자) 지정 여부
                </div>
                <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem', fontWeight: !hasTargetPersons ? 'bold' : 'normal', color: !hasTargetPersons ? '#8b5cf6' : '#475569' }}>
                    <input
                      type="radio"
                      name="hasTargetPersons"
                      checked={!hasTargetPersons}
                      onChange={() => setHasTargetPersons(false)}
                    />
                    대상자 없음 (부서·기관·업무 대상 직무감찰)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.88rem', fontWeight: hasTargetPersons ? 'bold' : 'normal', color: hasTargetPersons ? '#8b5cf6' : '#475569' }}>
                    <input
                      type="radio"
                      name="hasTargetPersons"
                      checked={hasTargetPersons}
                      onChange={() => setHasTargetPersons(true)}
                    />
                    관련자 지정 (1명 이상 복수 인원 가능)
                  </label>
                </div>
              </div>

              {/* 대상자 없음 안내문 */}
              {!hasTargetPersons && (
                <div style={{
                  padding: '0.85rem',
                  background: '#f1f5f9',
                  borderRadius: '0.5rem',
                  border: '1px dashed #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  fontSize: '0.82rem',
                  color: '#475569'
                }}>
                  <Info size={18} color="#64748b" style={{ flexShrink: 0 }} />
                  <div>
                    특정 개인에 국한되지 않고 기관·부서 업무 전반을 대상으로 감사하므로 <strong>개인 대상자 인적사항을 입력하지 않고 사건을 등록합니다.</strong>
                  </div>
                </div>
              )}

              {/* 대상자 지정 모드: 복수 대상자 관리 */}
              {hasTargetPersons && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>
                      직무감찰 관련 대상자 명단 ({taskTargets.length}명)
                    </label>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                        onClick={() => {
                          setOrgModalTargetType('TASK_TARGET');
                          setIsOrgModalOpen(true);
                        }}
                      >
                        <Network size={14} /> 조직도 추가
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                        onClick={addTaskTargetManual}
                      >
                        <PlusCircle size={14} /> 직접 추가
                      </button>
                    </div>
                  </div>

                  {taskTargets.length === 0 ? (
                    <div style={{
                      padding: '1.25rem',
                      textAlign: 'center',
                      background: '#f8fafc',
                      borderRadius: '0.5rem',
                      border: '1px dashed #cbd5e1',
                      color: '#64748b',
                      fontSize: '0.83rem'
                    }}>
                      등록된 관련 대상자가 없습니다. 상단 '조직도 추가' 또는 '직접 추가' 버튼을 눌러 대상자를 등록하세요.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {taskTargets.map((tgt, i) => (
                        <div
                          key={i}
                          style={{
                            padding: '0.75rem 0.85rem',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: '0.5rem',
                            display: 'flex',
                            gap: '0.5rem',
                            alignItems: 'center',
                            flexWrap: 'wrap'
                          }}
                        >
                          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#8b5cf6', width: '22px' }}>
                            #{i + 1}
                          </span>
                          <input
                            placeholder="성명 *"
                            className="form-input"
                            style={{ flex: 1, minWidth: '85px', margin: 0, padding: '0.45rem' }}
                            value={tgt.name}
                            onChange={e => updateTaskTarget(i, 'name', e.target.value)}
                            required
                          />
                          <input
                            placeholder="직급/계급"
                            className="form-input"
                            style={{ flex: 1, minWidth: '85px', margin: 0, padding: '0.45rem' }}
                            value={tgt.rank}
                            onChange={e => updateTaskTarget(i, 'rank', e.target.value)}
                          />
                          <input
                            placeholder="군번/순번"
                            className="form-input"
                            style={{ flex: 1.2, minWidth: '95px', margin: 0, padding: '0.45rem' }}
                            value={tgt.militaryId}
                            onChange={e => updateTaskTarget(i, 'militaryId', e.target.value)}
                          />
                          <input
                            placeholder="소속/부서"
                            className="form-input"
                            style={{ flex: 1.2, minWidth: '95px', margin: 0, padding: '0.45rem' }}
                            value={tgt.affiliation}
                            onChange={e => updateTaskTarget(i, 'affiliation', e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn"
                            style={{ background: 'var(--danger)', color: 'white', padding: '0.45rem 0.6rem' }}
                            onClick={() => removeTaskTarget(i)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 참고인 및 부가 관련자 추가 */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 className="card-title" style={{ margin: 0, color: 'var(--text-muted)', fontSize: '1rem' }}>참고인 및 부가 관련자 추가</h2>
              <button type="button" className="btn btn-outline" style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }} onClick={addRef}>
                <PlusCircle size={15}/> 추가
              </button>
            </div>
            {references.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>등록된 참고인이 없습니다. 필요시 추가 버튼을 누르세요.</p>
            ) : (
              references.map((r, i) => (
                <div key={i} style={{ padding: '0.85rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.5rem', marginBottom: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input placeholder="군번/순번" className="form-input" style={{ flex: 1, minWidth: '90px', margin: 0 }} value={r.militaryId} onChange={e=>updateRef(i, 'militaryId', e.target.value)} />
                  <input placeholder="성명" className="form-input" style={{ flex: 1, minWidth: '90px', margin: 0 }} value={r.name} onChange={e=>updateRef(i, 'name', e.target.value)} />
                  <input placeholder="소속/직급" className="form-input" style={{ flex: 1.2, minWidth: '100px', margin: 0 }} value={r.affiliation} onChange={e=>updateRef(i, 'affiliation', e.target.value)} />
                  <button type="button" className="btn" style={{ background: 'var(--danger)', color: 'white', padding: '0.5rem' }} onClick={()=>removeRef(i)}><Trash2 size={16}/></button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ===================== 우측: 사건 인지 보고서 ===================== */}
        <div className="card">
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--warning)', marginBottom: '1.25rem' }}>
            <ShieldAlert size={20}/> 인지 보고서 작성
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>인지 경로</label>
                <select className="form-input" value={intakeRoute} onChange={e => setIntakeRoute(e.target.value)} style={{ margin: 0 }}>
                  {INTAKE_ROUTES.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>사건번호 (자동채번)</label>
                <input type="text" className="form-input" value={simulatedCaseNum} readOnly style={{ color: 'var(--primary)', fontWeight: 'bold', margin: 0 }} />
              </div>
            </div>
            
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>발생 / 인지 일자 *</label>
              <input type="date" className="form-input" value={incidentDate} onChange={e => setIncidentDate(e.target.value)} required style={{ margin: 0 }} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                  비위 유형 (복수 선택 가능) * : <strong style={{ color: 'var(--primary)' }}>{selectedViolations.length}개 선택됨</strong>
                </label>
              </div>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.45rem',
                padding: '0.85rem',
                background: '#ffffff',
                borderRadius: '0.5rem',
                border: '1px solid #cbd5e1',
                maxHeight: '180px',
                overflowY: 'auto'
              }}>
                {VIOLATION_TYPES.map(vt => {
                  const isChecked = selectedViolations.includes(vt);
                  return (
                    <button
                      type="button"
                      key={vt}
                      onClick={() => toggleViolation(vt)}
                      style={{
                        padding: '0.4rem 0.75rem',
                        borderRadius: '0.35rem',
                        border: `1px solid ${isChecked ? 'var(--primary)' : '#cbd5e1'}`,
                        background: isChecked ? '#eff6ff' : '#f8fafc',
                        color: isChecked ? '#1d4ed8' : '#334155',
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontWeight: isChecked ? '700' : '500',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {isChecked && <Check size={13} />}
                      {vt}
                    </button>
                  );
                })}
              </div>
            </div>
            
            <div>
              <label style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>
                {inspectionType === '직무감찰' ? '직무감찰 착수 배경 및 점검 쟁점 *' : '비위사실 요지 및 인지 경위 *'}
              </label>
              <textarea
                className="form-input"
                style={{ minHeight: '140px', resize: 'vertical', lineHeight: 1.5, margin: 0 }}
                value={summary}
                onChange={e => setSummary(e.target.value)}
                placeholder={inspectionType === '직무감찰'
                  ? "직무감찰 실시 배경, 중점 점검 쟁점, 취약 분야 및 점검 대상을 구체적으로 기술하세요. 이 내용은 1단계 '조사 계획'으로 자동 연동됩니다."
                  : "제보 내용, 포착 경위, 혐의 비위사실을 구체적으로 기술하세요. 이 내용은 다음 단계인 '조사 계획'으로 자동 연동됩니다."}
                required
              />
            </div>

            {/* 첨부 파일 등록 영역 */}
            <div style={{
              background: '#f8fafc',
              border: '1px dashed #93c5fd',
              borderRadius: '0.5rem',
              padding: '0.9rem 1rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Paperclip size={15} color="var(--primary)" /> 관련 첨부파일 등록 (선택 · 다중 첨부 가능)
                </label>
                <input
                  type="file"
                  id="case-reg-attachments"
                  multiple
                  style={{ display: 'none' }}
                  onChange={e => {
                    const files = e.target.files;
                    if (!files || files.length === 0) return;
                    Array.from(files).forEach(file => {
                      const sizeStr = file.size < 1024 * 1024
                        ? `${Math.max(1, Math.round(file.size / 1024))}KB`
                        : `${(file.size / (1024 * 1024)).toFixed(1)}MB`;
                      const reader = new FileReader();
                      reader.onload = () => {
                        setAttachments(prev => [
                          ...prev,
                          {
                            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            name: file.name,
                            size: sizeStr,
                            dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
                          },
                        ]);
                      };
                      reader.readAsDataURL(file);
                    });
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => document.getElementById('case-reg-attachments')?.click()}
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: '#ffffff' }}
                >
                  <Paperclip size={14} /> 파일 선택...
                </button>
              </div>
              {attachments.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  제보서, 공문, 참고 자료 등 사건 관련 첨부파일을 여러 개 등록할 수 있습니다.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.5rem' }}>
                  {attachments.map(att => (
                    <div
                      key={att.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.45rem 0.7rem',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '0.4rem',
                        fontSize: '0.82rem',
                      }}
                    >
                      <span style={{ color: '#0f172a', fontWeight: 500 }}>
                        {att.name} <span style={{ color: '#64748b', fontSize: '0.76rem' }}>({att.size})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setAttachments(prev => prev.filter(item => item.id !== att.id))}
                        style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', display: 'flex' }}
                        title="첨부파일 제거"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', justifyContent: 'center', padding: '0.9rem', fontSize: '0.95rem' }}>
              <FolderPlus size={18} /> {inspectionType} 사건 등록 및 1단계(조사 계획) 수립 연계
            </button>
          </div>
        </div>

      </form>

      {/* ======================= 조직도 팝업 모달 ======================= */}
      {isOrgModalOpen && (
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
            maxWidth: '850px',
            maxHeight: '85vh',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '1rem',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Network size={22} color="var(--primary)" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 'bold', color: '#0f172a' }}>
                  {orgModalTargetType === 'PRIMARY' ? '조직도에서 조사 대상자 선택' : '조직도에서 직무감찰 관련 대상자 추가'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOrgModalOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* 모달 검색 바 */}
            <div style={{ padding: '1rem 1.5rem', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: '#ffffff',
                padding: '0.5rem 0.85rem',
                borderRadius: '0.5rem',
                border: '1px solid #cbd5e1',
              }}>
                <Search size={16} color="var(--primary)" />
                <input
                  type="text"
                  placeholder="조직도 내 인원 성명, 사번, 부서 검색..."
                  value={orgSearchTerm}
                  onChange={e => setOrgSearchTerm(e.target.value)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#0f172a',
                    fontSize: '0.9rem',
                    flex: 1,
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* 모달 바디: 좌측 부서 트리 + 우측 소속 인원 리스트 */}
            <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', flex: 1, overflow: 'hidden' }}>
              
              {/* 좌측 부서 목록 */}
              <div style={{
                borderRight: '1px solid #e2e8f0',
                background: '#f8fafc',
                overflowY: 'auto',
                padding: '0.75rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
              }}>
                <div style={{ fontSize: '0.75rem', color: '#475569', padding: '0.5rem', fontWeight: 'bold' }}>
                  소속 기관 및 부서 목록
                </div>
                {deptGroups.map(dept => {
                  const isSelected = selectedDeptGroup === dept;
                  const count = dept === '전체'
                    ? existingSubjects.length
                    : existingSubjects.filter(s => (s.departmentGroup || s.affiliation) === dept).length;

                  return (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setSelectedDeptGroup(dept)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '0.5rem',
                        border: 'none',
                        background: isSelected ? '#eff6ff' : 'transparent',
                        color: isSelected ? 'var(--primary)' : '#334155',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: '0.85rem',
                        fontWeight: isSelected ? '700' : '500',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Building2 size={16} color={isSelected ? 'var(--primary)' : '#64748b'} />
                        <span>{dept}</span>
                      </div>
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

              {/* 우측 인원 목록 */}
              <div style={{ padding: '1.25rem', overflowY: 'auto', background: '#ffffff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#334155' }}>
                    [{selectedDeptGroup}] 소속 인원 ({orgFilteredSubjects.length}명)
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    인원을 선택하면 사건 등록 폼에 인적사항이 자동 반영됩니다.
                  </span>
                </div>

                {orgFilteredSubjects.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                    해당 부서에 소속된 인원이 없습니다.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.65rem' }}>
                    {orgFilteredSubjects.map(sub => {
                      const isCurrent = (inspectionType === '대인감찰' || orgModalTargetType === 'PRIMARY')
                        ? (subjectName === sub.name && militaryId === sub.militaryId)
                        : taskTargets.some(t => t.name === sub.name && t.militaryId === sub.militaryId);

                      return (
                        <div
                          key={sub.id}
                          onClick={() => handleSelectPerson(sub)}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.85rem 1.15rem',
                            background: isCurrent ? '#eff6ff' : '#f8fafc',
                            border: isCurrent ? '1px solid #3b82f6' : '1px solid #e2e8f0',
                            borderRadius: '0.6rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '50%',
                              background: '#e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: isCurrent ? 'var(--primary)' : '#64748b',
                            }}>
                              <User size={20} />
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
                                <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>{sub.name}</strong>
                                <span style={{
                                  fontSize: '0.75rem',
                                  padding: '0.1rem 0.4rem',
                                  borderRadius: '0.25rem',
                                  background: '#e2e8f0',
                                  color: '#334155',
                                  fontWeight: '600',
                                }}>
                                  {sub.rank}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                                {sub.departmentGroup || ''} {sub.affiliation} │ 군번/순번: {sub.militaryId}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <button
                              type="button"
                              className={isCurrent ? 'btn btn-primary' : 'btn btn-outline'}
                              style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                            >
                              {isCurrent ? <Check size={14} /> : null}
                              {isCurrent ? '선택됨' : '선택'}
                            </button>
                            <ChevronRight size={16} color="#64748b" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      )}
    </div>
  );
}
