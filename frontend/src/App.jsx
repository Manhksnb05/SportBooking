import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import FieldDetailPage from './pages/FieldDetailPage';
import BookingPage from './pages/BookingPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';
import PaymentReturn from './pages/PaymentReturn';
import BookingHistoryPage from './pages/BookingHistoryPage';
import IncidentsPage from './pages/IncidentsPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ChatbotWidget from './components/ChatbotWidget';
import NotificationBell from './components/NotificationBell';

import useAuthStore from './store/useAuthStore';

// Simple Navbar component for now
function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const handleLogout = () => {
    logout();
  };

  return (
    <nav style={{ background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', padding: '1rem 0' }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--color-primary-dark)' }}>
          SportBook
        </Link>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <Link to="/">Trang chủ</Link>
          {isAuthenticated ? (
            <>
              <span style={{color: 'var(--color-text-muted)'}}>Chào, {user?.name || 'User'}</span>
              <NotificationBell />
              <Link to="/history" style={{ fontWeight: '500' }}>Lịch sử đặt sân</Link>
              <Link to="/incidents" style={{ fontWeight: '500' }}>Báo cáo sự cố</Link>
              <Link to="/profile" style={{ fontWeight: '500' }}>Hồ sơ</Link>
              {user?.role === 'Admin' && <Link to="/admin" style={{ fontWeight: '500', color: 'var(--color-warning)' }}>Admin</Link>}
              {user?.role === 'Owner' && <Link to="/owner" style={{ fontWeight: '500', color: 'var(--color-success)' }}>Chủ Sân</Link>}
              <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}>Đăng xuất</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}>Đăng nhập</Link>
              <Link to="/register" className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>Đăng ký</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function App() {
  return (
    <GoogleOAuthProvider clientId="998118870449-qqvtdl49amprobt1c9n4287csjfq5svs.apps.googleusercontent.com">
      <Router>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Navbar />
          <main style={{ flex: 1, padding: '2rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/field/:id" element={<FieldDetailPage />} />
              <Route path="/booking/:id" element={<BookingPage />} />
              <Route path="/booking-history" element={<BookingHistoryPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/owner" element={<OwnerDashboardPage />} />
              <Route path="/payment-return" element={<PaymentReturn />} />
              <Route path="/history" element={<BookingHistoryPage />} />
              <Route path="/incidents" element={<IncidentsPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Routes>
          </main>
          <ChatbotWidget />
        </div>
        <ToastContainer position="bottom-right" autoClose={3000} />
      </Router>
    </GoogleOAuthProvider>
  );
}

export default App;
