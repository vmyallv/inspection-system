import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import dcaLogoImg from '../assets/dca-logo.webp';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Scale,
  Briefcase,
  ClipboardCheck,
  FileCheck2,
  FolderSearch,
  Gavel,
  MessageSquare,
  UserCog,
  UserCheck,
  Download,
} from 'lucide-react';

const CASE_STAGES = [
  { label: '1. 조사 계획', path: '/cases/stage/1' },
  { label: '2. 본조사', path: '/cases/stage/2' },
  { label: '3. 조사 결과', path: '/cases/stage/3' },
];

const DISPOSITION_MENUS = [
  { label: '1. 처분 심의', path: '/cases/stage/4' },
  { label: '2. 처분 재심의', path: '/cases/stage/5' },
  { label: '3. 처분 결과', path: '/disposition/status' },
];

export default function Sidebar() {
  const location = useLocation();

  const isJobInspectionActive =
    location.pathname === '/dashboard' ||
    location.pathname === '/cases' ||
    location.pathname.startsWith('/cases/stage/1') ||
    location.pathname.startsWith('/cases/stage/2') ||
    location.pathname.startsWith('/cases/stage/3') ||
    location.pathname === '/register' ||
    location.pathname === '/prevention' ||
    location.pathname === '/disciplinary' ||
    location.pathname === '/subjects';

  const isCasesActive =
    location.pathname === '/cases' ||
    location.pathname.startsWith('/cases/stage/1') ||
    location.pathname.startsWith('/cases/stage/2') ||
    location.pathname.startsWith('/cases/stage/3') ||
    location.pathname === '/register';

  const isDispositionActive =
    location.pathname.startsWith('/cases/stage/4') ||
    location.pathname.startsWith('/cases/stage/5') ||
    location.pathname.startsWith('/cases/stage/6') ||
    location.pathname === '/disposition/status';

  const [jobInspectionOpen, setJobInspectionOpen] = useState(isJobInspectionActive);
  const [casesOpen, setCasesOpen] = useState(isCasesActive);
  const [dispositionOpen, setDispositionOpen] = useState(isDispositionActive);

  return (
    <aside className="sidebar">
      {/* 감찰정보시스템 텍스트 및 로고 클릭 시 메인화면으로 이동 */}
      <Link
        to="/"
        className="sidebar-title"
        style={{
          textDecoration: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          userSelect: 'none',
          transition: 'opacity 0.15s ease',
        }}
        onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
        onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
        title="메인화면으로 이동"
      >
        <img
          src={dcaLogoImg}
          alt="국방방첩본부 로고"
          style={{
            width: '30px',
            height: '30px',
            objectFit: 'contain',
            display: 'inline-block',
            borderRadius: '50%',
          }}
        />
        감찰ㆍ감사 정보시스템
      </Link>

      <nav className="nav-links">
        {/* 1. 종합감사 */}
        <Link to="/audit/comprehensive" className={`nav-link ${location.pathname === '/audit/comprehensive' ? 'active' : ''}`}>
          <ClipboardCheck size={20} />
          종합감사
        </Link>

        {/* 2. 일상감사 */}
        <Link to="/audit/daily" className={`nav-link ${location.pathname === '/audit/daily' ? 'active' : ''}`}>
          <FileCheck2 size={20} />
          일상감사
        </Link>

        {/* 3. 특정ㆍ성과ㆍ복무감사 */}
        <Link to="/audit/special" className={`nav-link ${location.pathname === '/audit/special' ? 'active' : ''}`}>
          <FolderSearch size={20} />
          특정ㆍ성과ㆍ복무감사
        </Link>

        {/* 4. 직무감찰 (특정ㆍ성과ㆍ복무감사 아래로 이동) */}
        <div>
          <button
            onClick={() => setJobInspectionOpen(!jobInspectionOpen)}
            className={`nav-link ${isJobInspectionActive ? 'active' : ''}`}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              justifyContent: 'space-between',
              textAlign: 'left',
              fontSize: 'inherit',
              fontWeight: 'inherit',
              fontFamily: 'inherit',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Briefcase size={20} />
              직무감찰
            </span>
            {jobInspectionOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>

          {jobInspectionOpen && (
            <div style={{ marginLeft: '1.1rem', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              {/* 직무감찰 현황 */}
              <Link
                to="/dashboard"
                className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
                style={{ fontSize: '0.88rem', padding: '0.45rem 0.75rem' }}
              >
                <LayoutDashboard size={17} />
                직무감찰 현황
              </Link>

              {/* 감찰조사 진행관리 (1~3단계) */}
              <div>
                <button
                  onClick={() => setCasesOpen(!casesOpen)}
                  className={`nav-link ${isCasesActive ? 'active' : ''}`}
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    fontSize: '0.88rem',
                    padding: '0.45rem 0.75rem',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <ShieldAlert size={17} />
                    감찰조사 진행관리
                  </span>
                  {casesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>

                {casesOpen && (
                  <div style={{ marginLeft: '1.25rem', marginTop: '0.2rem', display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                    {CASE_STAGES.map(stage => (
                      <Link
                        key={stage.label}
                        to={stage.path}
                        className={`nav-link ${location.pathname === stage.path ? 'active' : ''}`}
                        style={{ fontSize: '0.8rem', padding: '0.32rem 0.75rem' }}
                      >
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: 'var(--primary)',
                            display: 'inline-block',
                            marginRight: '0.4rem',
                            flexShrink: 0,
                          }}
                        />
                        {stage.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* 예방 감찰 */}
              <Link
                to="/prevention"
                className={`nav-link ${location.pathname === '/prevention' ? 'active' : ''}`}
                style={{ fontSize: '0.88rem', padding: '0.45rem 0.75rem' }}
              >
                <ShieldCheck size={17} color="#10b981" />
                예방 감찰
              </Link>

              {/* 방첩취약인물(대상자별 관찰결과) */}
              <Link
                to="/subjects"
                className={`nav-link ${location.pathname === '/subjects' ? 'active' : ''}`}
                style={{ fontSize: '0.88rem', padding: '0.45rem 0.75rem' }}
              >
                <Users size={17} />
                방첩취약인물(대상자별 관찰결과)
              </Link>
            </div>
          )}
        </div>

        {/* 5. 감찰ㆍ감사 처분 (4~6번 + 처분현황 독립 메뉴) */}
        <div>
          <button
            onClick={() => setDispositionOpen(!dispositionOpen)}
            className={`nav-link ${isDispositionActive ? 'active' : ''}`}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              justifyContent: 'space-between',
              textAlign: 'left',
              fontSize: 'inherit',
              fontWeight: 'inherit',
              fontFamily: 'inherit',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Gavel size={20} />
              감찰ㆍ감사 처분
            </span>
            {dispositionOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>

          {dispositionOpen && (
            <div style={{ marginLeft: '1.5rem', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
              {DISPOSITION_MENUS.map(item => (
                <Link
                  key={item.label}
                  to={item.path}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                  style={{ fontSize: '0.84rem', padding: '0.38rem 0.75rem' }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: 'var(--primary)',
                      display: 'inline-block',
                      marginRight: '0.4rem',
                      flexShrink: 0,
                    }}
                  />
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* 징계 현황 (감찰ㆍ감사 처분 아래 메인 메뉴) */}
        <Link to="/disciplinary" className={`nav-link ${location.pathname === '/disciplinary' ? 'active' : ''}`}>
          <Scale size={20} color="#f59e0b" />
          징계 현황
        </Link>

        {/* 입회 관리 (징계 현황 아래 메인 메뉴) */}
        <Link to="/witness" className={`nav-link ${location.pathname === '/witness' ? 'active' : ''}`}>
          <UserCheck size={20} color="#38bdf8" />
          입회 관리
        </Link>

        {/* 6. 게시판 */}
        <Link to="/board" className={`nav-link ${location.pathname === '/board' ? 'active' : ''}`}>
          <MessageSquare size={20} />
          게시판
        </Link>

        {/* 7. 업무권한관리 */}
        <Link to="/permissions" className={`nav-link ${location.pathname === '/permissions' ? 'active' : ''}`}>
          <UserCog size={20} />
          업무권한관리
        </Link>
      </nav>

      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <a
          href="/감찰감사_정보시스템_기능구조도.xlsx"
          download="감찰감사_정보시스템_기능구조도.xlsx"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            padding: '0.65rem 0.85rem',
            borderRadius: '0.6rem',
            background: 'rgba(59, 130, 246, 0.2)',
            border: '1px solid rgba(96, 165, 250, 0.45)',
            color: '#93c5fd',
            fontSize: '0.82rem',
            fontWeight: 600,
            textDecoration: 'none',
            cursor: 'pointer',
          }}
        >
          <Download size={15} /> 기능구조도 엑셀 다운로드
        </a>
        <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '0.75rem' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>독립망 프로토타입 v1.0</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--primary)', marginTop: '0.25rem' }}>접속자: 최고관리자(감찰관)</p>
        </div>
      </div>
    </aside>
  );
}
