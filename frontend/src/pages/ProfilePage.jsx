import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { Eye, EyeOff } from 'lucide-react';

export default function ProfilePage() {
  // Mock Profile Data (Will have nulls if logged in via Google)
  const [profile, setProfile] = useState({
    fullName: "Nguyễn Văn A",
    email: "nguyenvana@gmail.com",
    phone: "0901234567",
    dob: "1995-10-15",
    address: "123 Cộng Hòa, Tân Bình, HCM",
    avatar: "https://via.placeholder.com/150",
    hasPassword: true
  });

  const [isEditing, setIsEditing] = useState(false);
  const [is2faEnabled, setIs2faEnabled] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [setupOtp, setSetupOtp] = useState('');
  const [show2faSetup, setShow2faSetup] = useState(false);

  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState({
    old: false,
    new: false,
    confirm: false
  });
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await axiosClient.get('/Users/profile');
        setProfile({
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phoneNumber || '',
          dob: data.dateOfBirth ? data.dateOfBirth.split('T')[0] : '',
          address: data.address || '',
          avatar: data.avatar || "https://via.placeholder.com/150",
          hasPassword: data.hasPassword !== false
        });
      } catch (err) {
        console.error("Lỗi lấy thông tin:", err);
      }
    };
    fetchProfile();
  }, []);

  const handleEnable2FA = async () => {
    try {
      const res = await axiosClient.post('/Auth/enable-2fa');
      setQrCode(res.qrCodeSetupImageUrl);
      setManualKey(res.manualEntryKey);
      setShow2faSetup(true);
    } catch (e) {
      alert("Không thể lấy mã QR. Thử lại sau.");
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/Auth/verify-2fa-setup', { code: setupOtp });
      alert("Bật bảo mật 2 lớp (2FA) thành công!");
      setIs2faEnabled(true);
      setShow2faSetup(false);
    } catch (e) {
      alert("Mã OTP không hợp lệ. Vui lòng thử lại.");
    }
  };

  const handleChange = (e) => {
    setProfile({...profile, [e.target.name]: e.target.value});
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.put('/Users/profile', {
        fullName: profile.fullName,
        phoneNumber: profile.phone,
        dateOfBirth: profile.dob || null,
        address: profile.address,
        avatar: profile.avatar === "https://via.placeholder.com/150" ? null : profile.avatar
      });
      setIsEditing(false);
      alert("Cập nhật thông tin thành công!");
    } catch (err) {
      console.error(err);
      alert("Lỗi cập nhật.");
    }
  };

  const handlePasswordChange = (e) => {
    setPasswordForm({...passwordForm, [e.target.name]: e.target.value});
  };

  const submitChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setPasswordError("Mật khẩu xác nhận không khớp.");
      return;
    }
    try {
      await axiosClient.post('/Users/change-password', {
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword,
        confirmNewPassword: passwordForm.confirmNewPassword
      });
      alert("Đổi mật khẩu thành công!");
      setShowChangePasswordModal(false);
      setPasswordForm({ oldPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.response?.data?.[0]?.description || "Mật khẩu cũ không chính xác hoặc có lỗi xảy ra.";
      setPasswordError(errorMsg);
    }
  };

  const handleForgotPasswordProfile = async () => {
    try {
      await axiosClient.post('/Auth/forgot-password', { email: profile.email });
      alert("Đường dẫn khôi phục mật khẩu đã được gửi đến email của bạn.");
    } catch (err) {
      alert("Lỗi khi gửi yêu cầu.");
    }
  };
  return (
    <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
      <div className="card" style={{ width: '100%', maxWidth: '600px' }}>
        <h1 style={{ fontSize: '1.75rem', marginBottom: '2rem', color: 'var(--color-secondary)' }}>
          Hồ Sơ Của Bạn
        </h1>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '2rem' }}>
          <img 
            src={profile.avatar || "https://via.placeholder.com/150?text=No+Avatar"} 
            alt="Avatar" 
            style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--color-primary)' }} 
          />
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{profile.fullName}</h2>
            <p style={{ color: 'var(--color-text-muted)' }}>{profile.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="grid-cols-2" style={{ gap: '1rem' }}>
            <div className="input-group">
              <label className="input-label">Họ và tên</label>
              <input 
                type="text" 
                name="fullName"
                className="input-field" 
                value={profile.fullName || ''} 
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
            
            <div className="input-group">
              <label className="input-label">Số điện thoại</label>
              <input 
                type="tel" 
                name="phone"
                className="input-field" 
                value={profile.phone || ''} 
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Ngày sinh</label>
              <input 
                type="date" 
                name="dob"
                className="input-field" 
                value={profile.dob || ''} 
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>

            <div className="input-group">
              <label className="input-label">Địa chỉ</label>
              <input 
                type="text" 
                name="address"
                className="input-field" 
                value={profile.address || ''} 
                onChange={handleChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
            {isEditing ? (
              <>
                <button type="button" className="btn btn-outline" onClick={() => setIsEditing(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary">Lưu thay đổi</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => setIsEditing(true)}>Chỉnh sửa thông tin</button>
            )}
          </div>
        </form>

        <hr style={{ margin: '2rem 0', border: 'none', borderTop: '1px solid var(--color-border)' }} />

        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--color-secondary)' }}>Bảo mật tài khoản</h2>
        
        {!show2faSetup ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', background: 'var(--color-background)', borderRadius: 'var(--radius-md)' }}>
            <div>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem' }}>Xác thực 2 bước (2FA)</h3>
              <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Bảo vệ tài khoản của bạn bằng mã xác nhận từ ứng dụng Google Authenticator.</p>
            </div>
            <button className="btn btn-outline" onClick={handleEnable2FA} disabled={is2faEnabled} style={{ borderColor: is2faEnabled ? 'var(--color-success)' : '', color: is2faEnabled ? 'var(--color-success)' : '' }}>
              {is2faEnabled ? 'Đã bật 2FA' : 'Bật 2FA ngay'}
            </button>
          </div>
        ) : (
          <div style={{ padding: '1.5rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Thiết lập Xác thực 2 bước</h3>
            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '250px' }}>
                <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>1. Tải ứng dụng <strong>Google Authenticator</strong> hoặc Authy trên điện thoại.</p>
                <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>2. Quét mã QR bên dưới hoặc nhập mã thủ công: <br/><strong style={{ letterSpacing: '2px', background: '#eee', padding: '0.2rem 0.5rem' }}>{manualKey}</strong></p>
                {qrCode && <img src={qrCode} alt="QR Code" style={{ border: '1px solid #ccc', borderRadius: '8px', marginBottom: '1rem' }} />}
              </div>
              <div style={{ flex: 1, minWidth: '250px' }}>
                <p style={{ fontSize: '0.95rem', marginBottom: '1rem' }}>3. Nhập mã 6 số từ ứng dụng để xác nhận:</p>
                <form onSubmit={handleVerify2FA}>
                  <div className="input-group">
                    <input 
                      type="text" 
                      value={setupOtp} 
                      onChange={e => setSetupOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} 
                      className="input-field" 
                      placeholder="123456" 
                      style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem', marginBottom: '1rem' }}
                      required 
                      maxLength={6}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Xác nhận</button>
                    <button type="button" className="btn btn-outline" onClick={() => setShow2faSetup(false)}>Hủy</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {profile.hasPassword && (
          <>
            <hr style={{ margin: '2rem 0', border: 'none', borderTop: '1px solid var(--color-border)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', background: 'var(--color-background)', borderRadius: 'var(--radius-md)', marginTop: '1rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem' }}>Mật khẩu đăng nhập</h3>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Thay đổi mật khẩu để bảo vệ tài khoản tốt hơn.</p>
              </div>
              <button className="btn btn-outline" onClick={() => setShowChangePasswordModal(true)}>
                Đổi mật khẩu
              </button>
            </div>
          </>
        )}

      </div>

      {showChangePasswordModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '400px', margin: '1rem', position: 'relative' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', marginTop: 0 }}>Đổi mật khẩu</h2>
            
            {passwordError && (
              <div style={{ padding: '0.75rem', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.9rem' }}>
                {passwordError}
              </div>
            )}

            <form onSubmit={submitChangePassword}>
              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Nhập lại mật khẩu cũ</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type={showPassword.old ? "text" : "password"} 
                    name="oldPassword"
                    className="input-field" 
                    value={passwordForm.oldPassword} 
                    onChange={handlePasswordChange}
                    required
                    style={{ paddingRight: '2.5rem' }}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword({...showPassword, old: !showPassword.old})}
                    style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex', alignItems: 'center' }}
                  >
                    {showPassword.old ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <div style={{ textAlign: 'right', marginTop: '0.25rem' }}>
                  <button type="button" onClick={handleForgotPasswordProfile} style={{ fontSize: '0.85rem', color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Quên mật khẩu?</button>
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Nhập mật khẩu mới</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    type={showPassword.new ? "text" : "password"} 
                    name="newPassword"
                    className="input-field" 
                    value={passwordForm.newPassword} 
                    onChange={handlePasswordChange}
                    required
                    minLength={6}
                    style={{ paddingRight: '2.5rem' }}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword({...showPassword, new: !showPassword.new})}
                    style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex', alignItems: 'center' }}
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
                    name="confirmNewPassword"
                    className="input-field" 
                    value={passwordForm.confirmNewPassword} 
                    onChange={handlePasswordChange}
                    required
                    minLength={6}
                    style={{ paddingRight: '2.5rem' }}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword({...showPassword, confirm: !showPassword.confirm})}
                    style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex', alignItems: 'center' }}
                  >
                    {showPassword.confirm ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Xác nhận</button>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setShowChangePasswordModal(false); setPasswordError(''); }}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
