import { Link } from 'react-router-dom';
import mainBannerImg from '../assets/main-banner.webp';

export default function Home() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 'calc(100vh - 4rem)',
      width: '100%',
      padding: '0.5rem',
      boxSizing: 'border-box',
    }}>
      <Link
        to="/dashboard"
        title="직무감찰 현황 바로가기"
        style={{
          textDecoration: 'none',
          cursor: 'pointer',
          maxWidth: '100%',
          maxHeight: 'calc(100vh - 5rem)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '1rem',
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = 'scale(1.005)';
          e.currentTarget.style.boxShadow = '0 15px 40px rgba(37, 99, 235, 0.15)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.08)';
        }}
      >
        <img
          src={mainBannerImg}
          alt="감찰 정보시스템 메인"
          style={{
            maxWidth: '100%',
            maxHeight: 'calc(100vh - 6rem)',
            width: 'auto',
            height: 'auto',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </Link>
    </div>
  );
}
