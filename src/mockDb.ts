export type CaseStatus = 'INTAKE' | 'PRELIMINARY' | 'MAIN' | 'REPORTING' | 'DISPOSITION' | 'ARCHIVED';

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  INTAKE: '접수·등록',
  PRELIMINARY: '1단계(조사 계획)',
  MAIN: '2단계(본조사)',
  REPORTING: '3단계(조사 결과)',
  DISPOSITION: '처분심의',
  ARCHIVED: '종결 확정',
};

export interface Subject {
  id: string;
  militaryId: string;
  name: string;
  affiliation: string;
  departmentGroup?: string; // 소속 기관/처/본부
  rank: string;
  type: 'PRIMARY' | 'REFERENCE'; // 주혐의자 vs 참고인
}

export interface PreventionActivityLog {
  id: string;
  subjectId: string;
  date: string;
  category?: string;
  riskLevel: '정상' | '관심' | '주의' | '중점관리';
  inspector: string;
  content: string; // 예방감찰 내용
  followUpAction?: string;
}

// 공무원 징계기준 (공무원 징계령 시행규칙 별표 1 기반)
export interface DisciplinaryStandardItem {
  category: string; // 비위 유형군 (성실의무, 청렴의무 등)
  subItem: string; // 세부 비위 항목
  description: string;
  scales: {
    severity: '고의' | '중과실' | '경과실' | '경미';
    standardPenalty: string; // 법정 권고 양정
  }[];
}

export const CIVIL_SERVICE_DISCIPLINARY_STANDARDS: DisciplinaryStandardItem[] = [
  {
    category: '성실의무 위반',
    subItem: '직무태만 및 직무유기',
    description: '담당 직무에 대한 정당한 이유 없는 지연, 해태, 누락 또는 직무 방임 행위',
    scales: [
      { severity: '고의', standardPenalty: '파면' },
      { severity: '중과실', standardPenalty: '해임~강등' },
      { severity: '경과실', standardPenalty: '정직~감봉' },
      { severity: '경미', standardPenalty: '견책' },
    ],
  },
  {
    category: '성실의무 위반',
    subItem: '공금 횡령·유용 및 회계 부정',
    description: '공공 예산, 사업비, 부서 운영비 등 공금의 횡령, 사적 유용, 허위 집행',
    scales: [
      { severity: '고의', standardPenalty: '파면' },
      { severity: '중과실', standardPenalty: '해임' },
      { severity: '경과실', standardPenalty: '강등~정직' },
      { severity: '경미', standardPenalty: '감봉' },
    ],
  },
  {
    category: '청렴의무 위반',
    subItem: '금품·향응 수수 등',
    description: '직무 관련자 또는 직무 관련 공무원으로부터 금전, 물품, 식사·향응, 편의 수수 (징계부가금 1~5배 부과 대상)',
    scales: [
      { severity: '고의', standardPenalty: '파면' },
      { severity: '중과실', standardPenalty: '해임~강등' },
      { severity: '경과실', standardPenalty: '정직~감봉' },
      { severity: '경미', standardPenalty: '견책' },
    ],
  },
  {
    category: '비밀엄수의무 위반',
    subItem: '군사·직무상 비밀 누설 및 보안 위반',
    description: '비공개 정보, 군사 기밀, 개인정보의 외부 유출, 보안 지침 위반 및 방치',
    scales: [
      { severity: '고의', standardPenalty: '파면' },
      { severity: '중과실', standardPenalty: '해임~강등' },
      { severity: '경과실', standardPenalty: '정직~감봉' },
      { severity: '경미', standardPenalty: '견책' },
    ],
  },
  {
    category: '품위유지의무 위반',
    subItem: '음주운전',
    description: '도로교통법상 혈중알코올농도 기준 음주 상태 운전 및 측정 거부, 보고 누락',
    scales: [
      { severity: '고의', standardPenalty: '해임' },
      { severity: '중과실', standardPenalty: '강등~정직' },
      { severity: '경과실', standardPenalty: '감봉' },
      { severity: '경미', standardPenalty: '견책' },
    ],
  },
  {
    category: '품위유지의무 위반',
    subItem: '성비위 (성폭력·성희롱 등)',
    description: '위계 또는 직무상 권한을 남용한 성적 언동, 성희롱, 성폭력 (무관용 원칙)',
    scales: [
      { severity: '고의', standardPenalty: '파면' },
      { severity: '중과실', standardPenalty: '파면~해임' },
      { severity: '경과실', standardPenalty: '강등~정직' },
      { severity: '경미', standardPenalty: '감봉' },
    ],
  },
  {
    category: '품위유지의무 위반',
    subItem: '갑질 및 직장 내 괴롭힘',
    description: '하급자 또는 부하직원에 대한 부당한 사적 지시, 폭언, 모욕 및 가혹행위',
    scales: [
      { severity: '고의', standardPenalty: '파면~해임' },
      { severity: '중과실', standardPenalty: '강등~정직' },
      { severity: '경과실', standardPenalty: '감봉' },
      { severity: '경미', standardPenalty: '견책' },
    ],
  },
  {
    category: '영리업무 및 겸직금지 위반',
    subItem: '영리업무 종사 및 무단 겸직',
    description: '소속 기관장의 사전 허가 없는 사기업 임원 겸직, 영리 사업 영위 또는 대가성 자문',
    scales: [
      { severity: '고의', standardPenalty: '해임~강등' },
      { severity: '중과실', standardPenalty: '정직' },
      { severity: '경과실', standardPenalty: '감봉' },
      { severity: '경미', standardPenalty: '견책' },
    ],
  },
  {
    category: '복종의무 위반',
    subItem: '직권남용 및 지시 불응',
    description: '법령상 직무 권한의 남용 또는 정당한 직무상 명령·지시의 불이행',
    scales: [
      { severity: '고의', standardPenalty: '파면~해임' },
      { severity: '중과실', standardPenalty: '강등~정직' },
      { severity: '경과실', standardPenalty: '감봉' },
      { severity: '경미', standardPenalty: '견책' },
    ],
  },
];

