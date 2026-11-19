import mainBannerImg from '../assets/main-banner.jpg';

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
      <div style={{
        maxWidth: '100%',
        maxHeight: 'calc(100vh - 5rem)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '1rem',
        overflow: 'hidden',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        background: '#161922',
      }}>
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
      </div>
    </div>
  );
}
