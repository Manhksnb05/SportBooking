import { useState, useEffect } from 'react';
import { Star, Send, Edit, Trash2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import axiosClient from '../api/axiosClient';
import useAuthStore from '../store/useAuthStore';
import { jwtDecode } from 'jwt-decode';
import { createPortal } from 'react-dom';

export default function ReviewSection({ fieldId, onReviewsLoaded }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newReview, setNewReview] = useState('');
  const [rating, setRating] = useState(5);
  const { isAuthenticated, token } = useAuthStore();
  
  const [isEditing, setIsEditing] = useState(false);
  const [editReviewId, setEditReviewId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteReviewId, setDeleteReviewId] = useState(null);

  // Extract userId directly from token to be absolutely safe (even if localStorage user object lacks id)
  const userId = token ? (jwtDecode(token)['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || jwtDecode(token).sub) : null;

  const fetchReviews = async () => {
    try {
      const data = await axiosClient.get(`/Reviews/field/${fieldId}`);
      const fetchedReviews = Array.isArray(data) ? data : (data?.$values || []);
      setReviews(fetchedReviews);
      if (onReviewsLoaded) onReviewsLoaded(fetchedReviews);
    } catch {
      setReviews([]);
      if (onReviewsLoaded) onReviewsLoaded([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [fieldId]);

  const handleEdit = (review) => {
    setIsEditing(true);
    setEditReviewId(review.id);
    setEditRating(review.rating);
    setEditComment(review.comment);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newReview.trim()) {
      toast.error('Vui lòng nhập nội dung đánh giá!');
      return;
    }

    const existingReview = reviews.find(r => r.userId === userId);
    if (existingReview) {
      toast.error(
        <div>
          <p style={{ margin: 0, marginBottom: '8px' }}>Bạn đã đánh giá sân này rồi. Vui lòng sửa đánh giá cũ.</p>
          <button 
            onClick={() => {
              toast.dismiss();
              handleEdit(existingReview);
            }} 
            style={{ padding: '6px 12px', background: 'var(--color-primary)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}
          >
            Sửa đánh giá
          </button>
        </div>,
        { autoClose: 5000, closeOnClick: false }
      );
      return;
    }

    try {
      await axiosClient.post(`/Reviews`, { fieldId, rating, comment: newReview });
      toast.success('Gửi đánh giá thành công!');
      setNewReview('');
      setRating(5);
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi gửi đánh giá');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editComment.trim()) {
      toast.error('Vui lòng nhập nội dung đánh giá!');
      return;
    }
    try {
      await axiosClient.put(`/Reviews/${editReviewId}`, { rating: editRating, comment: editComment });
      toast.success('Cập nhật đánh giá thành công!');
      setIsEditing(false);
      setEditReviewId(null);
      fetchReviews();
    } catch (err) {
      toast.error('Lỗi khi cập nhật đánh giá');
    }
  };

  const confirmDelete = (id) => {
    setDeleteReviewId(id);
    setShowDeleteModal(true);
  };

  const executeDelete = async () => {
    try {
      await axiosClient.delete(`/Reviews/${deleteReviewId}`);
      toast.success('Xóa đánh giá thành công!');
      setShowDeleteModal(false);
      setDeleteReviewId(null);
      fetchReviews();
    } catch {
      toast.error('Lỗi khi xóa đánh giá');
    }
  };

  if (loading) return <div>Đang tải đánh giá...</div>;

  // Sắp xếp: Đánh giá của user hiện tại lên đầu
  const sortedReviews = [...reviews].sort((a, b) => {
    if (a.userId === userId) return -1;
    if (b.userId === userId) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  return (
    <div className="card" style={{ position: 'relative' }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', color: 'var(--color-secondary)' }}>Đánh giá của người dùng ({reviews.length})</h2>
      
      {/* Review Form */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmit} style={{ marginBottom: '2rem', background: 'var(--color-background)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <p style={{ fontWeight: '500', marginBottom: '1rem' }}>Đánh giá của bạn:</p>
          <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '1rem' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <Star size={24} fill={star <= rating ? 'var(--color-warning)' : 'none'} color={star <= rating ? 'var(--color-warning)' : 'var(--color-text-muted)'} />
              </button>
            ))}
          </div>
          
          <div style={{ display: 'flex', gap: '1rem' }}>
            <input 
              type="text" 
              className="input-field" 
              placeholder="Chia sẻ trải nghiệm của bạn..." 
              value={newReview}
              onChange={(e) => setNewReview(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary">
              <Send size={18} /> Gửi
            </button>
          </div>
        </form>
      ) : (
        <div style={{ marginBottom: '2rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
          <p style={{ color: 'var(--color-text-muted)' }}>Vui lòng đăng nhập để gửi đánh giá.</p>
        </div>
      )}

      {/* Reviews List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {sortedReviews.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)' }}>Chưa có đánh giá nào.</p>
        ) : (
          sortedReviews.map(review => (
            <div key={review.id} style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '40px', height: '40px', background: 'var(--color-primary-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold' }}>
                    {review.userName ? review.userName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <h4 style={{ fontWeight: '600', color: 'var(--color-secondary)' }}>
                      {review.userName} 
                      {review.userId === userId && <span style={{fontSize: '0.75rem', background: 'var(--color-primary-light)', color: 'white', padding: '2px 6px', borderRadius: '10px', marginLeft: '6px'}}>Của bạn</span>}
                    </h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.2rem' }}>
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} fill={i < review.rating ? 'var(--color-warning)' : 'none'} color={i < review.rating ? 'var(--color-warning)' : 'var(--color-border)'} />
                  ))}
                </div>
              </div>
              <p style={{ color: 'var(--color-text)', marginTop: '0.5rem', marginLeft: '56px' }}>{review.comment}</p>
              
              {/* Nút thao tác của người dùng */}
              {isAuthenticated && review.userId === userId && (
                <div style={{ display: 'flex', gap: '1rem', marginLeft: '56px', marginTop: '0.5rem' }}>
                   <button onClick={() => handleEdit(review)} style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontSize: '0.85rem' }}>
                     <Edit size={14} /> Sửa
                   </button>
                   <button onClick={() => confirmDelete(review.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.85rem' }}>
                     <Trash2 size={14} /> Xóa
                   </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Edit Modal */}
      {isEditing && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', margin: '1rem', position: 'relative' }}>
            <button onClick={() => setIsEditing(false)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
              <X size={20} />
            </button>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', marginTop: 0 }}>Sửa đánh giá</h2>
            <form onSubmit={handleUpdate}>
              <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '1.5rem', justifyContent: 'center' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setEditRating(star)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    <Star size={32} fill={star <= editRating ? 'var(--color-warning)' : 'none'} color={star <= editRating ? 'var(--color-warning)' : 'var(--color-text-muted)'} />
                  </button>
                ))}
              </div>
              <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                <label className="input-label">Nội dung đánh giá</label>
                <textarea 
                  className="input-field" 
                  rows="4"
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  style={{ resize: 'vertical' }}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setIsEditing(false)}>Hủy</button>
                <button type="submit" className="btn btn-primary">Lưu thay đổi</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirm Modal */}
      {showDeleteModal && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '400px', margin: '1rem', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: 'var(--color-error)' }}>
              <Trash2 size={48} />
            </div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', marginTop: 0 }}>Xác nhận xóa</h2>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>Bạn có muốn xóa đánh giá không?</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button type="button" className="btn btn-outline" style={{ minWidth: '100px' }} onClick={() => setShowDeleteModal(false)}>Hủy</button>
              <button type="button" className="btn btn-primary" style={{ minWidth: '100px', background: 'var(--color-error)' }} onClick={executeDelete}>Xóa</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