// 징계 처분 기록 인터페이스
export interface DisciplinaryRecord {
  id: string;
  caseId?: string; // 연동 사건 ID
  caseNumber?: string; // 사건번호
  subjectId: string; // 대상자 ID
  standardCategory: string; // 공무원 징계기준 비위군
  standardSubItem: string; // 세부 비위 항목
  severity: '고의' | '중과실' | '경과실' | '경미'; // 비위 정도
  recommendedPenalty: string; // 법정 권고 양정
  finalPenalty: string; // 최종 결정 징계처분
  penaltyType: 'HEAVY' | 'LIGHT' | 'WARNING'; // 중징계/경징계/경고
  penaltyAmount?: number; // 징계부가금(원)
  penaltyMultiplier?: number; // 징계부가금 배수
  decisionDate: string; // 의결일자
  committeeName: string; // 의결 징계위원회
  reasonSummary: string; // 징계 사유 요지
  appealStatus?: 'NONE' | 'REQUESTED' | 'RESOLVED';
}

export interface PrelimPlan {
  purpose: string;
  target: string;
  period: string;
  expected: string;
  personnel: string;
  approved?: boolean;
  orderDocument?: string; // 조사 명령서 첨부 파일
}

export interface PrelimLog { id: string; date: string; content: string; }
export interface Summons { id: string; personName: string; date: string; noShowCount: number; status: 'SCHEDULED'|'ATTENDED'|'MISSED'; }
export interface Interrogation { id: string; type: string; date: string; attendees: string; content: string; }
export interface Evidence { id: string; evNumber: string; type: string; summary: string; submitter: string; date: string; hash: string; }
export interface SeizedItem { id: string; name: string; location: string; date: string; returned: boolean; }
export interface Committee { date: string; attendees: string; minutes: string; decision: string; }
export interface AuditLog { id: string; caseId: string; action: string; user: string; timestamp: string; }

export type InspectionType = '대인감찰' | '직무감찰';

export interface MainInvestigationRecord {
  id: string;
  role: 'SUBJECT' | 'REFERENCE'; // 대상자 조사 | 참고인 조사
  personName: string;
  method: '소환조사' | '문답서조사';
  date: string;
  qnaFileName?: string;
  qnaFileUrl?: string;
  evidenceList: { id: string; name: string; fileName?: string; fileUrl?: string }[];
}

