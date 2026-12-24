import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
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

const generateTimeSlots = () => {
  const slots = [];
  for (let i = 6; i <= 21; i++) {
    const startH = i.toString().padStart(2, '0');
    const endH = (i + 1).toString().padStart(2, '0');
    slots.push(`${startH}:00 - ${startH}:30`);
    slots.push(`${startH}:30 - ${endH}:00`);
  }
  return slots;
};

const ALL_SLOTS = generateTimeSlots();

const parseTime = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const isSlotBooked = (subCourtId, slot, bookedRanges) => {
  const [slotStartStr, slotEndStr] = slot.split(' - ');
  const slotStart = parseTime(slotStartStr);
  const slotEnd = parseTime(slotEndStr);

  return bookedRanges.some(range => {
    if (range.subCourtId && range.subCourtId !== subCourtId) return false;
    if (!range.startTime || !range.endTime) return false;
    const rStart = parseTime(range.startTime.substring(0, 5));
    const rEnd = parseTime(range.endTime.substring(0, 5));
    return slotStart < rEnd && slotEnd > rStart;
  });
};

const getLocalTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function OwnerDashboardPage() {
  const [activeTab, setActiveTab] = useState(localStorage.getItem('ownerActiveTab') || 'dashboard');

  useEffect(() => {
    localStorage.setItem('ownerActiveTab', activeTab);
  }, [activeTab]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalBookings: 0,
    activeFields: 0,
    revenueData: []
  });
  const [bookings, setBookings] = useState([]);
  const [myFields, setMyFields] = useState([]);
  const [ownerComplexes, setOwnerComplexes] = useState([]);
  const [bookingFilterDate, setBookingFilterDate] = useState(getLocalTodayString());
  const [bookingSearchText, setBookingSearchText] = useState('');

  // State for Offline Booking Grid
  const [selectedOfflineOptionId, setSelectedOfflineOptionId] = useState('');
  const [selectedOfflineDate, setSelectedOfflineDate] = useState(getLocalTodayString());
  const [selectedOfflineSubCourtId, setSelectedOfflineSubCourtId] = useState(null);
  const [selectedOfflineSlots, setSelectedOfflineSlots] = useState([]);
  const [offlineBookedRanges, setOfflineBookedRanges] = useState([]);
  const [loadingOfflineSlots, setLoadingOfflineSlots] = useState(false);
  const [otherUsersHeldSlots, setOtherUsersHeldSlots] = useState([]);
  const [stompClient, setStompClient] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // STOMP CONNECTION
  useEffect(() => {
    const baseURL = axiosClient.defaults.baseURL.replace('/api', '');
    const client = new Client({
      webSocketFactory: () => new SockJS(`${baseURL}/bookingHub`),
      reconnectDelay: 5000,
      onConnect: () => {
        setIsConnected(true);
        client.subscribe('/topic/held-slots-update', (msg) => {
          const allHeld = JSON.parse(msg.body);
          const others = allHeld.filter(h => h.isOwner).map(h => h.key);
          setOtherUsersHeldSlots(others);
        });
      }
    });

    client.activate();
    setStompClient(client);

    return () => {
      client.deactivate();
    };
  }, []);

  // Sync my held slots with server
  useEffect(() => {
    if (stompClient && isConnected) {
      const subId = selectedOfflineSubCourtId ? parseInt(selectedOfflineSubCourtId, 10) : 0;
      const payload = {
        subCourtId: subId,
        date: selectedOfflineDate || "",
        slots: selectedOfflineSlots,
        isOwner: true
      };
      stompClient.publish({
        destination: '/app/updateHeldSlots',
        body: JSON.stringify(payload)
      });
    }
  }, [selectedOfflineSlots, selectedOfflineSubCourtId, selectedOfflineDate, stompClient, isConnected]);

  const selectedOption = selectedOfflineOptionId ? (() => {
    for (const complex of ownerComplexes) {
      const opt = complex.fieldOptions?.find(o => o.id === parseInt(selectedOfflineOptionId));
      if (opt) return { ...opt, fieldId: complex.id, complexName: complex.name };
    }
    return null;
  })() : null;

  // FieldOption Modal State
  const [categories, setCategories] = useState([]);
  const [showFOModal, setShowFOModal] = useState(false);
  const [isEditingFO, setIsEditingFO] = useState(false);
  const [foForm, setFoForm] = useState({ id: 0, fieldId: 0, categoryId: '', price: 0, operatingHours: '06:00 - 22:00', quantity: 1, isPeakActive: false, peakStartTime: '17:00', peakEndTime: '22:00', peakHourPrice: 0 });

  // Maintenance Modal State
  const [showMaintModal, setShowMaintModal] = useState(false);
  const [maintForm, setMaintForm] = useState({ subCourtId: 0, name: '', startDate: '', endDate: '' });

  useEffect(() => {
    const fetchOwnerData = async () => {
      setLoading(true);
      try {
        // Fetch danh sách sân của Owner trực tiếp từ API
        const allFieldsData = await axiosClient.get('/Fields/owner-fields');
        const myFieldsList = Array.isArray(allFieldsData) ? allFieldsData : (allFieldsData?.$values || []);
        setOwnerComplexes(myFieldsList);

        const catData = await axiosClient.get('/Categories');
        setCategories(Array.isArray(catData) ? catData : (catData?.$values || []));

        if (activeTab === 'dashboard') {
          const allBookingsData = await axiosClient.get('/Bookings/owner-bookings');
          const myBookings = Array.isArray(allBookingsData) ? allBookingsData : (allBookingsData?.$values || []);

          const totalBookings = myBookings.length;
          const totalRevenue = myBookings.filter(b => b.status === 'Confirmed').reduce((sum, b) => sum + b.totalPrice, 0);
          
          let activeFieldsCount = 0;
          myFieldsList.forEach(f => {
              f.fieldOptions?.forEach(opt => {
                  activeFieldsCount += (opt.subCourts?.length || 0);
              });
          });

          const last7Days = [];
          for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toLocaleDateString('sv-SE'); // YYYY-MM-DD
            const dayOfWeek = d.getDay();
            const dayName = dayOfWeek === 0 ? 'CN' : `T${dayOfWeek + 1}`;
            last7Days.push({
              dateStr: dateStr,
              name: `${dayName} (${d.getDate() < 10 ? '0'+d.getDate() : d.getDate()}/${(d.getMonth()+1) < 10 ? '0'+(d.getMonth()+1) : (d.getMonth()+1)})`,
              revenue: 0
            });
          }

          myBookings.filter(b => b.status === 'Confirmed').forEach(b => {
            const bDate = b.bookingDate.split('T')[0];
            const dayEntry = last7Days.find(d => d.dateStr === bDate);
            if (dayEntry) {
              dayEntry.revenue += b.totalPrice;
            }
          });

          setStats({
            totalRevenue,
            totalBookings,
            activeFields: activeFieldsCount,
            revenueData: last7Days
          });
        } else if (activeTab === 'bookings') {
          const allBookingsData = await axiosClient.get('/Bookings/owner-bookings');
          const myBookings = Array.isArray(allBookingsData) ? allBookingsData : (allBookingsData?.$values || []);

          const formattedBookings = myBookings.map(b => ({
            id: b.id,
            bookingDate: b.bookingDate.split('T')[0],
            startTime: b.startTime,
            endTime: b.endTime,
            status: b.status,
            totalPrice: b.totalPrice,
            fieldName: `${b.subCourt?.fieldOption?.field?.name} - ${b.subCourt?.name}`,
            customerName: b.user?.fullName || b.user?.email || 'Unknown',
            customerPhone: b.user?.phoneNumber || 'Chưa cập nhật'
          }));
          setBookings(formattedBookings);
        } else if (activeTab === 'offline-booking') {
          const offlineFields = [];
          myFieldsList.forEach(f => {
              f.fieldOptions?.forEach(opt => {
                  opt.subCourts?.forEach(sc => {
                      offlineFields.push({
                          id: sc.id,
                          fieldId: f.id,
                          name: `${f.name} - ${sc.name}`,
                          category: opt.category?.name || 'Khác'
                      });
                  });
              });
          });
          setMyFields(offlineFields);
        }
      } catch (error) {
        console.error("Lỗi:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchOwnerData();
  }, [activeTab]);

  const updateBookingStatus = async (id, newStatus) => {
    try {
      await axiosClient.put(`/Bookings/${id}/status`, { status: newStatus });
      alert(`Đã cập nhật trạng thái thành ${newStatus}`);
      // Lấy lại danh sách booking
      const allBookingsData = await axiosClient.get('/Bookings/owner-bookings');
      const myBookings = Array.isArray(allBookingsData) ? allBookingsData : (allBookingsData?.$values || []);
      const formattedBookings = myBookings.map(b => ({
        id: b.id,
        bookingDate: b.bookingDate.split('T')[0],
        startTime: b.startTime,
        endTime: b.endTime,
        status: b.status,
        totalPrice: b.totalPrice,
        fieldName: `${b.subCourt?.fieldOption?.field?.name} - ${b.subCourt?.name}`,
        customerName: b.user?.fullName || b.user?.email || 'Unknown',
        customerPhone: b.user?.phoneNumber || 'Chưa cập nhật'
      }));
      setBookings(formattedBookings);
    } catch (error) {
      console.error("Lỗi cập nhật:", error);
      alert(error.response?.data?.message || "Lỗi khi cập nhật trạng thái đặt sân");
    }
  };

  const handleOpenMaintenance = (sc) => {
    if (sc.status === 'Maintenance') {
      if (!window.confirm(`Bạn có chắc muốn MỞ KHÓA sân ${sc.name}?`)) return;
      submitMaintenance(sc.id, 'Active', null, null);
    } else {
      setMaintForm({ subCourtId: sc.id, name: sc.name, startDate: '', endDate: '' });
      setShowMaintModal(true);
    }
  };

  const handleMaintenanceSubmit = async () => {
    // 1. Kiểm tra Validate Ngày tháng
    if (maintForm.startDate && maintForm.endDate) {
      if (maintForm.endDate < maintForm.startDate) {
        alert("Lỗi: Ngày kết thúc không được nhỏ hơn ngày bắt đầu. Vui lòng chọn lại!");
        return;
      }
    }

    // 2. Kiểm tra xem có đơn đặt sân nào bị ảnh hưởng không
    if (maintForm.startDate && maintForm.endDate) {
      try {
        const allBookingsData = await axiosClient.get('/Bookings/owner-bookings');
        const myBookings = Array.isArray(allBookingsData) ? allBookingsData : (allBookingsData?.$values || []);
        
        const affectedCount = myBookings.filter(b => {
            if (b.subCourtId !== maintForm.subCourtId) return false;
            if (b.status === 'Cancelled') return false;
            
            const bDateStr = b.bookingDate.split('T')[0];
            return bDateStr >= maintForm.startDate && bDateStr <= maintForm.endDate;
        }).length;

        if (affectedCount > 0) {
            const confirmMsg = `⚠️ CẢNH BÁO: Đang có ${affectedCount} lịch đặt sân trong khoảng thời gian này. Nếu bạn khóa sân, hệ thống sẽ TỰ ĐỘNG HỦY các đơn này và gửi thông báo cho khách. Bạn có chắc chắn muốn tiếp tục khóa không?`;
            if (!window.confirm(confirmMsg)) {
               return; // Hủy thao tác
            }
        }
      } catch (err) {
        console.error("Lỗi khi kiểm tra lịch đặt: ", err);
      }
    }

    // 3. Tiến hành gọi API
    submitMaintenance(maintForm.subCourtId, 'Maintenance', maintForm.startDate, maintForm.endDate);
  };

  const submitMaintenance = async (id, status, startDate, endDate) => {
    try {
      await axiosClient.put(`/SubCourts/${id}/status`, { 
        status, 
        maintenanceStartDate: startDate || null, 
        maintenanceEndDate: endDate || null 
      });
      alert('Thao tác thành công!');
      window.location.reload();
    } catch (error) {
      alert(error.response?.data?.message || 'Lỗi khi gọi API');
    }
  };

  const handleOpenAddFO = (fieldId) => {
    setIsEditingFO(false);
    setFoForm({ id: 0, fieldId, categoryId: categories.length > 0 ? categories[0].id : '', price: 0, operatingHours: '06:00 - 22:00', quantity: 1, isPeakActive: false, peakStartTime: '17:00', peakEndTime: '22:00', peakHourPrice: 0 });
    setShowFOModal(true);
  };

  const handleOpenEditFO = (opt) => {
    setIsEditingFO(true);
    setFoForm({ 
      id: opt.id, fieldId: opt.fieldId, categoryId: opt.categoryId, price: opt.price, 
      operatingHours: opt.operatingHours || '06:00 - 22:00', quantity: opt.subCourts?.length || 1,
      isPeakActive: !!opt.peakStartTime,
      peakStartTime: opt.peakStartTime ? opt.peakStartTime.substring(0, 5) : '17:00',
      peakEndTime: opt.peakEndTime ? opt.peakEndTime.substring(0, 5) : '22:00',
      peakHourPrice: opt.peakHourPrice || 0
    });
    setShowFOModal(true);
  };

  const handleFOSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        fieldId: foForm.fieldId,
        categoryId: foForm.categoryId,
        price: foForm.price,
        operatingHours: foForm.operatingHours,
        quantity: foForm.quantity,
        peakStartTime: foForm.isPeakActive ? foForm.peakStartTime + ':00' : null,
        peakEndTime: foForm.isPeakActive ? foForm.peakEndTime + ':00' : null,
        peakHourPrice: foForm.isPeakActive ? foForm.peakHourPrice : null
      };

      if (isEditingFO) {
        await axiosClient.put(`/FieldOptions/${foForm.id}`, payload);
        alert("Cập nhật thành công!");
      } else {
        await axiosClient.post('/FieldOptions', payload);
        alert("Thêm bộ môn mới thành công!");
      }
      setShowFOModal(false);
      window.location.reload();
    } catch (err) {
      alert("Đã có lỗi xảy ra!");
    }
  };

  const handleDeleteFO = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa bộ môn này cùng tất cả sân con bên trong? Hành động này không thể hoàn tác!")) return;
    try {
      await axiosClient.delete(`/FieldOptions/${id}`);
      alert("Xóa thành công!");
      window.location.reload();
    } catch (err) {
      alert("Lỗi khi xóa bộ môn!");
    }
  };

  // Fetch slots when date or selected option changes
  useEffect(() => {
    const fieldId = selectedOption ? selectedOption.fieldId : null;
    if (!fieldId || !selectedOfflineDate) return;
    const fetchOfflineSlots = async () => {
      setLoadingOfflineSlots(true);
      try {
        const data = await axiosClient.get(`/Bookings/available-slots?fieldId=${fieldId}&date=${selectedOfflineDate}`);
        setOfflineBookedRanges(Array.isArray(data) ? data : (data?.$values || []));
      } catch (error) {
        console.error("Lỗi lấy giờ:", error);
        setOfflineBookedRanges([]);
      } finally {
        setLoadingOfflineSlots(false);
      }
    };
    fetchOfflineSlots();
  }, [selectedOfflineOptionId, selectedOfflineDate]);

  const handleOfflineSlotClick = (scId, slot) => {
    if (selectedOfflineSubCourtId !== scId) {
      setSelectedOfflineSubCourtId(scId);
      setSelectedOfflineSlots([slot]);
      return;
    }
    if (selectedOfflineSlots.length === 0) {
      setSelectedOfflineSlots([slot]);
      return;
    }
    const slotIndex = ALL_SLOTS.indexOf(slot);
    const selectedIndices = selectedOfflineSlots.map(s => ALL_SLOTS.indexOf(s)).sort((a, b) => a - b);
    if (selectedOfflineSlots.includes(slot)) {
      if (slotIndex === selectedIndices[0] || slotIndex === selectedIndices[selectedIndices.length - 1]) {
        setSelectedOfflineSlots(selectedOfflineSlots.filter(s => s !== slot));
        if (selectedOfflineSlots.length === 1) setSelectedOfflineSubCourtId(null);
      } else {
        setSelectedOfflineSlots([slot]);
      }
      return;
    }
    if (slotIndex === selectedIndices[0] - 1 || slotIndex === selectedIndices[selectedIndices.length - 1] + 1) {
      setSelectedOfflineSlots([...selectedOfflineSlots, slot]);
    } else {
      setSelectedOfflineSlots([slot]);
    }
  };

  const handleConfirmBlock = async () => {
    if (!selectedOfflineSubCourtId || selectedOfflineSlots.length === 0) {
      alert("Vui lòng chọn ít nhất 1 khung giờ để khóa!");
      return;
    }
    if (!window.confirm(`Bạn có chắc chắn muốn KHÓA các giờ đã chọn?`)) return;

    const sortedSelected = [...selectedOfflineSlots].sort((a, b) => ALL_SLOTS.indexOf(a) - ALL_SLOTS.indexOf(b));
    const startTime = sortedSelected[0].split(' - ')[0] + ':00';
    const endTime = sortedSelected[sortedSelected.length - 1].split(' - ')[1] + ':00';

    try {
      const payload = {
        subCourtId: selectedOfflineSubCourtId,
        bookingDate: selectedOfflineDate,
        startTime: startTime,
        endTime: endTime,
        paymentMethod: 'AtField',
        note: 'OFFLINE_BOOKING_OWNER'
      };
      
      await axiosClient.post('/Bookings', payload);
      alert('Đã khóa giờ thành công!');
      const data = await axiosClient.get(`/Bookings/available-slots?fieldId=${selectedOption.fieldId}&date=${selectedOfflineDate}`);
      setOfflineBookedRanges(Array.isArray(data) ? data : (data?.$values || []));
      setSelectedOfflineSlots([]);
      setSelectedOfflineSubCourtId(null);
    } catch (error) {
        alert(error.response?.data?.message || 'Lỗi khi khóa giờ');
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '2rem', color: 'var(--color-success)' }}>Bảng Điều Khiển Chủ Sân</h1>
      
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', overflowX: 'auto' }}>
        <button className={`btn ${activeTab === 'dashboard' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('dashboard')}>📊 Thống kê</button>
        <button className={`btn ${activeTab === 'fields' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('fields')}>⚙️ Quản lý Sân</button>
        <button className={`btn ${activeTab === 'bookings' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('bookings')}>📅 Lịch sử đặt sân</button>
        <button className={`btn ${activeTab === 'offline-booking' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('offline-booking')}>🔐 Khóa giờ (Offline Booking)</button>
      </div>

      <div className="card" style={{ padding: '2rem', background: 'var(--color-surface)' }}>
        {loading && <p>Đang tải dữ liệu...</p>}

        {!loading && activeTab === 'dashboard' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Thống kê Doanh thu Sân của bạn</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
              <div style={{ padding: '1.5rem', background: 'var(--color-primary-light)', borderRadius: '8px', color: 'white' }}>
                <h3>Tổng doanh thu</h3>
                <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                  {new Intl.NumberFormat('vi-VN').format(stats.totalRevenue)}
                </p>
              </div>
              <div style={{ padding: '1.5rem', background: '#4CAF50', borderRadius: '8px', color: 'white' }}>
                <h3>Tổng Lượt đặt</h3>
                <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.totalBookings}</p>
              </div>
              <div style={{ padding: '1.5rem', background: '#FF9800', borderRadius: '8px', color: 'white' }}>
                <h3>Số sân (Sub-courts)</h3>
                <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stats.activeFields}</p>
              </div>
            </div>

            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', marginTop: '3rem' }}>Biểu đồ doanh thu 7 ngày qua</h2>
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

        {!loading && activeTab === 'fields' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.5rem' }}>Quản lý Bộ môn & Sân bãi</h2>
            </div>
            
            {ownerComplexes.map(complex => (
              <div key={complex.id} style={{ marginBottom: '2.5rem' }}>
                <h3 style={{ fontSize: '1.3rem', color: 'var(--color-primary-dark)', marginBottom: '1rem', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                  🏟️ Khu Liên Hợp: {complex.name}
                </h3>
                
                {/* List of FieldOptions for this Complex */}
                {complex.fieldOptions?.map(opt => (
                  <div key={opt.id} className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem', border: '1px solid var(--color-border)', background: '#fafafa' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h4 style={{ fontSize: '1.2rem', color: 'var(--color-secondary)' }}>
                        Môn: {opt.category?.name || 'Khác'}
                      </h4>
                      <div>
                        <button onClick={() => handleOpenEditFO(opt)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem', marginRight: '0.5rem' }}>Sửa Cấu Hình</button>
                        <button onClick={() => handleDeleteFO(opt.id)} className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem', background: 'var(--color-error)', color: 'white' }}>Xóa Bộ Môn</button>
                      </div>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                      <div><strong>Giá mỗi giờ (VNĐ):</strong> <span style={{ color: 'var(--color-error)', fontWeight: 'bold' }}>{new Intl.NumberFormat('vi-VN').format(opt.price)} đ</span></div>
                      <div><strong>Giờ hoạt động:</strong> {opt.operatingHours || '06:00 - 22:00'}</div>
                      <div><strong>Số lượng sân con:</strong> {opt.subCourts?.length || 0} sân</div>
                      {opt.peakStartTime && (
                        <div style={{ gridColumn: 'span 2', color: 'var(--color-warning)', fontWeight: 'bold' }}>
                          ⭐ Giờ Vàng ({opt.peakStartTime.substring(0, 5)} - {opt.peakEndTime.substring(0, 5)}): {new Intl.NumberFormat('vi-VN').format(opt.peakHourPrice)} đ/giờ
                        </div>
                      )}
                    </div>

                    {/* Danh sách Sân con */}
                    <div style={{ background: 'white', padding: '1rem', borderRadius: '8px', border: '1px solid #ddd' }}>
                      <h5 style={{ marginBottom: '1rem', fontSize: '1rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>Danh sách Sân con (Sub-courts):</h5>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                        <thead>
                          <tr style={{ background: '#f5f5f5', borderBottom: '1px solid #ddd' }}>
                            <th style={{ padding: '0.5rem', textAlign: 'left' }}>Tên Sân Con</th>
                            <th style={{ padding: '0.5rem', textAlign: 'center' }}>Trạng thái hiện tại</th>
                            <th style={{ padding: '0.5rem', textAlign: 'right' }}>Khóa bảo trì</th>
                          </tr>
                        </thead>
                        <tbody>
                          {opt.subCourts?.map(sc => (
                            <tr key={sc.id} style={{ borderBottom: '1px solid #eee' }}>
                              <td style={{ padding: '0.75rem 0.5rem', fontWeight: 'bold' }}>{sc.name}</td>
                              <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                                <span style={{ 
                                  padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem',
                                  background: sc.status === 'Active' ? 'var(--color-success)' : (sc.status === 'Maintenance' ? 'var(--color-warning)' : 'var(--color-error)'), color: 'white'
                                }}>{sc.status === 'Maintenance' ? 'Đang Bảo Trì' : sc.status}</span>
                              </td>
                              <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                                <button 
                                  onClick={() => handleOpenMaintenance(sc)} 
                                  className="btn btn-outline" 
                                  style={{ 
                                    padding: '0.25rem 0.75rem', fontSize: '0.85rem', 
                                    borderColor: sc.status === 'Maintenance' ? 'var(--color-success)' : 'var(--color-warning)', 
                                    color: sc.status === 'Maintenance' ? 'var(--color-success)' : 'var(--color-warning)',
                                    fontWeight: 'bold'
                                  }}>
                                  {sc.status === 'Maintenance' ? 'Mở khóa (Active)' : 'Khóa bảo trì'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
                
                <button onClick={() => handleOpenAddFO(complex.id)} className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
                  + Đăng ký thêm Bộ môn mới (Mở rộng sân)
                </button>
              </div>
            ))}
          </div>
        )}

        {!loading && activeTab === 'bookings' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Quản lý Đơn đặt sân</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontWeight: 'bold' }}>Tìm kiếm:</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="Mã đơn, Tên, SĐT..."
                    value={bookingSearchText}
                    onChange={e => setBookingSearchText(e.target.value)}
                    style={{ width: '200px', padding: '0.4rem 0.8rem', margin: 0 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontWeight: 'bold' }}>Lọc theo ngày:</label>
                  <input 
                    type="date" 
                    className="input-field" 
                    value={bookingFilterDate}
                    onChange={e => setBookingFilterDate(e.target.value)}
                    style={{ width: 'auto', padding: '0.4rem 0.8rem', margin: 0 }}
                  />
                  <button 
                    className="btn btn-outline" 
                    onClick={() => { setBookingFilterDate(''); setBookingSearchText(''); }}
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                  >
                    Tất cả
                  </button>
                </div>
              </div>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                  <th style={{ padding: '1rem' }}>Mã đơn</th>
                  <th style={{ padding: '1rem' }}>Sân đấu</th>
                  <th style={{ padding: '1rem' }}>Khách hàng</th>
                  <th style={{ padding: '1rem' }}>SĐT</th>
                  <th style={{ padding: '1rem' }}>Ngày & Giờ</th>
                  <th style={{ padding: '1rem' }}>Tổng tiền</th>
                  <th style={{ padding: '1rem' }}>Trạng thái</th>
                  <th style={{ padding: '1rem' }}>Duyệt / Hủy</th>
                </tr>
              </thead>
              <tbody>
                {bookings.filter(b => {
                  const matchDate = bookingFilterDate ? b.bookingDate === bookingFilterDate : true;
                  const searchLower = bookingSearchText.toLowerCase();
                  const matchSearch = bookingSearchText ? (
                    b.id.toString().includes(searchLower) ||
                    b.customerName.toLowerCase().includes(searchLower) ||
                    b.customerPhone.includes(searchLower)
                  ) : true;
                  return matchDate && matchSearch;
                }).map(bk => (
                  <tr key={bk.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '1rem' }}>#{bk.id}</td>
                    <td style={{ padding: '1rem', fontWeight: 'bold' }}>{bk.fieldName}</td>
                    <td style={{ padding: '1rem' }}>{bk.customerName}</td>
                    <td style={{ padding: '1rem' }}>{bk.customerPhone}</td>
                    <td style={{ padding: '1rem' }}>{bk.bookingDate} ({bk.startTime} - {bk.endTime})</td>
                    <td style={{ padding: '1rem' }}>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(bk.totalPrice)}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.85rem',
                        background: bk.status === 'Confirmed' ? 'var(--color-success)' : (bk.status === 'Cancelled' ? 'var(--color-error)' : 'var(--color-warning)'), color: 'white'
                      }}>{bk.status}</span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {bk.status === 'Pending' && (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => updateBookingStatus(bk.id, 'Confirmed')} className="btn" style={{ padding: '0.25rem 0.5rem', background: 'var(--color-success)', color: 'white', fontSize: '0.85rem' }}>Duyệt</button>
                          <button onClick={() => updateBookingStatus(bk.id, 'Cancelled')} className="btn" style={{ padding: '0.25rem 0.5rem', background: 'var(--color-error)', color: 'white', fontSize: '0.85rem' }}>Hủy</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && activeTab === 'offline-booking' && (
          <div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Khóa giờ cho Khách đến trực tiếp (Offline Booking)</h2>
            <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="input-group" style={{ margin: 0, minWidth: '300px' }}>
                <label className="input-label" style={{ fontWeight: 'bold' }}>Chọn Khu liên hợp & Môn thể thao</label>
                <select className="input-field" value={selectedOfflineOptionId} onChange={e => { setSelectedOfflineOptionId(e.target.value); setSelectedOfflineSlots([]); setSelectedOfflineSubCourtId(null); }}>
                  <option value="">-- Vui lòng chọn --</option>
                  {ownerComplexes.map(complex => 
                    complex.fieldOptions?.map(opt => (
                      <option key={opt.id} value={opt.id}>{complex.name} - Môn: {opt.category?.name || 'Khác'}</option>
                    ))
                  )}
                </select>
              </div>
              <div className="input-group" style={{ margin: 0 }}>
                <label className="input-label" style={{ fontWeight: 'bold' }}>Chọn Ngày</label>
                <input type="date" className="input-field" value={selectedOfflineDate} min={getLocalTodayString()} onChange={e => { setSelectedOfflineDate(e.target.value); setSelectedOfflineSlots([]); setSelectedOfflineSubCourtId(null); }} />
              </div>
            </div>

            {selectedOption ? (
              <div className="card" style={{ padding: '1.5rem', overflow: 'hidden' }}>
                {loadingOfflineSlots ? (
                  <div style={{ padding: '2rem', textAlign: 'center' }}>Đang tải lịch...</div>
                ) : !selectedOption.subCourts || selectedOption.subCourts.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-warning)' }}>Sân này chưa được cấu hình sân con.</div>
                ) : (
                  <>
                    <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
                      {selectedOption.subCourts.map(sc => (
                        <div key={sc.id} style={{ flex: '1', minWidth: '160px' }}>
                          <h3 style={{ textAlign: 'center', background: 'var(--color-secondary)', color: 'white', padding: '0.75rem', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', margin: 0, fontSize: '1rem' }}>{sc.name}</h3>
                          <div className="timeslot-container" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: '#f8fafc', padding: '0.75rem', border: '1px solid #e2e8f0', borderTop: 'none', borderRadius: '0 0 var(--radius-md) var(--radius-md)', maxHeight: '400px', overflowY: 'auto' }}>
                            {ALL_SLOTS.map(slot => {
                              const isBooked = isSlotBooked(sc.id, slot, offlineBookedRanges);
                              const isToday = selectedOfflineDate === getLocalTodayString();
                              let isPast = false;
                              if (isToday) {
                                const slotH = parseInt(slot.split(':')[0]);
                                const slotM = parseInt(slot.split(':')[1]);
                                const now = new Date();
                                isPast = (slotH * 60 + slotM) <= (now.getHours() * 60 + now.getMinutes());
                              }
                                                            const isSelected = selectedOfflineSubCourtId === sc.id && selectedOfflineSlots.includes(slot);
                              const isHeldByOther = otherUsersHeldSlots.includes(`${sc.id}_${selectedOfflineDate}_${slot}`) && !isSelected;
                              const isDisabled = isBooked || isPast || isHeldByOther;

                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  disabled={isDisabled}
                                  onClick={() => handleOfflineSlotClick(sc.id, slot)}
                                  style={{
                                    padding: '0.5rem', borderRadius: 'var(--radius-md)',
                                    border: isHeldByOther ? '1px solid #fde047' : isDisabled ? '1px solid var(--color-border)' : (isSelected ? '2px solid var(--color-primary)' : '1px solid var(--color-primary-light)'),
                                    background: isHeldByOther ? '#fef08a' : isDisabled ? '#e2e8f0' : (isSelected ? 'var(--color-primary)' : 'white'),
                                    color: isHeldByOther ? '#b45309' : isDisabled ? '#94a3b8' : (isSelected ? 'white' : 'var(--color-text)'),
                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                    fontWeight: isSelected ? 'bold' : 'normal',
                                    textDecoration: (isBooked || (isPast && !isHeldByOther)) ? 'line-through' : 'none',
                                    transition: 'all 0.15s ease',
                                    fontSize: '0.9rem'
                                  }}
                                >
                                  {slot}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>[Viền xanh] Khung giờ trống (Bấm để chọn)</span>
                      <span style={{ background: 'var(--color-primary)', color: 'white', fontWeight: 'bold', padding: '0 4px', borderRadius: '4px' }}>Đang chọn</span>
                      <span style={{ color: 'var(--color-text-muted)', fontWeight: 'bold' }}>[Xám gạch ngang] Đã có người đặt / Đã qua giờ</span>
                    </div>

                    {selectedOfflineSlots.length > 0 && (
                      <div className="animate-fade-in" style={{ marginTop: '2rem', padding: '1.5rem', background: '#f8fafc', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold' }}>Sân đang chọn: <span style={{ color: 'var(--color-primary)', fontSize: '1.2rem' }}>{selectedOption.subCourts.find(s => s.id === selectedOfflineSubCourtId)?.name}</span></p>
                          <p style={{ margin: 0 }}>Đã chọn: <strong>{selectedOfflineSlots.length}</strong> khung giờ ({selectedOfflineSlots.length * 0.5} giờ)</p>
                        </div>
                        <button onClick={handleConfirmBlock} className="btn" style={{ background: 'var(--color-error)', color: 'white', padding: '0.75rem 2rem', fontSize: '1.1rem', fontWeight: 'bold', boxShadow: '0 4px 6px rgba(239,68,68,0.2)' }}>
                          XÁC NHẬN KHÓA GIỜ
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div style={{ padding: '4rem 2rem', textAlign: 'center', background: '#f8fafc', borderRadius: 'var(--radius-md)', border: '2px dashed var(--color-border)', color: 'var(--color-text-muted)' }}>
                <h3 style={{ margin: '0 0 1rem 0', color: 'var(--color-secondary)' }}>Chưa chọn sân</h3>
                <p style={{ margin: 0 }}>Vui lòng chọn Khu liên hợp & Môn thể thao ở trên để xem lịch và thực hiện khóa giờ.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Field Option Modal */}
      {showFOModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', background: 'white' }}>
            <h2 style={{ marginBottom: '1.5rem', color: 'var(--color-secondary)' }}>{isEditingFO ? 'Sửa Cấu Hình Bộ Môn' : 'Đăng ký thêm Bộ môn'}</h2>
            <form onSubmit={handleFOSubmit}>
              {!isEditingFO && (
                <div className="input-group">
                  <label className="input-label">Môn thể thao</label>
                  <select className="input-field" value={foForm.categoryId} onChange={e => setFoForm({...foForm, categoryId: parseInt(e.target.value)})}>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              
              <div className="input-group">
                <label className="input-label">Giá mỗi giờ (VNĐ)</label>
                <input required type="number" className="input-field" value={foForm.price} onChange={e => setFoForm({...foForm, price: parseFloat(e.target.value)})} />
              </div>

              <div className="input-group">
                <label className="input-label">Giờ hoạt động</label>
                <input required type="text" className="input-field" value={foForm.operatingHours} onChange={e => setFoForm({...foForm, operatingHours: e.target.value})} placeholder="06:00 - 22:00" />
              </div>

              <div className="input-group">
                <label className="input-label">Số lượng sân con (Sub-courts)</label>
                <input required type="number" min="1" className="input-field" value={foForm.quantity} onChange={e => setFoForm({...foForm, quantity: parseInt(e.target.value)})} />
              </div>

              <div style={{ marginTop: '1rem', padding: '1rem', border: '1px solid var(--color-border)', borderRadius: '8px', background: '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', cursor: 'pointer' }}>
                  <input type="checkbox" checked={foForm.isPeakActive} onChange={e => setFoForm({...foForm, isPeakActive: e.target.checked})} />
                  Kích hoạt giá theo Khung giờ Vàng
                </label>
                
                {foForm.isPeakActive && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                    <div className="input-group">
                      <label className="input-label">Giờ bắt đầu</label>
                      <input type="time" className="input-field" value={foForm.peakStartTime} onChange={e => setFoForm({...foForm, peakStartTime: e.target.value})} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Giờ kết thúc</label>
                      <input type="time" className="input-field" value={foForm.peakEndTime} onChange={e => setFoForm({...foForm, peakEndTime: e.target.value})} />
                    </div>
                    <div className="input-group" style={{ gridColumn: 'span 2' }}>
                      <label className="input-label">Giá Khung giờ Vàng (VNĐ)</label>
                      <input type="number" min="0" className="input-field" value={foForm.peakHourPrice} onChange={e => setFoForm({...foForm, peakHourPrice: parseFloat(e.target.value)})} />
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>{isEditingFO ? 'Cập Nhật' : 'Thêm Bộ Môn'}</button>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowFOModal(false)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Maintenance Modal */}
      {showMaintModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '400px', background: 'white' }}>
            <h2 style={{ marginBottom: '1.5rem', color: 'var(--color-secondary)' }}>Khóa Bảo Trì: {maintForm.name}</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1rem', lineHeight: 1.5 }}>
              Chọn khoảng thời gian bảo trì (để trống nếu khóa vô thời hạn). Tất cả các lịch đặt trong khoảng này sẽ tự động bị hủy và có thông báo gửi cho khách.
            </p>
            <div className="input-group">
              <label className="input-label">Từ ngày</label>
              <input type="date" className="input-field" value={maintForm.startDate} onChange={e => setMaintForm({...maintForm, startDate: e.target.value})} />
            </div>
            <div className="input-group">
              <label className="input-label">Đến ngày</label>
              <input type="date" className="input-field" value={maintForm.endDate} onChange={e => setMaintForm({...maintForm, endDate: e.target.value})} />
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button onClick={handleMaintenanceSubmit} className="btn btn-primary" style={{ flex: 1, background: 'var(--color-error)' }}>Khóa Sân</button>
              <button onClick={() => setShowMaintModal(false)} className="btn btn-outline" style={{ flex: 1 }}>Hủy</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
