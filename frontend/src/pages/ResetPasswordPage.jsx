import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { Eye, EyeOff } from 'lucide-react';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState({
    new: false,
    confirm: false
  });

  useEffect(() => {
    const queryEmail = searchParams.get('email');
    const queryToken = searchParams.get('token');
    
    if (queryEmail && queryToken) {
      setEmail(queryEmail);
      setToken(queryToken);
    } else {
      setError("Liên kết không hợp lệ hoặc đã hết hạn.");
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmNewPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    try {
      await axiosClient.post('/Auth/reset-password', {
        email,
        token,
        newPassword,
        confirmNewPassword
      });
      alert("Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.");
      navigate('/login');
    } catch (err) {
      console.error(err);
      let errorMsg = "Có lỗi xảy ra, vui lòng thử lại.";
      if (err.response && err.response.data) {
        if (typeof err.response.data === 'string') {
          if (err.response.data.includes('<html')) errorMsg = "Lỗi hệ thống 500 (Có thể do token bị copy thiếu hoặc sai định dạng).";
          else errorMsg = err.response.data;
        } else {
          errorMsg = err.response.data.message || err.response.data.Message || err.response.data.title || JSON.stringify(err.response.data);
        }
      } else if (err.message) {
        errorMsg = err.message;
      }
      setError(errorMsg);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
      <div className="card" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 style={{ fontSize: '1.5rem', textAlign: 'center', marginBottom: '1.5rem', color: 'var(--color-secondary)' }}>
          Đặt lại mật khẩu
        </h2>
        
        {error && (
          <div style={{ padding: '0.75rem', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '4px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group" style={{ marginBottom: '1rem' }}>
            <label className="input-label">Nhập mật khẩu mới</label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showPassword.new ? "text" : "password"} 
                className="input-field" 
                value={newPassword} 
                onChange={e => setNewPassword(e.target.value)}
                required
                minLength={6}
                style={{ paddingRight: '2.5rem' }}
                disabled={!email || !token}
              />
              <button 
                type="button" 
                onClick={() => setShowPassword({...showPassword, new: !showPassword.new})}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex', alignItems: 'center' }}
                disabled={!email || !token}
              >
                {showPassword.new ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div className="input-group" style={{ marginBottom: '1.5rem' }}>
            <label className="input-label">Xác nhận mật khẩu mới</label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showPassword.confirm ? "text" : "password"} 
                className="input-field" 
                value={confirmNewPassword} 
                onChange={e => setConfirmNewPassword(e.target.value)}
                required
                minLength={6}
                style={{ paddingRight: '2.5rem' }}
                disabled={!email || !token}
              />
              <button 
                type="button" 
                onClick={() => setShowPassword({...showPassword, confirm: !showPassword.confirm})}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex', alignItems: 'center' }}
                disabled={!email || !token}
              >
                {showPassword.confirm ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={!email || !token}>
            Xác nhận đổi mật khẩu
          </button>
        </form>
      </div>
    </div>
  );
}