export interface Case {
  id: string;
  caseNumber: string;
  relatedCaseNumber?: string; // 처분 등록 시 입력한 연계 사건번호
  attachments?: { id: string; name: string; size: string; dataUrl?: string }[]; // 사건 등록 시 첨부파일
  mainInvestigations?: MainInvestigationRecord[];
  intakeRoute: string;
  inspectionType?: InspectionType; // '대인감찰' | '직무감찰' (기본: '대인감찰')
  hasTargetPersons?: boolean; // 직무감찰 시 대상자 지정 여부 (false면 대상자 없음)
  targetDepartment?: string; // 직무감찰 대상 기관/부서
  targetTask?: string; // 직무감찰 대상 업무/사업/분야
  targetPersonNames?: string; // 직무감찰 시 관련자 직접 입력 명단 또는 요약
  subjectId: string; // 주 대상자 ID (대상자가 없을 때는 '' 가능)
  subjectIds?: string[]; // 복수 대상자 ID 목록
  relatedPersons?: string[];
  investigatorId: string;
  violationType: string;
  incidentDate: string;
  status: CaseStatus;
  summary: string;
  departmentCode: string;
  
  preliminaryPlan?: PrelimPlan;
  preliminaryLogs: PrelimLog[];
  
  summons: Summons[];
  interrogations: Interrogation[];
  evidence: Evidence[];
  seizedItems: SeizedItem[];
  
  reportDraft?: string;
  investigatorOpinion?: string;
  recommendedDisposition?: string; // 3단계 조사관 처분 의견 선택값
  committee?: Committee;
  
  finalDisposition?: string;
  penaltyAmount?: number;
  dispositionDate?: string;
  dispositionFiles?: { id: string; name: string; size: string; dataUrl?: string }[];
  ethicsCommitteeCount?: number;
  appealDeadline?: string;
  appealStatus?: 'NONE' | 'REQUESTED' | 'RESOLVED';
  appealRequestDate?: string;
  appealReason?: string;
  appealResult?: string;
  appealResultDate?: string;
  
  // 최종 결재
  finalApprovalStatus?: 'DRAFT' | 'PENDING' | 'APPROVED';
  finalApproverName?: string;
  finalApprovalDate?: string;
  finalApprovalComment?: string;
}

const initialSubjects: Subject[] = [
  { id: '1', militaryId: '2015-12345', name: '홍길동', affiliation: '인사과', departmentGroup: '인사처', rank: '대위', type: 'PRIMARY' },
  { id: '2', militaryId: '2008-54321', name: '김철수', affiliation: '작전과', departmentGroup: '작전사령부', rank: '중령', type: 'PRIMARY' },
  { id: '3', militaryId: '2012-98765', name: '박민수', affiliation: '군수과', departmentGroup: '군수사령부', rank: '소령', type: 'PRIMARY' },
  { id: '4', militaryId: '2018-11223', name: '이영희', affiliation: '정보과', departmentGroup: '정보사령부', rank: '대위', type: 'PRIMARY' },
  { id: '5', militaryId: '2019-33445', name: '정다은', affiliation: '감찰과', departmentGroup: '감찰본부', rank: '사무관(5급)', type: 'PRIMARY' },
  { id: '6', militaryId: '2010-77889', name: '최재혁', affiliation: '재정원', departmentGroup: '재정관리단', rank: '준위', type: 'PRIMARY' },
  { id: '7', militaryId: '2021-99881', name: '강호성', affiliation: '시설대', departmentGroup: '시설지원단', rank: '군무주사(6급)', type: 'PRIMARY' },
  { id: '8', militaryId: '2014-44556', name: '윤지훈', affiliation: '통신대', departmentGroup: '통신지원단', rank: '상사', type: 'PRIMARY' },
];

