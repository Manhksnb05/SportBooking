import { useState, useEffect } from 'react';
import { Camera, Image as ImageIcon, X, Send, AlertTriangle, MessageCircle } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { toast } from 'react-toastify';
import IncidentChatModal from './IncidentChatModal';

export default function IncidentManager() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [chatIncidentId, setChatIncidentId] = useState(null);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);

  useEffect(() => {
    fetchIncidents();
  }, []);

  const fetchIncidents = async () => {
    try {
      const data = await axiosClient.get('/Incidents/my-incidents');
      setIncidents(Array.isArray(data) ? data : (data?.$values || []));
    } catch (error) {
      console.error("Lỗi lấy danh sách sự cố", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    let validFiles = [];
    let hasError = false;

    selectedFiles.forEach(file => {
      // 5MB = 5 * 1024 * 1024
      if (file.size > 5242880) {
        toast.error(`Ảnh "${file.name}" vượt quá dung lượng 5MB!`);
        hasError = true;
      } else {
        validFiles.push(file);
      }
    });

    if (!hasError) {
      setFiles(prev => [...prev, ...validFiles]);
    }
    
    // Reset file input so same file can be selected again if needed
    e.target.value = null;
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.warning('Vui lòng nhập tiêu đề và nội dung.');
      return;
    }

    setSubmitting(true);
    const formData = new FormData();
    formData.append("Title", title);
    formData.append("Description", description);
    
    files.forEach(f => {
      formData.append("Images", f);
    });

    try {
      // Using axiosClient but overriding headers to let browser set boundary for multipart
      await axiosClient.post('/Incidents', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success('Gửi báo cáo sự cố thành công!');
      
      // Reset form
      setTitle('');
      setDescription('');
      setFiles([]);
      
      // Reload list
      fetchIncidents();
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi gửi báo cáo.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatStatus = (status) => {
    switch(status) {
      case 'Pending': return <span style={{ color: 'var(--color-warning)', fontWeight: 'bold' }}>Chờ xử lý</span>;
      case 'Processing': return <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>Đang xử lý</span>;
      case 'Resolved': return <span style={{ color: 'var(--color-success)', fontWeight: 'bold' }}>Đã giải quyết</span>;
      default: return <span style={{ fontWeight: 'bold' }}>{status}</span>;
    }
  };

  return (
    <div style={{ marginTop: '2rem' }}>
      <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        
        {/* Form Gửi Báo Cáo */}
        <div style={{ flex: '1 1 350px', background: 'var(--color-background)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-secondary)' }}>
            <AlertTriangle /> Gửi Báo Cáo Sự Cố
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
            Nếu bạn gặp vấn đề về sân bãi, dịch vụ hoặc giao dịch, vui lòng gửi phản hồi tại đây.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="input-group">
              <label className="input-label">Tiêu đề</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="VD: Đèn sân 2 không sáng" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            
            <div className="input-group">
              <label className="input-label">Mô tả chi tiết</label>
              <textarea 
                className="input-field" 
                rows="4" 
                placeholder="Mô tả cụ thể vấn đề bạn gặp phải..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Hình ảnh đính kèm (Tối đa 5MB/ảnh)</label>
              <div style={{ border: '2px dashed var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.5rem', textAlign: 'center', background: 'white', cursor: 'pointer', position: 'relative' }}>
                <Camera size={32} color="var(--color-text-muted)" style={{ margin: '0 auto 0.5rem' }} />
                <span style={{ color: 'var(--color-primary)', fontWeight: '500' }}>Tải ảnh lên</span>
                <input 
                  type="file" 
                  multiple 
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                />
              </div>

              {files.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
                  {files.map((f, idx) => (
                    <div key={idx} style={{ position: 'relative', width: '60px', height: '60px', border: '1px solid var(--color-border)', borderRadius: '8px', overflow: 'hidden' }}>
                      <img src={URL.createObjectURL(f)} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button 
                        type="button" 
                        onClick={() => removeFile(idx)}
                        style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--color-error)', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer' }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={submitting}
              style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}
            >
              <Send size={18} /> {submitting ? 'Đang gửi...' : 'Gửi Báo Cáo'}
            </button>
          </form>
        </div>

        {/* Danh sách Lịch sử Báo Cáo */}
        <div style={{ flex: '1 1 400px' }}>
          <h3 style={{ marginTop: 0, marginBottom: '1.5rem', color: 'var(--color-secondary)' }}>Lịch sử báo cáo</h3>
          
          {loading ? (
            <p style={{ color: 'var(--color-text-muted)' }}>Đang tải...</p>
          ) : incidents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-text-muted)', background: '#fafafa', borderRadius: '8px' }}>
              <ImageIcon size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
              <p>Bạn chưa gửi báo cáo nào.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '600px', overflowY: 'auto', paddingRight: '0.5rem' }}>
              {incidents.map(inc => (
                <div key={inc.id} style={{ border: '1px solid var(--color-border)', padding: '1rem', borderRadius: 'var(--radius-md)', background: 'white' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{inc.title}</h4>
                    <span style={{ fontSize: '0.9rem' }}>{formatStatus(inc.status || 'Pending')}</span>
                  </div>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: '0 0 1rem 0' }}>
                    {inc.description}
                  </p>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      Gửi lúc: {new Date(inc.createdAt).toLocaleString('vi-VN')}
                    </span>
                    
                    {inc.incidentImages && inc.incidentImages.length > 0 && (
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', alignSelf: 'center', marginRight: '0.25rem' }}>
                          Đính kèm {inc.incidentImages.length} ảnh
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Nút Chat hỗ trợ */}
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed var(--color-border)', display: 'flex', justifyContent: 'flex-end' }}>
                    <button 
                      onClick={() => setChatIncidentId(inc.id)}
                      className="btn btn-outline"
                      style={{ padding: '0.4rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}
                    >
                      <MessageCircle size={16} /> Chat hỗ trợ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {chatIncidentId && (
        <IncidentChatModal 
          incidentId={chatIncidentId} 
          onClose={() => setChatIncidentId(null)} 
        />
      )}
    </div>
  );
}
