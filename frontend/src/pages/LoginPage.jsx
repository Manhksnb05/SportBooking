import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import axiosClient from '../api/axiosClient';
import { jwtDecode } from 'jwt-decode';
import useAuthStore from '../store/useAuthStore';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [tempEmail, setTempEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/Auth/forgot-password', { email: forgotEmail });
      alert("Đường dẫn khôi phục mật khẩu đã được gửi đến email của bạn.");
      setShowForgotModal(false);
      setForgotEmail('');
    } catch (err) {
      alert("Lỗi khi gửi yêu cầu. Có thể email không tồn tại.");
    }
  };
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axiosClient.post('/Auth/login', { email, password });
      if (response.requires2FA) {
        setRequires2FA(true);
        setTempEmail(response.email);
        return;
      }
      if (response.token) {
        const decoded = jwtDecode(response.token);
        const userData = {
          name: decoded.name || decoded.email || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || 'User',
          role: decoded.role || decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || 'User'
        };
        login(userData, response.token);
        alert('Đăng nhập thành công!');
        if (userData.role === 'Admin') {
          navigate('/admin');
        } else if (userData.role === 'Owner') {
          navigate('/owner');
        } else {
          navigate('/');
        }
      }
    } catch (error) {
      console.error(error);
      alert('Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản hoặc mật khẩu.');
    }
  };

  const handleLogin2FA = async (e) => {
    e.preventDefault();
    try {
      const response = await axiosClient.post('/Auth/login-2fa', { email: tempEmail, code: otp });
      if (response.token) {
        const decoded = jwtDecode(response.token);
        const userData = {
          name: decoded.name || decoded.email || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || 'User',
          role: decoded.role || decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || 'User'
        };
        login(userData, response.token);
        alert('Đăng nhập thành công!');
        if (userData.role === 'Admin') {
          navigate('/admin');
        } else if (userData.role === 'Owner') {
          navigate('/owner');
        } else {
          navigate('/');
        }
      }
    } catch (error) {
      console.error(error);
      alert('Mã OTP không chính xác. Vui lòng thử lại.');
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const response = await axiosClient.post('/Auth/google-login', { TokenId: credentialResponse.credential });
      if (response.requires2FA) {
        setRequires2FA(true);
        setTempEmail(response.email);
        return;
      }
      if (response.token) {
        const decoded = jwtDecode(response.token);
        const userData = {
          name: decoded.name || decoded.email || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] || 'User',
          role: decoded.role || decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || 'User'
        };
        login(userData, response.token);
        alert('Đăng nhập Google thành công!');
        if (userData.role === 'Admin') {
          navigate('/admin');
        } else if (userData.role === 'Owner') {
          navigate('/owner');
        } else {
          navigate('/');
        }
      }
    } catch (error) {
      alert('Đăng nhập Google thất bại. Vui lòng thử lại.');
      console.error(error);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
      <div className="card" style={{ width: '100%', maxWidth: '450px' }}>
        <h1 style={{ fontSize: '1.75rem', textAlign: 'center', marginBottom: '1.5rem', color: 'var(--color-secondary)' }}>
          Đăng nhập vào SportBook
        </h1>
        
        {requires2FA ? (
          <form onSubmit={handleLogin2FA}>
            <p style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--color-text-muted)' }}>
              Tài khoản của bạn đã được bảo vệ bằng xác thực 2 lớp. Vui lòng mở Google Authenticator và nhập mã 6 số.
            </p>
            <div className="input-group">
              <label className="input-label">Mã OTP (6 số)</label>
              <input 
                type="text" 
                value={otp} 
                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} 
                className="input-field" 
                placeholder="123456" 
                style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem' }}
                required 
                maxLength={6}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem' }}>
              Xác thực và Đăng nhập
            </button>
            <button type="button" className="btn btn-outline" style={{ width: '100%', marginBottom: '1rem' }} onClick={() => setRequires2FA(false)}>
              Quay lại
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="Nhập email của bạn" required />
            </div>
            <div className="input-group">
              <label className="input-label">Mật khẩu</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" placeholder="••••••••" required />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1.5rem' }}>
              <button type="button" onClick={() => setShowForgotModal(true)} style={{ fontSize: '0.875rem', color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Quên mật khẩu?</button>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem' }}>
              Đăng nhập
            </button>
          </form>
        )}

        {!requires2FA && <div style={{ textAlign: 'center', margin: '1rem 0', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>HOẶC</div>}

        {!requires2FA && (
          <>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => {
                  console.log('Login Failed');
                  alert('Lỗi đăng nhập Google.');
                }}
                useOneTap
              />
            </div>

            <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem' }}>
              Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
            </p>
          </>
        )}
      </div>
      {showForgotModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '400px', margin: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', marginTop: 0 }}>Quên mật khẩu</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>Vui lòng nhập email đăng ký tài khoản để nhận liên kết khôi phục mật khẩu.</p>
            <form onSubmit={handleForgotPassword}>
              <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                <input 
                  type="email" 
                  className="input-field" 
                  value={forgotEmail} 
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Email của bạn"
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Gửi liên kết</button>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowForgotModal(false)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