const initialCases: Case[] = [
  {
    id: '1', caseNumber: '2026-직무감찰-001', intakeRoute: '내부감찰', departmentCode: '인사',
    subjectId: '1', relatedPersons: ['4'], investigatorId: 'A01', violationType: '직무태만 및 직무유기', incidentDate: '2026-09-01',
    status: 'INTAKE', summary: '민원 처리 고의 지연 및 인사 청탁 의혹에 따른 직무유기 혐의',
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '2', caseNumber: '2024-직무감찰-018', intakeRoute: '민원', departmentCode: '인사',
    subjectId: '1', investigatorId: 'A03', violationType: '품위유지 위반 (음주운전)', incidentDate: '2024-05-12',
    status: 'ARCHIVED', summary: '휴일 음주운전 단속 적발 및 보고 지연',
    finalDisposition: '경징계(견책)', dispositionDate: '2024-07-20',
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '3', caseNumber: '2026-직무감찰-002', intakeRoute: '외부이첩', departmentCode: '작전',
    subjectId: '2', relatedPersons: ['8'], investigatorId: 'A02', violationType: '직권남용', incidentDate: '2026-08-15',
    status: 'MAIN', summary: '하급자에 대한 사적 노무 동원 및 훈련 평가 부당 개입',
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '4', caseNumber: '2023-직무감찰-007', intakeRoute: '내부감찰', departmentCode: '작전',
    subjectId: '2', investigatorId: 'A01', violationType: '비밀엄수 위반', incidentDate: '2023-11-04',
    status: 'ARCHIVED', summary: '작전 회의 비공개 자료 외부 유출 의혹',
    finalDisposition: '경고/주의', dispositionDate: '2023-12-28',
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '5', caseNumber: '2026-직무감찰-003', intakeRoute: '진정', departmentCode: '군수',
    subjectId: '3', relatedPersons: ['7'], investigatorId: 'A04', violationType: '청렴의무 위반 (금품·향응 수수 등)', incidentDate: '2026-09-10',
    status: 'PRELIMINARY', summary: '물품 납품 업체로부터 부적절한 식사 및 명절 선물 수수 의혹 제보',
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '6', caseNumber: '2026-직무감찰-004', intakeRoute: '내부감찰', departmentCode: '재정',
    subjectId: '6', investigatorId: 'A02', violationType: '공금 횡령 및 회계 부정', incidentDate: '2026-07-20',
    status: 'REPORTING', summary: '부서 운영비 및 특수활동비 허위 영수증 처리 정황 포착',
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '7', caseNumber: '2025-직무감찰-022', intakeRoute: '외부이첩', departmentCode: '시설',
    subjectId: '7', relatedPersons: ['3'], investigatorId: 'A03', violationType: '영리업무 및 겸직 금지 위반', incidentDate: '2025-08-30',
    status: 'ARCHIVED', summary: '가족 명의 건설하도급 업체 실질 경영 및 관급공사 수주 의혹',
    finalDisposition: '중징계(정직 3월)', dispositionDate: '2025-11-15', penaltyAmount: 5000000,
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '8', caseNumber: '2026-직무감찰-015', intakeRoute: '내부감찰', departmentCode: '재정',
    subjectId: '6', investigatorId: 'A02', violationType: '청렴의무 위반 (금품·향응 수수 등)', incidentDate: '2026-02-14',
    status: 'ARCHIVED', summary: '거래업체 명절 선물 및 상품권 부당 수수 건',
    finalDisposition: '중징계(해임)', dispositionDate: '2026-05-20', penaltyAmount: 12000000,
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '9', caseNumber: '2026-직무감찰-011', intakeRoute: '진정', departmentCode: '군수',
    subjectId: '3', investigatorId: 'A04', violationType: '직무태만 및 직무유기', incidentDate: '2026-04-10',
    status: 'ARCHIVED', summary: '군수 물자 정기 재고조사 고의 누락 및 허위 보고',
    finalDisposition: '경징계(감봉 2월)', dispositionDate: '2026-06-30', penaltyAmount: 0,
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '10', caseNumber: '2024-직무감찰-014', intakeRoute: '내부감찰', departmentCode: '정보',
    subjectId: '4', investigatorId: 'A01', violationType: '비밀엄수 위반', incidentDate: '2024-09-05',
    status: 'ARCHIVED', summary: '군사 2급 비밀 취급 인가자 보안 수칙 위반 및 보관 불철',
    finalDisposition: '중징계(정직 1월)', dispositionDate: '2024-11-20', penaltyAmount: 0,
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '11', caseNumber: '2025-직무감찰-003', intakeRoute: '민원', departmentCode: '통신', inspectionType: '대인감찰',
    subjectId: '8', investigatorId: 'A03', violationType: '성실의무 위반', incidentDate: '2025-02-18',
    status: 'ARCHIVED', summary: '통신 장비 유지보수 용역 검수 소홀 및 결재 누락',
    finalDisposition: '경징계(견책)', dispositionDate: '2025-04-12', penaltyAmount: 0,
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '12', caseNumber: '2026-직무감찰-005', intakeRoute: '정기감찰', departmentCode: '군수',
    inspectionType: '직무감찰', hasTargetPersons: false, targetDepartment: '군수사령부 보급관리처', targetTask: '전투물자 조달 및 비축 관리 실태',
    targetPersonNames: '대상자 없음 (부서 및 업무 중심 직무감찰)',
    subjectId: '', relatedPersons: [], investigatorId: 'A02', violationType: '직무태만 및 직무유기', incidentDate: '2026-10-12',
    status: 'MAIN', summary: '군수 보급물자 정기 재고조사 누락 및 비축물자 관리 소홀 실태 점검',
    preliminaryPlan: {
      purpose: '전투물자 조달 및 비축 실태 전수 점검',
      target: '군수사령부 보급관리처 및 예하 보급창 업무 전반',
      period: '2026-10-15 ~ 2026-11-10',
      expected: '재고 실사 및 전산 장부 대조를 통한 규정 위반 여부 확인',
      personnel: '주무조사관 이감찰, 조사관 박직무',
      approved: true
    },
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
  {
    id: '13', caseNumber: '2026-기획감찰-시설-002', intakeRoute: '기획감찰', departmentCode: '시설',
    inspectionType: '직무감찰', hasTargetPersons: true, targetDepartment: '시설지원단 공사과', targetTask: '군 관사 리모델링 공사 집행 실태',
    targetPersonNames: '강호성(군무주사), 윤지훈(상사)',
    subjectId: '7', subjectIds: ['7', '8'], relatedPersons: ['6'], investigatorId: 'A01', violationType: '공금 횡령·유용 및 회계 부정', incidentDate: '2026-09-20',
    status: 'PRELIMINARY', summary: '관사 공사 시공 업체 부당 선정 및 공사비 부풀리기 의혹 실태 직무감찰',
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: []
  },
];

// 초기 징계 처분 기록 데이터 (사건 처분현황과 100% 연동)
const initialDisciplinaryRecords: DisciplinaryRecord[] = [
  {
    id: 'disc-8',
    caseId: '8',
    caseNumber: '2026-내부감찰-재정-015',
    subjectId: '6',
    standardCategory: '청렴의무 위반',
    standardSubItem: '금품·향응 수수 등',
    severity: '중과실',
    recommendedPenalty: '해임~강등',
    finalPenalty: '중징계(해임)',
    penaltyType: 'HEAVY',
    penaltyAmount: 12000000,
    penaltyMultiplier: 2,
    decisionDate: '2026-05-20',
    committeeName: '중앙징계위원회',
    reasonSummary: '직무 관련 거래업체로부터 명절 상품권 및 골프 접대 수수 (2배 징계부가금 의결)',
    appealStatus: 'RESOLVED',
  },
  {
    id: 'disc-9',
    caseId: '9',
    caseNumber: '2026-진정-군수-011',
    subjectId: '3',
    standardCategory: '성실의무 위반',
    standardSubItem: '직무태만 및 직무유기',
    severity: '경과실',
    recommendedPenalty: '정직~감봉',
    finalPenalty: '경징계(감봉 2월)',
    penaltyType: 'LIGHT',
    penaltyAmount: 0,
    decisionDate: '2026-06-30',
    committeeName: '보통징계위원회',
    reasonSummary: '군수물자 정기 재고실사 미실시 및 전산 등록 해태로 관리 차질 초래',
  },
  {
    id: 'disc-7',
    caseId: '7',
    caseNumber: '2025-외부이첩-시설-022',
    subjectId: '7',
    standardCategory: '영리업무 및 겸직금지 위반',
    standardSubItem: '영리업무 종사 및 무단 겸직',
    severity: '중과실',
    recommendedPenalty: '정직',
    finalPenalty: '중징계(정직 3월)',
    penaltyType: 'HEAVY',
    penaltyAmount: 5000000,
    penaltyMultiplier: 1,
    decisionDate: '2025-11-15',
    committeeName: '보통징계위원회',
    reasonSummary: '가족 명의 하도급 공사업체 실질적 지배 및 관급 계약 부당 관여',
  },
  {
    id: 'disc-10',
    caseId: '10',
    caseNumber: '2024-내부감찰-정보-014',
    subjectId: '4',
    standardCategory: '비밀엄수의무 위반',
    standardSubItem: '군사·직무상 비밀 누설 및 보안 위반',
    severity: '경과실',
    recommendedPenalty: '정직~감봉',
    finalPenalty: '중징계(정직 1월)',
    penaltyType: 'HEAVY',
    penaltyAmount: 0,
    decisionDate: '2024-11-20',
    committeeName: '보통징계위원회',
    reasonSummary: '인가되지 않은 개인 휴대용 저장매체에 2급 비밀자료 복사 및 보관',
    appealStatus: 'REQUESTED',
  },
  {
    id: 'disc-2',
    caseId: '2',
    caseNumber: '2024-민원-인사-018',
    subjectId: '1',
    standardCategory: '품위유지의무 위반',
    standardSubItem: '음주운전',
    severity: '경미',
    recommendedPenalty: '견책',
    finalPenalty: '경징계(견책)',
    penaltyType: 'LIGHT',
    penaltyAmount: 0,
    decisionDate: '2024-07-20',
    committeeName: '보통징계위원회',
    reasonSummary: '휴일 음주운전 단속 적발(혈중알코올농도 면허정지 수치 초범)',
  },
  {
    id: 'disc-11',
    caseId: '11',
    caseNumber: '2025-민원-통신-003',
    subjectId: '8',
    standardCategory: '성실의무 위반',
    standardSubItem: '직무태만 및 직무유기',
    severity: '경미',
    recommendedPenalty: '견책',
    finalPenalty: '경징계(견책)',
    penaltyType: 'LIGHT',
    penaltyAmount: 0,
    decisionDate: '2025-04-12',
    committeeName: '보통징계위원회',
    reasonSummary: '통신 용역 검수 업무 태만으로 하자 발생 사실 미인지',
  },
  {
    id: 'disc-4',
    caseId: '4',
    caseNumber: '2023-내부감찰-작전-007',
    subjectId: '2',
    standardCategory: '비밀엄수의무 위반',
    standardSubItem: '군사·직무상 비밀 누설 및 보안 위반',
    severity: '경미',
    recommendedPenalty: '견책',
    finalPenalty: '경고/주의',
    penaltyType: 'WARNING',
    penaltyAmount: 0,
    decisionDate: '2023-12-28',
    committeeName: '징계심의위원회',
    reasonSummary: '회의 자료 보관 소홀로 인한 경미한 보안 주의 촉구 처분',
  },
];

const initialPreventionLogs: PreventionActivityLog[] = [
  {
    id: 'act-1',
    subjectId: '1',
    date: '2026-09-10',
    category: '청렴 면담·상담',
    riskLevel: '관심',
    inspector: '김감찰관',
    content: '인사 부서 갈등 및 민원 지연 관련 1차 고충 면담 진행. 업무 과중 및 부서 내 소통 애로사항 청취.',
    followUpAction: '2주 후 업무 개선 상태 재확인 면담 예정'
  },
  {
    id: 'act-2',
    subjectId: '1',
    date: '2026-09-22',
    category: '제보·단서 확인',
    riskLevel: '주의',
    inspector: '이조사관',
    content: '최근 외부 청탁성 연락 관련 사실관계 확인 면담 진행. 부서장과의 면담 시 업무 분장 재조정 권고.',
    followUpAction: '부서장에게 직무 배제 권고 및 필요시 조사 계획 수립 검토'
  },
  {
    id: 'act-3',
    subjectId: '2',
    date: '2026-08-20',
    category: '제보·단서 확인',
    riskLevel: '중점관리',
    inspector: '박감찰관',
    content: '부대 내 하급자들에 대한 부당 업무 지시 및 폭언 관련 제보 접수 및 초기 사실관계 확인.',
    followUpAction: '본조사 연계 및 피해자 긴급 보호 조치'
  },
  {
    id: 'act-4',
    subjectId: '3',
    date: '2026-09-05',
    category: '취약시기 예방점검',
    riskLevel: '주의',
    inspector: '김감찰관',
    content: '추석 명절 전후 군수 납품 업체 관계자와의 사적 접촉 예방을 위한 불시 청렴 점검 실시.',
    followUpAction: '업체 대표 유선 통화 내역 및 입출금 의심 정황 추가 파악'
  },
  {
    id: 'act-5',
    subjectId: '6',
    date: '2026-07-28',
    category: '청렴 모니터링',
    riskLevel: '중점관리',
    inspector: '최감찰관',
    content: '회계 결산 과정에서 특정 항목 증빙 누락 지속. 담당자 소명 불명확하며 결재 우회 정황 확인.',
    followUpAction: '재정 장부 압수 및 정밀 감사 개시'
  },
  {
    id: 'act-6',
    subjectId: '7',
    date: '2026-06-15',
    category: '제도개선 지도',
    riskLevel: '관심',
    inspector: '정조사관',
    content: '시설 공사 입찰 업체 관계자와의 유착 방지를 위한 직무윤리 지도 및 공사 현장 불시 실사 진행.',
    followUpAction: '입찰 과정 적격성 사후 검증 지속'
  },
  {
    id: 'act-7',
    subjectId: '4',
    date: '2026-09-18',
    category: '청렴 모니터링',
    riskLevel: '정상',
    inspector: '이조사관',
    content: '분기별 보안 및 청렴 서약 준수 상태 점검. 부서 내 보안 규정 준수 양호하며 특이사항 없음.',
    followUpAction: '정기 점검 유지'
  }
];

export const loadDb = () => {
  const version = localStorage.getItem('dbVersion');
  if (version !== 'v7') {
    localStorage.clear();
    localStorage.setItem('dbVersion', 'v7');
    localStorage.setItem('subjects', JSON.stringify(initialSubjects));
    localStorage.setItem('cases', JSON.stringify(initialCases));
    localStorage.setItem('preventionLogs', JSON.stringify(initialPreventionLogs));
    localStorage.setItem('disciplinaryRecords', JSON.stringify(initialDisciplinaryRecords));
    localStorage.setItem('auditLogs', JSON.stringify([]));
  }

  let cases = JSON.parse(localStorage.getItem('cases') || '[]') as Case[];
  let disciplinaryRecords = JSON.parse(localStorage.getItem('disciplinaryRecords') || '[]') as DisciplinaryRecord[];

  // 이미 등록된 모든 사건 및 처분 건에 대해 구분별 번호 형식 일괄 재부여
  // - 대인감찰: 연도-대인감찰-001
  // - 직무감찰: 연도-직무감찰-001
  // - 감찰 처분 / 감사 처분: 연도-감찰처분-001 / 연도-감사처분-001
  if (localStorage.getItem('caseNumberMigrated_v2') !== 'done') {
    const seqMap: Record<string, number> = {};
    const idToNewNum: Record<string, string> = {};

    cases = cases.map(c => {
      const yearMatch = (c.incidentDate || c.caseNumber || '').match(/20\d{2}/);
      const year = yearMatch ? yearMatch[0] : String(new Date().getFullYear());
      let tag = c.inspectionType === '직무감찰' ? '직무감찰' : '대인감찰';
      if (c.intakeRoute === '감사 처분' || (c.caseNumber || '').includes('감사처분')) {
        tag = '감사처분';
      } else if (c.intakeRoute === '감찰 처분' || (c.caseNumber || '').includes('처분')) {
        tag = '감찰처분';
      }
      const prefix = `${year}-${tag}`;
      seqMap[prefix] = (seqMap[prefix] || 0) + 1;
      const newCaseNumber = `${prefix}-${String(seqMap[prefix]).padStart(3, '0')}`;
      idToNewNum[c.id] = newCaseNumber;
      return { ...c, caseNumber: newCaseNumber };
    });

    disciplinaryRecords = disciplinaryRecords.map(r => {
      if (r.caseId && idToNewNum[r.caseId]) {
        return { ...r, caseNumber: idToNewNum[r.caseId] };
      }
      return r;
    });

    localStorage.setItem('cases', JSON.stringify(cases));
    localStorage.setItem('disciplinaryRecords', JSON.stringify(disciplinaryRecords));
    localStorage.setItem('caseNumberMigrated_v2', 'done');
  }

  return {
    subjects: JSON.parse(localStorage.getItem('subjects') || '[]') as Subject[],
    cases,
    preventionLogs: JSON.parse(localStorage.getItem('preventionLogs') || '[]') as PreventionActivityLog[],
    disciplinaryRecords,
    auditLogs: JSON.parse(localStorage.getItem('auditLogs') || '[]') as AuditLog[],
  };
};

export const saveCases = (cases: Case[]) => localStorage.setItem('cases', JSON.stringify(cases));
export const saveSubjects = (subjects: Subject[]) => localStorage.setItem('subjects', JSON.stringify(subjects));
export const savePreventionLogs = (logs: PreventionActivityLog[]) => localStorage.setItem('preventionLogs', JSON.stringify(logs));
export const saveDisciplinaryRecords = (records: DisciplinaryRecord[]) => localStorage.setItem('disciplinaryRecords', JSON.stringify(records));
export const saveAuditLogs = (logs: AuditLog[]) => localStorage.setItem('auditLogs', JSON.stringify(logs));

export const addPreventionLog = (log: Omit<PreventionActivityLog, 'id'>) => {
  const db = loadDb();
  const newLog: PreventionActivityLog = {
    id: 'act-' + Date.now().toString(),
    ...log
  };
  savePreventionLogs([newLog, ...db.preventionLogs]);
  return newLog;
};

// 징계 의결 등록 및 사건 처분현황과의 실시간 연동
export const addDisciplinaryRecord = (record: Omit<DisciplinaryRecord, 'id'>) => {
  const db = loadDb();
  const newRecord: DisciplinaryRecord = {
    id: 'disc-' + Date.now().toString(),
    ...record
  };

  // 1) 징계 기록 저장
  const updatedRecords = [newRecord, ...db.disciplinaryRecords];
  saveDisciplinaryRecords(updatedRecords);

  // 2) 연동된 사건이 있을 경우 사건 처분결과 및 상태 실시간 동기화
  if (record.caseId) {
    const updatedCases = db.cases.map(c => {
      if (c.id === record.caseId) {
        return {
          ...c,
          status: 'ARCHIVED' as CaseStatus, // 징계 확정으로 종결 처리
          finalDisposition: record.finalPenalty,
          dispositionDate: record.decisionDate,
          penaltyAmount: record.penaltyAmount || 0,
        };
      }
      return c;
    });
    saveCases(updatedCases);
  }

  addAuditLog(record.caseId || '징계등록', `공무원 징계기준에 의거한 징계 처분 확정 등록 (${record.finalPenalty})`);
  return newRecord;
};

export const addAuditLog = (caseId: string, action: string) => {
  const logs = JSON.parse(localStorage.getItem('auditLogs') || '[]');
  const newLog: AuditLog = {
    id: Date.now().toString(),
    caseId, action, user: 'A01(접속자)', timestamp: new Date().toISOString()
  };
  saveAuditLogs([...logs, newLog]);
};

export const addSubject = (subject: Omit<Subject, 'id'>) => {
  const db = loadDb();
  const newSubject: Subject = {
    id: Date.now().toString() + '-subj',
    ...subject,
  };
  saveSubjects([...db.subjects, newSubject]);
  return newSubject;
};

export const addCaseAndSubject = (
  primarySubject: Omit<Subject, 'id'> | null,
  references: Omit<Subject, 'id'>[],
  caseData: Omit<Case, 'id'|'subjectId'|'status'|'preliminaryLogs'|'summons'|'interrogations'|'evidence'|'seizedItems'>,
  additionalTargets: Omit<Subject, 'id'>[] = []
) => {
  const db = loadDb();
  
  let primaryId = '';
  const newSubjects: Subject[] = [];
  const targetIds: string[] = [];

  if (primarySubject && primarySubject.name) {
    const newPrimary: Subject = { id: Date.now().toString() + '-p', ...primarySubject };
    primaryId = newPrimary.id;
    targetIds.push(primaryId);
    newSubjects.push(newPrimary);
  }

  if (additionalTargets && additionalTargets.length > 0) {
    additionalTargets.forEach((at, i) => {
      if (at.name) {
        const extraSubj: Subject = { id: Date.now().toString() + `-tgt${i}`, ...at };
        targetIds.push(extraSubj.id);
        newSubjects.push(extraSubj);
      }
    });
  }

  const newRefs = references.map((r, i) => ({ id: Date.now().toString() + `-r${i}`, ...r }));
  newSubjects.push(...newRefs);
  
  const newCase: Case = { 
    id: Date.now().toString() + '-case', 
    subjectId: primaryId, 
    subjectIds: targetIds,
    status: 'PRELIMINARY', // 1단계 조사 계획으로 바로 연계
    preliminaryLogs: [], summons: [], interrogations: [], evidence: [], seizedItems: [],
    ...caseData 
  };

  if (newSubjects.length > 0) {
    saveSubjects([...db.subjects, ...newSubjects]);
  }
  saveCases([...db.cases, newCase]);
  
  const logTitle = caseData.inspectionType === '직무감찰' 
    ? `[직무감찰] ${caseData.targetDepartment || caseData.departmentCode} 신규 사건 등록 완료`
    : `[대인감찰] ${primarySubject?.name || '대상자'} 신규 사건 등록 완료`;

  addAuditLog(newCase.id, logTitle);
  return newCase;
};
