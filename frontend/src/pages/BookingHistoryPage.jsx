import { useEffect, useState } from 'react';
import { Calendar, Clock, CreditCard, Info } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { toast } from 'react-toastify';

export default function BookingHistoryPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null); // Cho Modal chi tiết

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await axiosClient.get('/Bookings/my-bookings');
        setBookings(res);
      } catch (error) {
        toast.error('Không thể tải lịch sử đặt sân.');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy đơn đặt sân này không?")) return;
    try {
      await axiosClient.put(`/Bookings/${bookingId}/cancel`);
      toast.success('Hủy đặt sân thành công!');
      const res = await axiosClient.get('/Bookings/my-bookings');
      setBookings(res);
      setSelectedBooking(null);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể hủy đặt sân.');
      console.error(error);
    }
  };

  const formatStatus = (status) => {
    switch (status) {
      case 'Confirmed': return <span style={{ color: 'var(--color-success)', fontWeight: 'bold' }}>Đã xác nhận</span>;
      case 'Pending': return <span style={{ color: 'var(--color-warning)', fontWeight: 'bold' }}>Đang chờ</span>;
      case 'Cancelled': return <span style={{ color: 'var(--color-danger)', fontWeight: 'bold' }}>Đã hủy</span>;
      default: return status;
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'N/A';
    
    const pad = (num) => String(num).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--color-text)' }}>Lịch sử đặt sân</h1>
        <p style={{ color: 'var(--color-text-muted)' }}>Xem lại các sân thể thao bạn đã đặt.</p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>Đang tải dữ liệu...</div>
      ) : bookings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>Bạn chưa có lịch sử đặt sân nào.</div>
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {bookings.map(booking => (
            <div key={booking.id} className="card" style={{ padding: '1.5rem', position: 'relative' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--color-text)', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                {booking.fieldName || booking.subCourt?.fieldOption?.field?.name || 'Sân không xác định'}
                {booking.subCourt?.name ? ` - ${booking.subCourt.name}` : ''}
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)' }}>
                  <Calendar size={18} />
                  <span>{new Date(booking.bookingDate).toLocaleDateString('vi-VN')}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)' }}>
                  <Clock size={18} />
                  <span>{booking.startTime.substring(0, 5)} - {booking.endTime.substring(0, 5)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)' }}>
                  <CreditCard size={18} />
                  <span style={{ fontWeight: 'bold', color: 'var(--color-primary-dark)' }}>
                    {booking.totalPrice.toLocaleString('vi-VN')}đ
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Info size={18} color="var(--color-text-muted)" />
                  <span>Trạng thái: {formatStatus(booking.status)}</span>
                </div>
              </div>

              <button 
                className="btn btn-outline" 
                style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                onClick={() => setSelectedBooking(booking)}
              >
                Chi tiết giao dịch
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal Chi tiết giao dịch */}
      {selectedBooking && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 1000, padding: '1rem'
        }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.5rem', color: 'var(--color-text)' }}>Chi tiết giao dịch</h2>
              <button 
                onClick={() => setSelectedBooking(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--color-text-muted)' }}
              >
                &times;
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Mã đơn đặt sân:</span>
                <span style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>#{selectedBooking.id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Tên sân:</span>
                <span style={{ fontWeight: '500' }}>
                  {selectedBooking.fieldName || selectedBooking.subCourt?.fieldOption?.field?.name || 'Sân không xác định'}
                  {selectedBooking.subCourt?.name ? ` (${selectedBooking.subCourt.name})` : ''}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Khung giờ đã đặt:</span>
                <span style={{ fontWeight: '500' }}>
                  {new Date(selectedBooking.bookingDate).toLocaleDateString('vi-VN')} | {selectedBooking.startTime.substring(0, 5)} - {selectedBooking.endTime.substring(0, 5)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Tên người đặt:</span>
                <span style={{ fontWeight: '500' }}>{selectedBooking.user?.fullName || 'Không xác định'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Phương thức thanh toán:</span>
                <span style={{ fontWeight: '500' }}>{selectedBooking.paymentMethod === 'Momo' ? 'Ví MoMo (Quét QR)' : 'Thanh toán tại sân'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Thời gian đặt (CreatedAt):</span>
                <span style={{ fontWeight: '500' }}>{formatDateTime(selectedBooking.createdAt)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-muted)' }}>Trạng thái:</span>
                <span>{formatStatus(selectedBooking.status)}</span>
              </div>
            </div>

            {['Pending', 'Confirmed'].includes(selectedBooking.status) && (
              <div style={{ marginTop: '1.5rem' }}>
                {(() => {
                  const bookingDateTime = new Date(selectedBooking.bookingDate);
                  const [startH, startM] = selectedBooking.startTime.split(':');
                  bookingDateTime.setHours(parseInt(startH), parseInt(startM), 0);
                  const hoursDiff = (bookingDateTime - new Date()) / (1000 * 60 * 60);
                  
                  if (hoursDiff < 24) {
                    return (
                      <div style={{ padding: '1rem', background: 'var(--color-warning)', color: 'white', borderRadius: '8px', fontSize: '0.9rem', textAlign: 'center' }}>
                        ⚠️ Quá thời hạn tự hủy (yêu cầu trước 24h). Vui lòng liên hệ Hotline Chủ sân để hỗ trợ hủy/đổi lịch.
                      </div>
                    );
                  }
                  
                  return (
                    <button 
                      className="btn" 
                      style={{ width: '100%', background: 'var(--color-error)', color: 'white' }}
                      onClick={() => handleCancelBooking(selectedBooking.id)}
                    >
                      Hủy đặt sân (Miễn phí)
                    </button>
                  );
                })()}
              </div>
            )}

            <button 
              className="btn btn-primary" 
              style={{ width: '100%', marginTop: '2rem' }}
              onClick={() => setSelectedBooking(null)}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
