import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { User, Briefcase, Plus, Trash2 } from 'lucide-react';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('customer'); // 'customer' | 'partner'
  
  // Khách hàng
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    dateOfBirth: '',
    phoneNumber: '',
    address: ''
  });

  const [partnerData, setPartnerData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    fieldName: '',
    businessLicense: null,
    fieldOptions: []
  });
  const [addressError, setAddressError] = useState('');

  const handleCustomerChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handlePartnerChange = (e) => setPartnerData({ ...partnerData, [e.target.name]: e.target.value });

  const handleAddressBlur = async () => {
    if (!partnerData.address) {
      setAddressError('');
      return;
    }
    try {
      const res = await axiosClient.get(`/Fields/check-address?address=${encodeURIComponent(partnerData.address)}`);
      if (res.exists) {
        setAddressError('Địa chỉ này đã được đăng ký trong hệ thống. Vui lòng kiểm tra lại!');
      } else {
        setAddressError('');
      }
    } catch (error) {
      console.error("Lỗi kiểm tra địa chỉ:", error);
    }
  };

  const addFieldOption = () => {
    setPartnerData({
      ...partnerData,
      fieldOptions: [
        ...partnerData.fieldOptions,
        { category: 'Bóng đá', quantity: 1, price: 150000, operatingHours: '06:00 - 22:00', images: [] }
      ]
    });
  };

  const removeFieldOption = (index) => {
    const updated = [...partnerData.fieldOptions];
    updated.splice(index, 1);
    setPartnerData({ ...partnerData, fieldOptions: updated });
  };

  const handleFieldOptionChange = (index, field, value) => {
    const updated = [...partnerData.fieldOptions];
    updated[index][field] = value;
    setPartnerData({ ...partnerData, fieldOptions: updated });
  };

  const handleCustomerSubmit = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/Auth/register', formData);
      alert('Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.');
      navigate('/login');
    } catch (error) {
      alert(error.response?.data?.message || 'Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.');
    }
  };

  const handlePartnerSubmit = async (e) => {
    e.preventDefault();
    if (addressError) {
      alert("Vui lòng nhập địa chỉ hợp lệ và chưa bị trùng lặp trước khi gửi!");
      return;
    }
    try {
      const payload = new FormData();
      payload.append('fullName', partnerData.fullName);
      payload.append('email', partnerData.email);
      payload.append('phoneNumber', partnerData.phoneNumber);
      payload.append('address', partnerData.address);
      payload.append('fieldName', partnerData.fieldName);
      
      if (partnerData.businessLicense) {
        payload.append('businessLicense', partnerData.businessLicense);
      }
      
      // Gói mảng fieldOptions thành chuỗi JSON
      payload.append('fieldOptionsJson', JSON.stringify(partnerData.fieldOptions.map(opt => ({
        category: opt.category,
        quantity: opt.quantity,
        price: opt.price,
        operatingHours: opt.operatingHours
      }))));

      // Append ảnh
      partnerData.fieldOptions.forEach((opt, idx) => {
        if (opt.images && opt.images.length > 0) {
          Array.from(opt.images).forEach(file => {
            payload.append(`images_option_${idx}`, file);
          });
        }
      });

      await axiosClient.post('/Owner/register', payload, {
        headers: { 'Content-Type': 'multipart/form-data' } // Cần thiết khi dùng FormData
      });
      alert('Đăng ký Đối tác thành công! Hồ sơ đang chờ Admin phê duyệt.');
      navigate('/login');
    } catch (error) {
      alert(error.response?.data?.message || 'Đăng ký Đối tác thất bại. Vui lòng thử lại.');
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', padding: '2rem 0' }}>
      <div className="card" style={{ width: '100%', maxWidth: '700px' }}>
        
        {/* Tab Selection */}
        <div style={{ display: 'flex', marginBottom: '2rem', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
          <button 
            type="button"
            onClick={() => setActiveTab('customer')}
            style={{
              flex: 1, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              background: activeTab === 'customer' ? 'var(--color-primary-light)' : '#f8fafc',
              color: activeTab === 'customer' ? 'white' : 'var(--color-text)',
              border: 'none', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s'
            }}
          >
            <User size={20} /> Đăng ký Khách Hàng
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('partner')}
            style={{
              flex: 1, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              background: activeTab === 'partner' ? 'var(--color-primary-dark)' : '#f8fafc',
              color: activeTab === 'partner' ? 'white' : 'var(--color-text)',
              border: 'none', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s'
            }}
          >
            <Briefcase size={20} /> Đăng ký Đối Tác (Chủ Sân)
          </button>
        </div>

        <h1 style={{ fontSize: '1.75rem', textAlign: 'center', marginBottom: '1.5rem', color: 'var(--color-secondary)' }}>
          {activeTab === 'customer' ? 'Tạo tài khoản Khách Hàng' : 'Đăng ký Hồ sơ Trở thành Đối Tác'}
        </h1>
        
        {activeTab === 'customer' && (
          <form onSubmit={handleCustomerSubmit}>
            <div className="grid-cols-2" style={{ gap: '1rem' }}>
              <div className="input-group">
                <label className="input-label">Họ và tên</label>
                <input type="text" name="fullName" value={formData.fullName} onChange={handleCustomerChange} className="input-field" placeholder="Nguyễn Văn A" required />
              </div>
              <div className="input-group">
                <label className="input-label">Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleCustomerChange} className="input-field" placeholder="email@example.com" required />
              </div>
              <div className="input-group">
                <label className="input-label">Mật khẩu</label>
                <input type="password" name="password" value={formData.password} onChange={handleCustomerChange} className="input-field" placeholder="••••••••" required />
              </div>
              <div className="input-group">
                <label className="input-label">Ngày sinh</label>
                <input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleCustomerChange} className="input-field" required />
              </div>
              <div className="input-group">
                <label className="input-label">Số điện thoại</label>
                <input type="tel" name="phoneNumber" value={formData.phoneNumber} onChange={handleCustomerChange} className="input-field" placeholder="0901234567" required />
              </div>
              <div className="input-group">
                <label className="input-label">Địa chỉ</label>
                <input type="text" name="address" value={formData.address} onChange={handleCustomerChange} className="input-field" placeholder="123 Đường ABC, Quận X" required />
              </div>
            </div>
            
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem', marginTop: '1rem' }}>
              Đăng ký Khách Hàng
            </button>
          </form>
        )}

        {activeTab === 'partner' && (
          <form onSubmit={handlePartnerSubmit}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem' }}>1. Thông tin chung</h3>
            <div className="grid-cols-2" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="input-group">
                <label className="input-label">Tên khu thể thao (Sân)</label>
                <input type="text" name="fieldName" value={partnerData.fieldName} onChange={handlePartnerChange} className="input-field" required />
              </div>
              <div className="input-group">
                <label className="input-label">Họ tên chủ sân</label>
                <input type="text" name="fullName" value={partnerData.fullName} onChange={handlePartnerChange} className="input-field" required />
              </div>
              <div className="input-group">
                <label className="input-label">Email liên hệ</label>
                <input type="email" name="email" value={partnerData.email} onChange={handlePartnerChange} className="input-field" required />
              </div>
              <div className="input-group">
                <label className="input-label">Số điện thoại</label>
                <input type="tel" name="phoneNumber" value={partnerData.phoneNumber} onChange={handlePartnerChange} className="input-field" required />
              </div>
              <div className="input-group" style={{ gridColumn: 'span 2' }}>
                <label className="input-label">Địa chỉ khu liên hợp (Sân bãi)</label>
                <input 
                  type="text" 
                  name="address" 
                  value={partnerData.address} 
                  onChange={handlePartnerChange} 
                  onBlur={handleAddressBlur}
                  className="input-field" 
                  style={{ borderColor: addressError ? 'var(--color-error)' : '' }}
                  required 
                />
                {addressError && <p style={{ color: 'var(--color-error)', fontSize: '0.85rem', marginTop: '0.25rem' }}>{addressError}</p>}
                {!addressError && partnerData.address && (
                  <div style={{ marginTop: '1rem', height: '300px', width: '100%', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                    <iframe 
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(partnerData.address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`} 
                      width="100%" 
                      height="100%" 
                      style={{ border: 0 }} 
                      allowFullScreen="" 
                      loading="lazy">
                    </iframe>
                  </div>
                )}
              </div>
              <div className="input-group" style={{ gridColumn: 'span 2' }}>
                <label className="input-label">Tải lên Giấy phép kinh doanh (Hình ảnh / PDF)</label>
                <input 
                  type="file" 
                  accept="image/*,.pdf" 
                  className="input-field" 
                  onChange={e => setPartnerData({...partnerData, businessLicense: e.target.files[0]})} 
                  required 
                />
              </div>
            </div>

            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
              2. Đăng ký Cấu hình Môn thể thao (Sân tổng hợp)
              <button type="button" onClick={addFieldOption} className="btn" style={{ padding: '0.2rem 0.5rem', background: 'var(--color-primary-light)', color: 'white', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Plus size={16} /> Thêm Môn
              </button>
            </h3>
            
            {partnerData.fieldOptions.length === 0 && (
              <div style={{ padding: '2rem', textAlign: 'center', background: '#f8fafc', border: '1px dashed var(--color-border)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', color: 'var(--color-text-muted)' }}>
                Vui lòng bấm "Thêm Môn" để đăng ký các bộ môn thể thao có trong khu sân bãi của bạn.
              </div>
            )}

            {partnerData.fieldOptions.map((option, index) => (
              <div key={index} style={{ padding: '1.5rem', background: '#f8fafc', borderRadius: 'var(--radius-md)', marginBottom: '1rem', border: '1px solid #e2e8f0', position: 'relative' }}>
                <button 
                  type="button" 
                  onClick={() => removeFieldOption(index)} 
                  style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', background: 'transparent', border: 'none', color: 'var(--color-error)', cursor: 'pointer' }}
                >
                  <Trash2 size={20} />
                </button>
                <h4 style={{ margin: '0 0 1rem 0', color: 'var(--color-primary-dark)' }}>Cấu hình Môn #{index + 1}</h4>
                <div className="grid-cols-2" style={{ gap: '1rem' }}>
                  <div className="input-group">
                    <label className="input-label">Môn thể thao</label>
                    <select 
                      className="input-field" 
                      value={option.category} 
                      onChange={e => handleFieldOptionChange(index, 'category', e.target.value)}
                    >
                      <option value="Bóng đá">Bóng đá</option>
                      <option value="Cầu lông">Cầu lông</option>
                      <option value="Tennis">Tennis</option>
                      <option value="Bóng rổ">Bóng rổ</option>
                      <option value="Bóng bàn">Bóng bàn</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Số lượng sân con</label>
                    <input 
                      type="number" 
                      min="1"
                      className="input-field" 
                      value={option.quantity} 
                      onChange={e => handleFieldOptionChange(index, 'quantity', parseInt(e.target.value))}
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Giá mỗi giờ (VNĐ)</label>
                    <input 
                      type="number" 
                      min="0"
                      className="input-field" 
                      value={option.price} 
                      onChange={e => handleFieldOptionChange(index, 'price', parseInt(e.target.value))}
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Giờ hoạt động</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      value={option.operatingHours} 
                      onChange={e => handleFieldOptionChange(index, 'operatingHours', e.target.value)}
                      placeholder="06:00 - 22:00"
                    />
                  </div>
                  <div className="input-group" style={{ gridColumn: 'span 2' }}>
                    <label className="input-label">Upload bộ Ảnh cho bộ môn này</label>
                    <input 
                      type="file" 
                      multiple 
                      accept="image/*" 
                      className="input-field" 
                      onChange={e => handleFieldOptionChange(index, 'images', e.target.files)}
                    />
                  </div>
                </div>
              </div>
            ))}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem', marginTop: '1rem', background: 'var(--color-primary-dark)' }}>
              Gửi Hồ Sơ Đăng Ký Đối Tác
            </button>
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem' }}>
          Đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link>
        </p>
      </div>
    </div>
  );
}
