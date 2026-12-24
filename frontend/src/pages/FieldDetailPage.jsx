import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Clock, Info, Star, ChevronLeft, ChevronRight, CheckCircle, ExternalLink } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import ReviewSection from '../components/ReviewSection';

export default function FieldDetailPage() {
  const { id } = useParams();
  const [field, setField] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [activeOptionIndex, setActiveOptionIndex] = useState(0);
  const [reviewStats, setReviewStats] = useState({ rating: 5, count: 0 });

  const handleReviewsLoaded = (reviews) => {
    if (!reviews || reviews.length === 0) {
      setReviewStats({ rating: 5, count: 0 });
      return;
    }
    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    setReviewStats({
      rating: Math.round(avg * 10) / 10,
      count: reviews.length
    });
  };

  useEffect(() => {
    const fetchFieldDetails = async () => {
      try {
        const data = await axiosClient.get(`/Fields/${id}`);
        setField({
          ...data,
          ...data,
          rating: data.rating || 5.0,
          reviewCount: data.reviewCount || 0,
          mapEmbed: data.googleMapLink || "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3919.123456789!2d106.6666667!3d10.8000000!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTDCsDQ4JzAwLjAiTiAxMDbCsDQwJzAwLjAiRQ!5e0!3m2!1svi!2s!4v1620000000000!5m2!1svi!2s"
        });
      } catch (error) {
        console.error("Lỗi lấy thông tin sân: ", error);
      } finally {
        setLoading(false);
      }
    };
    fetchFieldDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="animate-fade-in">
        <div style={{ width: '100%', height: '400px', background: '#e2e8f0', borderRadius: 'var(--radius-xl)', animation: 'pulse 1.5s infinite', marginBottom: '2rem' }}></div>
        <div className="grid-cols-3">
          <div style={{ gridColumn: 'span 2' }}>
            <div style={{ width: '60%', height: '40px', background: '#e2e8f0', borderRadius: '4px', animation: 'pulse 1.5s infinite', marginBottom: '1rem' }}></div>
            <div style={{ width: '100%', height: '200px', background: '#e2e8f0', borderRadius: 'var(--radius-lg)', animation: 'pulse 1.5s infinite' }}></div>
          </div>
          <div>
             <div style={{ width: '100%', height: '300px', background: '#e2e8f0', borderRadius: 'var(--radius-lg)', animation: 'pulse 1.5s infinite' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (!field) return <div style={{ textAlign: 'center', padding: '3rem', fontSize: '1.2rem', color: 'var(--color-text-muted)' }}>Không tìm thấy thông tin sân.</div>;

  const getFullUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('/')) return 'https://localhost:7229' + url;
    if (url.startsWith('~')) return 'https://localhost:7229' + url.substring(1);
    return url;
  };

  // Determine active option for Multi-Sport Complex
  const fieldOptions = field.fieldOptions && field.fieldOptions.length > 0 ? field.fieldOptions : null;
  const activeOption = fieldOptions ? fieldOptions[activeOptionIndex] : null;

  let images = [];
  if (activeOption && activeOption.images && activeOption.images.length > 0) {
    images = activeOption.images.map(img => getFullUrl(img.url));
  } else if (field?.images?.length > 0) {
    images = field.images.map(img => getFullUrl(img.url));
  } else {
    images = [getFullUrl(field?.imageUrl) || "https://images.unsplash.com/photo-1574629810360-7efbbc0b89eb?auto=format&fit=crop&w=1200&q=80"];
  }

  const displayPrice = activeOption ? activeOption.price : field.price;

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  return (
    <div className="animate-fade-in">
      
      {/* Dynamic Tabs cho Sân Tổng Hợp */}
      {fieldOptions && (
        <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
          {fieldOptions.map((opt, idx) => (
            <button
              key={opt.id || idx}
              onClick={() => {
                setActiveOptionIndex(idx);
                setCurrentImageIndex(0);
              }}
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '20px',
                border: activeOptionIndex === idx ? 'none' : '1px solid var(--color-border)',
                background: activeOptionIndex === idx ? 'var(--color-primary)' : 'white',
                color: activeOptionIndex === idx ? 'white' : 'var(--color-text)',
                fontWeight: 'bold',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: activeOptionIndex === idx ? '0 4px 12px rgba(52, 211, 153, 0.3)' : 'none',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {activeOptionIndex === idx && <CheckCircle size={18} />}
              {opt.category?.name || (typeof opt.category === 'string' ? opt.category : 'Môn thể thao')}
            </button>
          ))}
        </div>
      )}

      {/* Hero Image / Carousel */}
      <div style={{ position: 'relative', marginBottom: '2.5rem', borderRadius: 'var(--radius-xl)', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
        <img 
          src={images[currentImageIndex]} 
          alt={field.name} 
          style={{ width: '100%', height: '450px', objectFit: 'cover', transition: 'opacity 0.3s ease-in-out' }} 
        />
        
        {images.length > 1 && (
          <>
            <button 
              onClick={prevImage}
              style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10, color: 'var(--color-secondary)' }}
            >
              <ChevronLeft size={24} />
            </button>
            <button 
              onClick={nextImage}
              style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10, color: 'var(--color-secondary)' }}
            >
              <ChevronRight size={24} />
            </button>
            <div style={{ position: 'absolute', bottom: '1rem', right: '2rem', display: 'flex', gap: '0.5rem', zIndex: 10 }}>
              {images.map((_, idx) => (
                <div 
                  key={idx} 
                  onClick={() => setCurrentImageIndex(idx)}
                  style={{ width: '10px', height: '10px', borderRadius: '50%', background: currentImageIndex === idx ? 'var(--color-primary)' : 'rgba(255,255,255,0.5)', cursor: 'pointer', transition: 'background 0.3s ease', boxShadow: '0 0 4px rgba(0,0,0,0.3)' }}
                />
              ))}
            </div>
          </>
        )}

        <div style={{ position: 'absolute', bottom: '2rem', left: '2rem', background: 'rgba(255, 255, 255, 0.95)', padding: '1rem 2rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)', maxWidth: '80%', zIndex: 10 }}>
          <span style={{ background: 'var(--color-primary-light)', color: 'white', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.875rem', fontWeight: 'bold', display: 'inline-block', marginBottom: '0.5rem' }}>
            {activeOption ? (activeOption.category?.name || (typeof activeOption.category === 'string' ? activeOption.category : 'Thể thao')) : (field.category?.name || 'Thể thao')}
          </span>
          <h1 style={{ fontSize: '2.5rem', color: 'var(--color-secondary)', fontWeight: '800', marginBottom: '0.5rem', lineHeight: 1.2 }}>{field.name}</h1>
          <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '1.1rem', margin: 0 }}>
            <MapPin size={18} /> {field.address || 'Đang cập nhật địa chỉ'}
          </p>
        </div>
      </div>
      
      <div className="grid-cols-3">
        <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Description */}
          <div className="card">
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: 'var(--color-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Info size={24} color="var(--color-primary)" /> Thông tin chi tiết
            </h2>
            <div style={{ color: 'var(--color-text)', lineHeight: '1.8', fontSize: '1.05rem' }}>
              <p>{field.description || 'Sân thể thao chất lượng cao, trang thiết bị hiện đại. Không gian rộng rãi, thoáng mát, phù hợp cho các giải đấu phong trào và luyện tập hàng ngày.'}</p>
            </div>
          </div>

          {/* Map */}
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid var(--color-border)' }}>
              <h2 style={{ fontSize: '1.5rem', color: 'var(--color-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={24} color="var(--color-primary)" /> Vị trí trên bản đồ
              </h2>
            </div>
            <div style={{ width: '100%', height: '350px', position: 'relative' }}>
              <a 
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(field.address || field.name)}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Nhấn để xem vị trí trên Google Maps"
                style={{
                  position: 'absolute',
                  top: '10px',
                  left: '10px',
                  background: 'white',
                  padding: '8px 12px',
                  borderRadius: '2px',
                  boxShadow: 'rgba(0, 0, 0, 0.3) 0px 1px 4px -1px',
                  color: '#1a73e8',
                  fontSize: '13px',
                  fontFamily: 'Roboto, Arial, sans-serif',
                  textDecoration: 'none',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  zIndex: 10
                }}
              >
                Mở trong Maps <ExternalLink size={14} />
              </a>
              <iframe 
                src={field.mapEmbed} 
                width="100%" 
                height="100%" 
                style={{ border: 0 }} 
                allowFullScreen="" 
                loading="lazy">
              </iframe>
            </div>
          </div>
          
          {/* Reviews */}
          <ReviewSection fieldId={field.id} onReviewsLoaded={handleReviewsLoaded} />
        </div>

        {/* Sidebar */}
        <div>
          <div className="card" style={{ position: 'sticky', top: '2rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--color-border)' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(245, 158, 11, 0.1)', color: 'var(--color-warning)', padding: '0.5rem 1rem', borderRadius: '20px', fontWeight: 'bold', marginBottom: '1rem' }}>
                <Star size={18} fill="currentColor" /> {reviewStats.count > 0 ? reviewStats.rating : 5}/5 ({reviewStats.count > 0 ? `${reviewStats.count} đánh giá` : 'Chưa có đánh giá'})
              </div>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>Giá thuê sân</h2>
              <div style={{ color: 'var(--color-success)', fontSize: '2.5rem', fontWeight: '800' }}>
                {displayPrice?.toLocaleString()}đ <span style={{ fontSize: '1rem', color: 'var(--color-text-muted)', fontWeight: 'normal' }}>/ giờ</span>
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-md)' }}>
                <Phone color="var(--color-primary)" size={24} />
                <div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 'bold' }}>LIÊN HỆ</p>
                  <p style={{ fontWeight: '600', color: 'var(--color-secondary)' }}>{field.contactPhone || '0909 123 456'}</p>
                </div>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-md)' }}>
                <Clock color="var(--color-primary)" size={24} />
                <div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 'bold' }}>GIỜ MỞ CỬA</p>
                  <p style={{ fontWeight: '600', color: 'var(--color-secondary)' }}>06:00 - 23:00 hàng ngày</p>
                </div>
              </div>
            </div>

            <Link 
              to={`/booking/${field.id}`} 
              state={{ activeOptionId: activeOption?.id }}
              className="btn btn-primary" 
              style={{ width: '100%', fontSize: '1.1rem', padding: '1rem', justifyContent: 'center' }}
            >
              ĐẶT SÂN NGAY
            </Link>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
      `}} />
    </div>
  );
}
