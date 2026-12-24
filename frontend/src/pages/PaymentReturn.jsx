import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle } from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function PaymentReturn() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing'); // processing, success, error
  const [message, setMessage] = useState('Đang xử lý kết quả thanh toán...');

  useEffect(() => {
    const processPayment = async () => {
      const resultCode = searchParams.get('resultCode');
      const orderId = searchParams.get('orderId'); // e.g., Booking_123 or just 123

      if (!resultCode || !orderId) {
        setStatus('error');
        setMessage('Không tìm thấy thông tin giao dịch hợp lệ.');
        return;
      }

      if (resultCode === '0') {
        try {


          // Gọi API xác nhận thanh toán MoMo (API mới của Backend)
          await axiosClient.post(`/Payments/momo-return`, { orderId, resultCode: parseInt(resultCode) });

          setStatus('success');
          setMessage('Thanh toán thành công! Sân của bạn đã được đặt và xác nhận.');
        } catch (err) {
          setStatus('error');
          setMessage('Thanh toán trên MoMo thành công nhưng có lỗi khi cập nhật hệ thống: ' + (err.response?.data?.message || err.message));
        }
      } else {
        setStatus('error');
        setMessage('Thanh toán bị hủy hoặc không thành công (Mã lỗi MoMo: ' + resultCode + ').');
      }
    };

    processPayment();
  }, [searchParams]);

  return (
    <div className="animate-fade-in" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
      <div className="card" style={{ padding: '3rem 2rem' }}>
        {status === 'processing' && (
          <>
            <div style={{ width: '60px', height: '60px', border: '4px solid var(--color-primary-light)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1.5rem' }}></div>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: 'var(--color-text)' }}>Đang kiểm tra...</h2>
            <p style={{ color: 'var(--color-text-muted)' }}>{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle size={80} color="var(--color-success)" style={{ margin: '0 auto 1.5rem' }} />
            <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem', color: 'var(--color-success)' }}>Tuyệt vời!</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', fontSize: '1.1rem' }}>{message}</p>
            <button className="btn btn-primary" onClick={() => navigate('/')} style={{ padding: '0.75rem 2rem' }}>
              Về Trang Chủ
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle size={80} color="var(--color-danger)" style={{ margin: '0 auto 1.5rem' }} />
            <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem', color: 'var(--color-danger)' }}>Giao dịch thất bại</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', fontSize: '1.1rem' }}>{message}</p>
            <button className="btn btn-primary" onClick={() => navigate('/')} style={{ padding: '0.75rem 2rem' }}>
              Về Trang Chủ
            </button>
          </>
        )}
      </div>
      <style>{`
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
