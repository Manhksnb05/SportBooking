import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import IncidentChatModal from '../components/IncidentChatModal';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState(localStorage.getItem('adminActiveTab') || 'dashboard');

  useEffect(() => {
    localStorage.setItem('adminActiveTab', activeTab);
  }, [activeTab]);
  const [fields, setFields] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [ownerRequests, setOwnerRequests] = useState([]);
  const [incidents, setIncidents] = useState([]); // NEW STATE
  const [selectedImage, setSelectedImage] = useState(null); // For Lightbox
  const [chatIncidentId, setChatIncidentId] = useState(null); // For Chat Modal
  const [loading, setLoading] = useState(false);
  const [userSearchEmail, setUserSearchEmail] = useState('');
  const [fieldSearchTerm, setFieldSearchTerm] = useState('');
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalBookings: 0,
    activeFields: 0,
    totalUsers: 0,
    revenueData: []
  });

  // Field Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditingField, setIsEditingField] = useState(false);
  const [fieldForm, setFieldForm] = useState({
    id: 0,
    name: '',
    description: '',
    imageUrl: '',
    googleMapLink: '', // Tạm thời dùng cho địa chỉ / map
    address: '', // YÊU CẦU MỚI: Thêm địa chỉ sân
    price: 0,
    contactPhone: '',
    categoryId: '',
    images: [] // Chứa các file ảnh được chọn
  });
  const [imagePreviews, setImagePreviews] = useState([]);

  // Category Modal State
  const [showCatModal, setShowCatModal] = useState(false);
  const [isEditingCat, setIsEditingCat] = useState(false);
  const [catForm, setCatForm] = useState({ id: 0, name: '', description: '' });

  // Partner Request Modal State
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  // Removed mock revenueData

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (activeTab === 'dashboard') {
          const data = await axiosClient.get('/Dashboard/stats');
          setStats(data);
        } else if (activeTab === 'fields') {
          const data = await axiosClient.get('/Fields');
          setFields(data);
          const catData = await axiosClient.get('/Categories');
          setCategories(catData);
        } else if (activeTab === 'categories') {
          const data = await axiosClient.get('/Categories');
          setCategories(data);
        } else if (activeTab === 'users') {
          const data = await axiosClient.get('/Users');
          setUsers(data);
        } else if (activeTab === 'bookings') {
          const data = await axiosClient.get('/Bookings');
          setBookings(Array.isArray(data) ? data : (data?.$values || []));
        } else if (activeTab === 'partners') {
          try {
            const data = await axiosClient.get('/AdminRequests');
            setOwnerRequests(Array.isArray(data) ? data : (data?.$values || []));
          } catch (e) {
            console.log('AdminRequests API chưa sẵn sàng');
            setOwnerRequests([]); // Fallback nếu Backend chưa làm xong API
          }
        } else if (activeTab === 'incidents') {
          const data = await axiosClient.get('/Incidents/all');
          setIncidents(Array.isArray(data) ? data : (data?.$values || []));
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [activeTab]);

  const fetchDataForUpdates = async () => {
    setLoading(true);
    try {
      if (activeTab === 'dashboard') {
        const data = await axiosClient.get('/Dashboard/stats');
        setStats(data);
      } else if (activeTab === 'fields') {
        const data = await axiosClient.get('/Fields');
        setFields(data);
      } else if (activeTab === 'categories') {
        const data = await axiosClient.get('/Categories');
        setCategories(data);
      } else if (activeTab === 'users') {
        const data = await axiosClient.get('/Users');
        setUsers(data);
      } else if (activeTab === 'partners') {
        try {
          const data = await axiosClient.get('/AdminRequests');
          setOwnerRequests(Array.isArray(data) ? data : (data?.$values || []));
        } catch (e) {
          console.log('AdminRequests API chưa sẵn sàng');
        }
      } else if (activeTab === 'incidents') {
        const data = await axiosClient.get('/Incidents/all');
        setIncidents(Array.isArray(data) ? data : (data?.$values || []));
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateIncidentStatus = async (id, status) => {
    try {
      await axiosClient.put(`/Incidents/${id}/status`, { status });
      alert("Cập nhật trạng thái thành công!");
      fetchDataForUpdates();
    } catch (e) {
      alert("Lỗi cập nhật trạng thái");
    }
  };

  const handleApprovePartner = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn DUYỆT đối tác này?")) {
      try {
        await axiosClient.post(`/AdminRequests/${id}/approve`);
        alert("Đã duyệt thành công, email đã được gửi cho đối tác!");
        setShowPartnerModal(false);
        fetchDataForUpdates();
      } catch (error) {
        alert("Lỗi khi duyệt đối tác.");
      }
    }
  };

  const handleRejectPartner = async (id) => {
    if (!rejectReason) {
      alert("Vui lòng nhập lý do từ chối!");
      return;
    }
    if (window.confirm("Bạn có chắc chắn muốn TỪ CHỐI đối tác này?")) {
      try {
        await axiosClient.post(`/AdminRequests/${id}/reject`, { reason: rejectReason });
        alert("Đã từ chối và gửi email thông báo!");
        setShowPartnerModal(false);
        setShowRejectInput(false);
        setRejectReason('');
        fetchDataForUpdates();
      } catch (error) {
        alert("Lỗi khi từ chối đối tác.");
      }
    }
  };

  const toggleUserLock = async (userId) => {
    try {
      await axiosClient.post(`/Users/${userId}/lock`);
      alert("Đã cập nhật trạng thái khóa tài khoản và Sân bãi (nếu có)!");
      fetchDataForUpdates();
    } catch (error) {
      console.error(error);
      alert("Không thể thay đổi trạng thái người dùng.");
    }
  };

  const deleteField = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa sân này?")) {
      try {
        await axiosClient.delete(`/Fields/${id}`);
        alert("Đã xóa sân thành công!");
        fetchDataForUpdates();
      } catch (error) {
        console.error(error);
        alert("Lỗi khi xóa sân.");
      }
    }
  };

  const deleteCategory = async (id) => {
    if (window.confirm("Bạn có chắc muốn xóa danh mục này?")) {
      try {
        await axiosClient.delete(`/Categories/${id}`);
        alert("Đã xóa danh mục thành công!");
        fetchDataForUpdates();
      } catch (error) {
        console.error(error);
        alert("Lỗi khi xóa danh mục.");
      }
    }
  };

  const openCatModal = (cat = null) => {
    if (cat) {
      setIsEditingCat(true);
      setCatForm({ id: cat.id, name: cat.name, description: cat.description || '' });
    } else {
      setIsEditingCat(false);
      setCatForm({ id: 0, name: '', description: '' });
    }
    setShowCatModal(true);
  };

  const handleCatSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditingCat) {
        await axiosClient.put(`/Categories/${catForm.id}`, catForm);
        alert("Cập nhật thành công!");
      } else {
        await axiosClient.post('/Categories', catForm);
        alert("Thêm mới thành công!");
      }
      setShowCatModal(false);
      fetchDataForUpdates();
    } catch (err) {
      console.error(err);
      alert("Lỗi lưu danh mục!");
    }
  };

  const openFieldModal = (field = null) => {
    if (field) {
      setIsEditingField(true);
      setFieldForm({
        id: field.id,
        name: field.name,
        description: field.description || '',
        imageUrl: field.imageUrl || '',
        googleMapLink: field.googleMapLink || '',
        address: field.address || '', 
        price: field.price,
        contactPhone: field.contactPhone || '',
        categoryId: field.categoryId || (categories.length > 0 ? categories[0].id : '')
      });
    } else {
      setIsEditingField(false);
      setFieldForm({
        id: 0,
        name: '',
        description: '',
        imageUrl: '',
        googleMapLink: '',
        address: '', 
        price: 0,
        contactPhone: '',
        categoryId: categories.length > 0 ? categories[0].id : '',
        images: []
      });
      setImagePreviews([]);
    }
    setShowModal(true);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setFieldForm({ ...fieldForm, images: files });

    const previews = files.map(file => URL.createObjectURL(file));
    setImagePreviews(previews);
  };

  const handleFieldSubmit = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', fieldForm.name);
      formData.append('description', fieldForm.description);
      formData.append('imageUrl', fieldForm.imageUrl); // Vẫn giữ lại nếu cần
      formData.append('googleMapLink', fieldForm.googleMapLink);
      formData.append('address', fieldForm.address);
      formData.append('price', fieldForm.price);
      formData.append('contactPhone', fieldForm.contactPhone);
      formData.append('categoryId', fieldForm.categoryId);
      
      if (fieldForm.images && fieldForm.images.length > 0) {
        fieldForm.images.forEach(file => {
          formData.append('uploadedImages', file);
        });
      }

      if (isEditingField) {
        formData.append('id', fieldForm.id);
        await axiosClient.put(`/Fields/${fieldForm.id}`, formData, {
          headers: { 'Content-Type': undefined }
        });
        alert("Đã cập nhật sân thành công!");
      } else {
        await axiosClient.post('/Fields', formData, {
          headers: { 'Content-Type': undefined }
        });
        alert("Đã thêm sân mới thành công!");
      }
      setShowModal(false);
      setImagePreviews([]);
      fetchDataForUpdates();
    } catch (error) {
      console.error(error);
      alert("Đã có lỗi xảy ra khi lưu thông tin sân.");
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '2rem', color: 'var(--color-primary-dark)' }}>Quản trị hệ thống (Admin)</h1>
      
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', overflowX: 'auto' }}>
        <button className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('dashboard')}>📊 Tổng quan</button>
        <button className={`btn ${activeTab === 'categories' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('categories')}>📂 Quản lý danh mục</button>
        <button className={`btn ${activeTab === 'fields' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('fields')}>⚽ Quản lý Sân bãi</button>
        <button className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('users')}>👥 Quản lý Người dùng</button>
        <button className={`btn ${activeTab === 'partners' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('partners')}>🤝 Duyệt Đối Tác</button>
        <button className={`btn ${activeTab === 'incidents' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('incidents')}>⚠️ Quản lý Sự Cố</button>
      </div>

      <div className="card" style={{ padding: '2rem', background: 'var(--color-surface)' }}>
        {loading && <p>Đang tải dữ liệu...</p>}

        {!loading && activeTab === 'dashboard' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Thống kê chung</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
              <div style={{ padding: '1.5rem', background: 'var(--color-primary-light)', borderRadius: '8px', color: 'white' }}>
                <h3>Tổng doanh thu</h3>
                <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                  {stats.totalRevenue > 1000000 
                    ? (stats.totalRevenue / 1000000).toFixed(2) + 'M' 
                    : new Intl.NumberFormat('vi-VN').format(stats.totalRevenue)}
                </p>
              </div>
              <div style={{ padding: '1.5rem', background: '#4CAF50', borderRadius: '8px', color: 'white' }}>
                <h3>Tổng Lượt đặt</h3>
                <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.totalBookings}</p>
              </div>
              <div style={{ padding: '1.5rem', background: '#FF9800', borderRadius: '8px', color: 'white' }}>
                <h3>Sân hoạt động</h3>
                <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.activeFields}</p>
              </div>
              <div style={{ padding: '1.5rem', background: '#F44336', borderRadius: '8px', color: 'white' }}>
                <h3>Người dùng</h3>
                <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.totalUsers}</p>
              </div>
            </div>

            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Biểu đồ doanh thu 7 ngày qua</h2>
            <div style={{ height: '400px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.revenueData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)} />
                  <Legend />
                  <Bar dataKey="revenue" name="Doanh thu (VNĐ)" fill="var(--color-primary)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {!loading && activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.5rem' }}>Quản lý Danh mục</h2>
              <button className="btn btn-primary" onClick={() => openCatModal()}>+ Thêm Danh mục</button>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                  <th style={{ padding: '1rem' }}>ID</th>
                  <th style={{ padding: '1rem' }}>Tên Danh Mục</th>
                  <th style={{ padding: '1rem' }}>Mô tả</th>
                  <th style={{ padding: '1rem' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(cat => (
                  <tr key={cat.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '1rem' }}>{cat.id}</td>
                    <td style={{ padding: '1rem', fontWeight: 'bold' }}>{cat.name}</td>
                    <td style={{ padding: '1rem' }}>{cat.description}</td>
                    <td style={{ padding: '1rem' }}>
                      <button onClick={() => openCatModal(cat)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', marginRight: '0.5rem', fontSize: '0.85rem' }}>Sửa</button>
                      <button onClick={() => deleteCategory(cat.id)} className="btn" style={{ padding: '0.25rem 0.5rem', background: 'var(--color-error)', color: 'white', fontSize: '0.85rem' }}>Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && activeTab === 'fields' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.5rem' }}>Danh sách Sân thể thao</h2>
              <input
                type="text"
                placeholder="Tìm tên sân hoặc email chủ sân..."
                className="form-input"
                style={{ width: '300px', padding: '0.6rem 1rem', borderRadius: '20px', border: '1px solid var(--color-border)', outline: 'none' }}
                value={fieldSearchTerm}
                onChange={(e) => setFieldSearchTerm(e.target.value)}
              />
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                  <th style={{ padding: '1rem' }}>ID</th>
                  <th style={{ padding: '1rem' }}>Tên Sân</th>
                  <th style={{ padding: '1rem' }}>Chủ sân</th>
                  <th style={{ padding: '1rem' }}>Môn Thể Thao</th>
                  <th style={{ padding: '1rem' }}>Giá / Giờ</th>
                </tr>
              </thead>
              <tbody>
                {fields.filter(f => {
                  if (!fieldSearchTerm) return true;
                  const searchLower = fieldSearchTerm.toLowerCase();
                  const matchName = f.name?.toLowerCase().includes(searchLower);
                  const matchEmail = f.owner?.email?.toLowerCase().includes(searchLower);
                  return matchName || matchEmail;
                }).map(field => (
                  <tr key={field.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '1rem' }}>{field.id}</td>
                    <td style={{ padding: '1rem', fontWeight: 'bold' }}>{field.name}</td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: '500' }}>{field.owner?.fullName || 'Admin System'}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--color-primary-dark)' }}>{field.owner?.email || ''}</div>
                      <div style={{ fontSize: '0.85rem', color: '#888' }}>{field.owner?.phoneNumber || ''}</div>
                    </td>
                    <td style={{ padding: '1rem' }}>{field.fieldOptions?.[0]?.category?.name || field.category?.name || 'Không có'}</td>
                    <td style={{ padding: '1rem' }}>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(field.price || (field.fieldOptions?.[0]?.price || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.5rem' }}>Quản lý Người dùng</h2>
              <input 
                type="text" 
                placeholder="🔍 Tìm kiếm theo Email..." 
                className="input-field" 
                style={{ width: '300px' }} 
                value={userSearchEmail}
                onChange={e => setUserSearchEmail(e.target.value)}
              />
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                  <th style={{ padding: '1rem' }}>Họ Tên</th>
                  <th style={{ padding: '1rem' }}>Email</th>
                  <th style={{ padding: '1rem' }}>Số điện thoại</th>
                  <th style={{ padding: '1rem' }}>Quyền hạn</th>
                  <th style={{ padding: '1rem' }}>Trạng thái</th>
                  <th style={{ padding: '1rem' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.filter(u => u.email.toLowerCase().includes(userSearchEmail.toLowerCase())).map(user => (
                  <tr key={user.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '1rem', fontWeight: 'bold' }}>{user.fullName || user.userName || "Chưa cập nhật"}</td>
                    <td style={{ padding: '1rem' }}>{user.email}</td>
                    <td style={{ padding: '1rem' }}>{user.phoneNumber || <span style={{color: '#999', fontStyle: 'italic'}}>Chưa cập nhật</span>}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.5rem', 
                        borderRadius: '4px', 
                        fontSize: '0.85rem',
                        background: user.roles?.includes('Admin') ? 'var(--color-primary)' : (user.roles?.includes('Owner') ? '#FF9800' : '#4CAF50'),
                        color: 'white'
                      }}>
                        {user.roles?.length > 0 ? user.roles.join(', ') : 'User'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.5rem', 
                        borderRadius: '4px', 
                        fontSize: '0.85rem',
                        background: user.isLocked ? 'var(--color-error)' : 'var(--color-success)',
                        color: 'white'
                      }}>
                        {user.isLocked ? 'Bị khóa' : 'Hoạt động'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <button onClick={() => toggleUserLock(user.id)} className="btn" style={{ padding: '0.25rem 0.5rem', background: user.isLocked ? 'var(--color-success)' : 'var(--color-warning)', color: 'white', fontSize: '0.85rem' }}>
                        {user.isLocked ? 'Mở khóa (Dây chuyền)' : 'Khóa (Dây chuyền)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && activeTab === 'partners' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Danh sách Yêu cầu Mở Sân</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                  <th style={{ padding: '1rem' }}>Ngày gửi</th>
                  <th style={{ padding: '1rem' }}>Chủ Sân</th>
                  <th style={{ padding: '1rem' }}>Khu Thể Thao</th>
                  <th style={{ padding: '1rem' }}>Số Điện Thoại</th>
                  <th style={{ padding: '1rem' }}>Trạng thái</th>
                  <th style={{ padding: '1rem' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {ownerRequests.length === 0 ? (
                  <tr><td colSpan="6" style={{ padding: '1rem', textAlign: 'center' }}>Chưa có yêu cầu nào</td></tr>
                ) : (
                  ownerRequests.map(req => (
                    <tr key={req.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '1rem' }}>{new Date(req.createdAt).toLocaleDateString('vi-VN')}</td>
                      <td style={{ padding: '1rem', fontWeight: 'bold' }}>{req.ownerName}</td>
                      <td style={{ padding: '1rem' }}>{req.complexName}</td>
                      <td style={{ padding: '1rem' }}>{req.phone}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem',
                          background: req.status === 'Pending' ? 'var(--color-warning)' : (req.status === 'Approved' ? 'var(--color-success)' : 'var(--color-error)'),
                          color: 'white'
                        }}>{req.status}</span>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <button onClick={() => { setSelectedPartner(req); setShowPartnerModal(true); setShowRejectInput(false); }} className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}>Xem Chi Tiết</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {!loading && activeTab === 'incidents' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Danh sách Sự Cố / Báo cáo lỗi</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                  <th style={{ padding: '1rem' }}>Mã SC</th>
                  <th style={{ padding: '1rem' }}>Người gửi</th>
                  <th style={{ padding: '1rem' }}>Tiêu đề & Nội dung</th>
                  <th style={{ padding: '1rem' }}>Ảnh đính kèm</th>
                  <th style={{ padding: '1rem' }}>Trạng thái</th>
                  <th style={{ padding: '1rem' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {incidents.length === 0 ? (
                  <tr><td colSpan="6" style={{ padding: '1rem', textAlign: 'center' }}>Chưa có sự cố nào</td></tr>
                ) : (
                  incidents.map(inc => (
                    <tr key={inc.id} style={{ borderBottom: '1px solid var(--color-border)', verticalAlign: 'top' }}>
                      <td style={{ padding: '1rem', fontWeight: 'bold' }}>#{inc.id}</td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: '500', color: 'var(--color-text)' }}>{inc.user?.fullName}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-primary-dark)', marginBottom: '0.25rem' }}>{inc.user?.email}</div>
                        <div style={{ fontSize: '0.8rem', color: '#888' }}>{new Date(inc.createdAt).toLocaleString('vi-VN')}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 'bold', color: 'var(--color-primary-dark)' }}>{inc.title}</div>
                        <div style={{ fontSize: '0.9rem', marginTop: '0.5rem', maxWidth: '300px' }}>{inc.description}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        {inc.images && inc.images.length > 0 ? (
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', maxWidth: '200px' }}>
                            {inc.images.map(img => (
                              <img 
                                key={img.id} 
                                src={`https://localhost:7229${img.imageUrl}`} 
                                alt="incident" 
                                style={{ width: '45px', height: '45px', objectFit: 'cover', cursor: 'pointer', borderRadius: '4px', border: '1px solid #ccc' }}
                                onClick={() => setSelectedImage(`https://localhost:7229${img.imageUrl}`)}
                              />
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: '#888' }}>Không có</span>
                        )}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem',
                          background: inc.status === 'Pending' ? 'var(--color-warning)' : (inc.status === 'Processing' ? 'var(--color-primary)' : 'var(--color-success)'),
                          color: 'white'
                        }}>{inc.status === 'Pending' ? 'Chờ xử lý' : (inc.status === 'Processing' ? 'Đang xử lý' : 'Đã giải quyết')}</span>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <select 
                            className="input-field" 
                            style={{ padding: '0.25rem', fontSize: '0.85rem', width: 'auto' }}
                            value={inc.status}
                            onChange={(e) => handleUpdateIncidentStatus(inc.id, e.target.value)}
                          >
                            <option value="Pending">Chờ xử lý</option>
                            <option value="Processing">Đang xử lý</option>
                            <option value="Resolved">Đã giải quyết</option>
                          </select>
                          <button 
                            className="btn btn-outline" 
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
                            onClick={() => setChatIncidentId(inc.id)}
                          >
                            💬 Trò chuyện
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Phóng to Ảnh (Lightbox) */}
      {selectedImage && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000
        }} onClick={() => setSelectedImage(null)}>
          <img src={selectedImage} alt="Phóng to" style={{ maxWidth: '90%', maxHeight: '90%', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }} />
          <button style={{ position: 'absolute', top: '20px', right: '30px', background: 'transparent', border: 'none', color: 'white', fontSize: '2rem', cursor: 'pointer' }} onClick={() => setSelectedImage(null)}>&times;</button>
        </div>
      )}

      {/* Modal Duyệt Đối Tác */}
      {showPartnerModal && selectedPartner && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '800px', background: 'white', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginBottom: '1.5rem', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>Chi tiết Hồ Sơ: {selectedPartner.complexName}</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <p><strong>Người đại diện:</strong> {selectedPartner.ownerName}</p>
                <p><strong>Email:</strong> {selectedPartner.email}</p>
                <p><strong>Điện thoại:</strong> {selectedPartner.phone}</p>
              </div>
              <div>
                <p><strong>Khu thể thao:</strong> {selectedPartner.complexName}</p>
                <p><strong>Địa chỉ:</strong> {selectedPartner.address}</p>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Giấy Phép Kinh Doanh</h3>
              {selectedPartner.businessLicenseUrl ? (
                <img src={`https://localhost:7229${selectedPartner.businessLicenseUrl}`} alt="Giấy phép KD" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px', border: '1px solid #ddd' }} />
              ) : (
                <p style={{ color: 'red' }}>Không có ảnh giấy phép!</p>
              )}
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Danh sách Sân đấu (Các môn thể thao)</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f5f5f5' }}>
                  <tr>
                    <th style={{ padding: '0.5rem' }}>Hình Ảnh</th>
                    <th style={{ padding: '0.5rem' }}>Môn Thể Thao</th>
                    <th style={{ padding: '0.5rem', textAlign: 'center' }}>Giờ hoạt động</th>
                    <th style={{ padding: '0.5rem', textAlign: 'center' }}>Số lượng sân</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>Giá / Giờ</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedPartner.options?.map((opt, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '0.5rem' }}>
                        {opt.imageUrl ? (
                           <img src={`https://localhost:7229${opt.imageUrl}`} alt={opt.categoryName} style={{ width: '60px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                        ) : (
                           <span style={{ fontSize: '0.8rem', color: '#888' }}>Không có</span>
                        )}
                      </td>
                      <td style={{ padding: '0.5rem' }}>{opt.categoryName}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'center' }}>{opt.operatingHours || 'Chưa cập nhật'}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'center' }}>{opt.quantity}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(opt.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedPartner.status === 'Pending' && (
              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem', borderTop: '1px solid #eee', paddingTop: '1rem' }}>
                {!showRejectInput ? (
                  <>
                    <button onClick={() => handleApprovePartner(selectedPartner.id)} className="btn btn-primary" style={{ flex: 1, background: 'var(--color-success)' }}>✅ Phê Duyệt & Cấp Tài Khoản</button>
                    <button onClick={() => setShowRejectInput(true)} className="btn" style={{ flex: 1, background: 'var(--color-error)', color: 'white' }}>❌ Từ Chối</button>
                  </>
                ) : (
                  <div style={{ width: '100%' }}>
                    <textarea 
                      placeholder="Nhập lý do từ chối (Sẽ gửi qua email cho chủ sân)..." 
                      value={rejectReason} 
                      onChange={e => setRejectReason(e.target.value)}
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #ccc', marginBottom: '1rem', minHeight: '80px' }}
                    />
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <button onClick={() => handleRejectPartner(selectedPartner.id)} className="btn" style={{ background: 'var(--color-error)', color: 'white', flex: 1 }}>Xác nhận Từ Chối</button>
                      <button onClick={() => setShowRejectInput(false)} className="btn btn-outline" style={{ flex: 1 }}>Hủy</button>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <button className="btn btn-outline" onClick={() => setShowPartnerModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thêm/Sửa Sân */}
      {showModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '600px', background: 'white', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{isEditingField ? 'Sửa thông tin sân' : 'Thêm sân mới'}</h2>
            <form onSubmit={handleFieldSubmit}>
              <div className="input-group">
                <label className="input-label">Tên sân</label>
                <input required type="text" className="input-field" value={fieldForm.name} onChange={e => setFieldForm({...fieldForm, name: e.target.value})} />
              </div>
              
              <div style={{ display: 'flex', gap: '1rem' }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label className="input-label">Môn thể thao (Danh mục)</label>
                  <select className="input-field" value={fieldForm.categoryId} onChange={e => setFieldForm({...fieldForm, categoryId: parseInt(e.target.value)})}>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label className="input-label">Giá mỗi giờ (VNĐ)</label>
                  <input required type="number" className="input-field" value={fieldForm.price} onChange={e => setFieldForm({...fieldForm, price: parseFloat(e.target.value)})} />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Địa chỉ sân</label>
                <input required type="text" className="input-field" value={fieldForm.address} onChange={e => setFieldForm({...fieldForm, address: e.target.value})} placeholder="Nhập địa chỉ cụ thể của sân" />
              </div>

              <div className="input-group">
                <label className="input-label">Số điện thoại liên hệ</label>
                <input type="text" className="input-field" value={fieldForm.contactPhone} onChange={e => setFieldForm({...fieldForm, contactPhone: e.target.value})} />
              </div>

              {isEditingField && fieldForm.imageUrl && (
                <div className="input-group">
                  <label className="input-label">Hình ảnh chính (Thumbnail) hiện tại</label>
                  <img 
                    src={fieldForm.imageUrl.startsWith('/') ? `https://localhost:7229${fieldForm.imageUrl}` : (fieldForm.imageUrl.startsWith('~') ? `https://localhost:7229${fieldForm.imageUrl.substring(1)}` : fieldForm.imageUrl)} 
                    alt="Thumbnail hiện tại" 
                    style={{ width: '150px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--color-border)', marginTop: '0.5rem' }} 
                  />
                </div>
              )}

              <div className="input-group">
                <label className="input-label">Tải lên nhiều ảnh (Carousel)</label>
                <input type="file" multiple accept="image/*" className="input-field" onChange={handleImageChange} />
                
                {imagePreviews.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                    {imagePreviews.map((src, idx) => (
                      <img key={idx} src={src} alt="preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--color-border)' }} />
                    ))}
                  </div>
                )}
              </div>
              
              <div className="input-group">
                <label className="input-label">Mô tả thêm</label>
                <textarea className="input-field" rows="3" value={fieldForm.description} onChange={e => setFieldForm({...fieldForm, description: e.target.value})}></textarea>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary">Lưu lại</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Thêm/Sửa Category */}
      {showCatModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', background: 'white' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{isEditingCat ? 'Sửa danh mục' : 'Thêm danh mục mới'}</h2>
            <form onSubmit={handleCatSubmit}>
              <div className="input-group">
                <label className="input-label">Tên danh mục</label>
                <input required type="text" className="input-field" value={catForm.name} onChange={e => setCatForm({...catForm, name: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">Mô tả</label>
                <textarea className="input-field" rows="3" value={catForm.description} onChange={e => setCatForm({...catForm, description: e.target.value})}></textarea>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowCatModal(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary">Lưu lại</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {chatIncidentId && (
        <IncidentChatModal 
          incidentId={chatIncidentId} 
          onClose={() => setChatIncidentId(null)} 
        />
      )}
    </div>
  );
}
