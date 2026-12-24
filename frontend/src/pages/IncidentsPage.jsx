import IncidentManager from '../components/IncidentManager';

export default function IncidentsPage() {
  return (
    <div className="animate-fade-in" style={{ padding: '2rem 0' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)', textAlign: 'center' }}>Báo Cáo Sự Cố</h1>
      <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', marginBottom: '2rem' }}>Theo dõi các yêu cầu hỗ trợ và khiếu nại của bạn</p>
      
      <IncidentManager />
    </div>
  );
}
