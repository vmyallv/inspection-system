import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import shieldLogoImg from '../assets/shield-logo.png';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  Settings,
  ChevronDown,
  ChevronRight,
  FileText,
  ShieldCheck,
  Scale,
} from 'lucide-react';

const CASE_STAGES = [
  { label: '1. 조사 계획', path: '/cases/stage/1' },
  { label: '2. 본조사(증거/출석)', path: '/cases/stage/2' },
  { label: '3. 조사 결과', path: '/cases/stage/3' },
  { label: '4. 처분심의', path: '/cases/stage/4' },
  { label: '5. 재심의 신청', path: '/cases/stage/5' },
  { label: '6. 재심의 결과', path: '/cases/stage/6' },
];

export default function Sidebar() {
  const location = useLocation();
  const [casesOpen, setCasesOpen] = useState(
    location.pathname.startsWith('/cases') || location.pathname === '/register'
  );

  const isCasesActive = location.pathname.startsWith('/cases') || location.pathname === '/register';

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
          src={shieldLogoImg}
          alt="국방감찰 로고"
          style={{
            width: '28px',
            height: '32px',
            objectFit: 'contain',
            display: 'inline-block',
          }}
        />
        감찰정보시스템
      </Link>

      <nav className="nav-links">

        {/* 직무감찰 현황 (종결사건 통합 매트릭스) */}
        <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
          <LayoutDashboard size={20} />
          직무감찰 현황
        </Link>

        {/* 감찰조사 진행관리 (아코디언) */}
        <div>
          <button
            onClick={() => setCasesOpen(!casesOpen)}
            className={`nav-link ${isCasesActive ? 'active' : ''}`}
            style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', justifyContent: 'space-between', textAlign: 'left' }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <ShieldAlert size={20} />
              감찰조사 진행관리
            </span>
            {casesOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>

          {casesOpen && (
            <div style={{ marginLeft: '1.5rem', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
              <Link
                to="/cases"
                className={`nav-link ${location.pathname === '/cases' ? 'active' : ''}`}
                style={{ fontSize: '0.85rem', padding: '0.4rem 0.75rem' }}
              >
                <FileText size={15} /> 사건 목록 전체
              </Link>
              {CASE_STAGES.map((stage) => (
                <Link
                  key={stage.label}
                  to={stage.path}
                  className={`nav-link ${location.pathname === stage.path ? 'active' : ''}`}
                  style={{ fontSize: '0.82rem', padding: '0.35rem 0.75rem' }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)', display: 'inline-block', marginRight: '0.4rem', flexShrink: 0 }} />
                  {stage.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* 예방 감찰 */}
        <Link to="/prevention" className={`nav-link ${location.pathname === '/prevention' ? 'active' : ''}`}>
          <ShieldCheck size={20} color="#10b981" />
          예방 감찰
        </Link>

        {/* 징계 현황 */}
        <Link to="/disciplinary" className={`nav-link ${location.pathname === '/disciplinary' ? 'active' : ''}`}>
          <Scale size={20} color="#f59e0b" />
          징계 현황
        </Link>

        {/* 대상자 관리 */}
        <Link to="/subjects" className={`nav-link ${location.pathname === '/subjects' ? 'active' : ''}`}>
          <Users size={20} />
          대상자 관리
        </Link>

        {/* 시스템 설정 */}
        <Link to="/settings" className={`nav-link ${location.pathname === '/settings' ? 'active' : ''}`}>
          <Settings size={20} />
          시스템 설정
        </Link>

      </nav>

      <div style={{ marginTop: 'auto', padding: '1rem', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '0.75rem' }}>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>독립망 프로토타입 v1.0</p>
        <p style={{ fontSize: '0.8rem', color: 'var(--primary)', marginTop: '0.25rem' }}>접속자: 최고관리자(감찰관)</p>
      </div>
    </aside>
  );
}
