import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Star, Activity } from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function HomePage() {
  const [fields, setFields] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sportFilter, setSportFilter] = useState('');

  useEffect(() => {
    const fetchFields = async () => {
      try {
        const [fieldsData, catData] = await Promise.all([
          axiosClient.get('/Fields'),
          axiosClient.get('/Categories')
        ]);
        const fieldList = Array.isArray(fieldsData) ? fieldsData : (fieldsData?.$values || []);
        const mappedFields = fieldList.map(f => {
          const options = Array.isArray(f.fieldOptions) ? f.fieldOptions : (f.fieldOptions?.$values || []);
          const firstOption = options.length > 0 ? options[0] : null;
          const categoryIds = options
            .map(o => o.category?.id ?? o.categoryId)
            .filter(id => id !== null && id !== undefined)
            .map(id => id.toString());
          return {
            ...f,
            price: firstOption ? firstOption.price : 0,
            categoryId: firstOption ? (firstOption.category?.id ?? firstOption.categoryId ?? null) : null,
            categoryIds,
            category: firstOption ? firstOption.category : null
          };
        });
        setFields(mappedFields);
        const catList = Array.isArray(catData) ? catData : (catData?.$values || []);
        setCategories(catList);
      } catch (error) {
        console.error('Lỗi khi lấy danh sách sân:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchFields();
  }, []);

  const filteredFields = fields.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (sportFilter === '' ||
      (f.categoryIds && f.categoryIds.includes(sportFilter)) ||
      (f.categoryId && f.categoryId.toString() === sportFilter))
  );

  const getImageUrl = (field) => {
    let url = field.imageUrl;
    if (field.images && field.images.length > 0) {
      url = field.images[0].url;
    }
    if (!url) return "https://images.unsplash.com/photo-1574629810360-7efbbc0b89eb?auto=format&fit=crop&w=800&q=80";
    if (url.startsWith('/')) return 'http://localhost:8080' + url;
    if (url.startsWith('~')) return 'http://localhost:8080' + url.substring(1);
    return url;
  };

  return (
    <div className="animate-fade-in" style={{ width: '100%' }}>
      {/* Hero Section */}
      <div style={{ 
        background: 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary-light))', 
        borderRadius: 'var(--radius-xl)',
        padding: '4rem 2rem',
        color: 'white',
        textAlign: 'center',
        marginBottom: '3rem',
        boxShadow: 'var(--shadow-premium)'
      }}>
        <h1 style={{ fontSize: '3.5rem', fontWeight: '800', marginBottom: '1.5rem', textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          Tìm Kiếm Sân Chơi Lý Tưởng
        </h1>
        <p style={{ fontSize: '1.25rem', opacity: 0.9, maxWidth: '700px', margin: '0 auto 2.5rem' }}>
          Hệ thống đặt sân thể thao nhanh chóng, tiện lợi với hàng trăm sân bóng, cầu lông, tennis chất lượng cao quanh bạn.
        </p>

        {/* Search Bar Container */}
        <div style={{ 
          background: 'white', 
          padding: '0.5rem', 
          borderRadius: 'var(--radius-lg)', 
          display: 'flex', 
          maxWidth: '800px', 
          margin: '0 auto',
          boxShadow: 'var(--shadow-lg)'
        }}>
          <div style={{ display: 'flex', flex: 1, alignItems: 'center', padding: '0 1rem', borderRight: '1px solid var(--color-border)' }}>
            <Search color="var(--color-text-muted)" size={20} />
            <input 
              type="text" 
              placeholder="Nhập tên sân bạn muốn tìm..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ border: 'none', width: '100%', padding: '0.75rem', outline: 'none', fontSize: '1rem', color: 'var(--color-secondary)' }}
            />
          </div>
          <div style={{ display: 'flex', flex: 1, alignItems: 'center', padding: '0 1rem' }}>
            <Activity color="var(--color-text-muted)" size={20} />
            <select 
              value={sportFilter}
              onChange={e => setSportFilter(e.target.value)}
              style={{ border: 'none', width: '100%', padding: '0.75rem', outline: 'none', fontSize: '1rem', color: 'var(--color-secondary)', background: 'transparent' }}
            >
              <option value="">Tất cả danh mục</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary" style={{ padding: '0 2rem', borderRadius: 'var(--radius-md)' }}>
            Tìm Ngay
          </button>
        </div>
      </div>

      {/* Featured Fields Section */}
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h2 style={{ fontSize: '2rem', color: 'var(--color-secondary)', fontWeight: 'bold' }}>Sân Thể Thao Nổi Bật</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>Khám phá các sân được đánh giá tốt nhất</p>
        </div>
      </div>

      {loading ? (
        <div className="grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="card" style={{ padding: 0, overflow: 'hidden', height: '400px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ background: '#e2e8f0', width: '100%', height: '200px', animation: 'pulse 1.5s infinite' }}></div>
              <div style={{ padding: '1.5rem', flex: 1 }}>
                <div style={{ background: '#e2e8f0', width: '30%', height: '20px', marginBottom: '1rem', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                <div style={{ background: '#e2e8f0', width: '80%', height: '24px', marginBottom: '1rem', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                <div style={{ background: '#e2e8f0', width: '50%', height: '20px', marginBottom: '2rem', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                <div style={{ background: '#e2e8f0', width: '100%', height: '40px', borderRadius: 'var(--radius-md)', animation: 'pulse 1.5s infinite' }}></div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid-cols-3">
          {filteredFields.length === 0 ? (
            <div style={{ gridColumn: 'span 3', textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)', background: 'white', borderRadius: 'var(--radius-lg)' }}>
              Không tìm thấy sân phù hợp với điều kiện của bạn.
            </div>
          ) : (
            filteredFields.map(field => (
              <div key={field.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                <div style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.9)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 'bold', boxShadow: 'var(--shadow-sm)', zIndex: 10 }}>
                  <Star size={16} fill="var(--color-warning)" color="var(--color-warning)" />
                  <span>{field.rating || "5.0"}</span>
                </div>
                <img 
                  src={getImageUrl(field)} 
                  alt={field.name} 
                  style={{ width: '100%', height: '220px', objectFit: 'cover', transition: 'transform var(--transition-normal)' }} 
                  onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
                  onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                />
                <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', background: 'white', zIndex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span style={{ background: 'var(--color-primary-light)', color: 'white', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                      {field.category?.name || 'Thể thao'}
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--color-secondary)', fontWeight: '700' }}>
                    {field.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                    <MapPin size={16} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{field.address || 'Quận 1, TP.HCM'}</span>
                  </div>
                  <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', flex: 1 }}>
                    Giá từ: <strong style={{ color: 'var(--color-success)', fontSize: '1.25rem' }}>{field.price?.toLocaleString()}đ</strong><span style={{fontSize: '0.8rem'}}>/giờ</span>
                  </p>
                  
                  <Link to={`/field/${field.id}`} className="btn btn-primary" style={{ width: '100%' }}>
                    Xem Chi Tiết & Đặt Sân
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}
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
