import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Calendar, Clock, CreditCard, Info, Sparkles, Map } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import axiosClient from '../api/axiosClient';

// Helper to generate timeslots from 06:00 to 22:00 in 30-min blocks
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

// Helper to parse "HH:mm" to minutes
const parseTime = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

// Check if a 30-min slot is booked based on backend data (NOW INCLUDES SUB-COURT LOGIC)
const isSlotBooked = (subCourtId, slot, bookedRanges) => {
  const [slotStartStr, slotEndStr] = slot.split(' - ');
  const slotStart = parseTime(slotStartStr);
  const slotEnd = parseTime(slotEndStr);

  return bookedRanges.some(range => {
    const rSubId = range.subCourtId ?? range.SubCourtId;
    if (rSubId && rSubId !== subCourtId) return false;
    
    const rawStart = range.startTime ?? range.StartTime;
    const rawEnd = range.endTime ?? range.EndTime;
    if (!rawStart || !rawEnd) return false;
    const rStart = parseTime(String(rawStart).substring(0, 5));
    const rEnd = parseTime(String(rawEnd).substring(0, 5));
    // Intersection condition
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

const isSlotInPast = (slot, selectedDate) => {
  if (!selectedDate) return false;
  const todayStr = getLocalTodayString();
  if (selectedDate < todayStr) return true;
  
  if (selectedDate === todayStr) {
    const slotStartStr = slot.split(' - ')[0]; 
    const [slotH, slotM] = slotStartStr.split(':').map(Number);
    const now = new Date();
    const currentTotalMins = now.getHours() * 60 + now.getMinutes();
    const slotTotalMins = slotH * 60 + slotM;
    return slotTotalMins <= currentTotalMins;
  }
  return false;
};

export default function BookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const activeOptionId = location.state?.activeOptionId;

  const [field, setField] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [selectedDate, setSelectedDate] = useState(() => {
    return sessionStorage.getItem(`booking_${id}_date`) || getLocalTodayString();
  });
  
  // NEW STATE FOR SUB-COURT
  const [selectedSubCourtId, setSelectedSubCourtId] = useState(() => {
    const saved = sessionStorage.getItem(`booking_${id}_subCourt`);
    return saved ? parseInt(saved, 10) : null;
  });
  
  const [selectedSlots, setSelectedSlots] = useState(() => {
    const saved = sessionStorage.getItem(`booking_${id}_slots`);
    return saved ? JSON.parse(saved) : [];
  });

  // Save to sessionStorage whenever they change
  useEffect(() => {
    sessionStorage.setItem(`booking_${id}_date`, selectedDate);
  }, [id, selectedDate]);

  useEffect(() => {
    sessionStorage.setItem(`booking_${id}_slots`, JSON.stringify(selectedSlots));
  }, [id, selectedSlots]);

  useEffect(() => {
    if (selectedSubCourtId) sessionStorage.setItem(`booking_${id}_subCourt`, selectedSubCourtId);
    else sessionStorage.removeItem(`booking_${id}_subCourt`);
  }, [id, selectedSubCourtId]);

  // Clear sessionStorage when user navigates away from the page
  useEffect(() => {
    return () => {
      if (!window.location.pathname.includes(`/booking/${id}`)) {
        sessionStorage.removeItem(`booking_${id}_date`);
        sessionStorage.removeItem(`booking_${id}_slots`);
        sessionStorage.removeItem(`booking_${id}_subCourt`);
      }
    };
  }, [id]);

  const [bookedRanges, setBookedRanges] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [aiAdvice, setAiAdvice] = useState('');
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [lastAdviceStartTime, setLastAdviceStartTime] = useState('');

  const { register, handleSubmit } = useForm({
    defaultValues: {
      paymentMethod: 'at_field',
      note: ''
    }
  });

  const myClientIdRef = useRef(`web_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);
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
        console.log("Connected to BookingHub via STOMP");
        setIsConnected(true);
        client.subscribe('/topic/held-slots-update', (msg) => {
          const allHeld = JSON.parse(msg.body);
          setOtherUsersHeldSlots(
            allHeld
              .filter(h => h.connectionId !== myClientIdRef.current)
              .map(h => h.key)
          );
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
      const subId = selectedSubCourtId ? parseInt(selectedSubCourtId, 10) : 0;
      const payload = {
        clientId: myClientIdRef.current,
        subCourtId: subId,
        date: selectedDate || "",
        slots: selectedSlots,
        isOwner: false
      };
      stompClient.publish({
        destination: '/app/updateHeldSlots',
        body: JSON.stringify(payload)
      });
    }
  }, [selectedSlots, selectedSubCourtId, selectedDate, stompClient, isConnected]);
  // 1. Fetch Field Details
  useEffect(() => {
    const fetchField = async () => {
      try {
        const data = await axiosClient.get(`/Fields/${id}`);
        setField({
           ...data,
           price: data.price || 150000 
        });
      } catch (error) {
        console.error("Lỗi lấy thông tin sân: ", error);
        toast.error("Không thể tải thông tin sân.");
      } finally {
        setLoading(false);
      }
    };
    fetchField();
  }, [id]);

  // 2. Fetch Booked Slots when Date changes
  useEffect(() => {
    if (!selectedDate) return;
    const fetchBookedSlots = async () => {
      setLoadingSlots(true);
      try {
        const data = await axiosClient.get(`/Bookings/available-slots?fieldId=${id}&date=${selectedDate}`);
        const booked = Array.isArray(data) ? data : (data?.$values || []);
        setBookedRanges(booked);
      } catch (error) {
        console.error("Lỗi lấy giờ trống: ", error);
        setBookedRanges([]);
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchBookedSlots();
  }, [selectedDate, id]);

  // Determine SubCourts
  const activeOption = field?.fieldOptions?.find(opt => opt.id === activeOptionId) || field?.fieldOptions?.[0];
  const subCourts = activeOption?.subCourts || [];
  
  const displayPrice = activeOption ? activeOption.price : (field?.price || 150000);

  // 3. Fetch AI Advice
  useEffect(() => {
    if (!selectedDate || selectedSlots.length === 0 || !field) {
      return;
    }

    const sortedSelected = [...selectedSlots].sort((a, b) => ALL_SLOTS.indexOf(a) - ALL_SLOTS.indexOf(b));
    const startTimeStr = sortedSelected[0].split(' - ')[0] + ':00'; 

    if (startTimeStr === lastAdviceStartTime) return;

    const fetchAdvice = async () => {
      setLoadingAdvice(true);
      setLastAdviceStartTime(startTimeStr);
      try {
        const sportType = activeOption?.category?.name || (typeof activeOption?.category === 'string' ? activeOption.category : null) || field.category?.name || "thể thao";
        
        // Mock available slots string
        const availableSlots = ALL_SLOTS.filter(s => !isSlotBooked(selectedSubCourtId, s, bookedRanges) && !isSlotInPast(s, selectedDate)).join(', ');
        
        const res = await axiosClient.get(`/AI/advice?sportType=${encodeURIComponent(sportType)}&date=${selectedDate}&startTime=${startTimeStr}&availableSlots=${encodeURIComponent(availableSlots)}`);
        setAiAdvice(res.advice);
      } catch (err) {
        console.error("Lỗi lấy tư vấn AI:", err);
        setAiAdvice("Không thể tải tư vấn thời tiết từ AI lúc này.");
      } finally {
        setLoadingAdvice(false);
      }
    };

    const timeoutId = setTimeout(() => {
      fetchAdvice();
    }, 2000);

    return () => clearTimeout(timeoutId);
  }, [selectedDate, selectedSlots, field, lastAdviceStartTime, bookedRanges, activeOption, selectedSubCourtId]);

  // AUTO SCROLL TO CURRENT TIME IF TODAY
  useEffect(() => {
    if (selectedDate === getLocalTodayString() && subCourts.length > 0 && !loadingSlots) {
      setTimeout(() => {
        const now = new Date();
        const currentTotalMins = now.getHours() * 60 + now.getMinutes();

        let targetIndex = 0;
        let found = false;
        for (let i = 0; i < ALL_SLOTS.length; i++) {
          const slotStartStr = ALL_SLOTS[i].split(' - ')[0];
          const [h, m] = slotStartStr.split(':').map(Number);
          if (h * 60 + m >= currentTotalMins) {
            targetIndex = i;
            found = true;
            break;
          }
        }
        
        if (!found) {
          targetIndex = ALL_SLOTS.length - 1;
        }

        const containers = document.querySelectorAll('.timeslot-container');
        containers.forEach(container => {
          const buttons = container.querySelectorAll('button');
          if (buttons[targetIndex]) {
            const btn = buttons[targetIndex];
            container.scrollTo({ 
              top: btn.offsetTop - 8, // 8px for the top padding so it doesn't stick exactly to the edge
              behavior: 'smooth' 
            });
          }
        });
      }, 100);
    }
  }, [selectedDate, subCourts, loadingSlots]);
  const handleSlotClick = (scId, slot) => {
    // Nếu chọn sang sân khác, reset lại mảng giờ
    if (selectedSubCourtId !== scId) {
      setSelectedSubCourtId(scId);
      setSelectedSlots([slot]);
      return;
    }

    if (selectedSlots.length === 0) {
      setSelectedSlots([slot]);
      return;
    }

    const slotIndex = ALL_SLOTS.indexOf(slot);
    const selectedIndices = selectedSlots.map(s => ALL_SLOTS.indexOf(s)).sort((a, b) => a - b);
    
    // Bỏ chọn nếu nằm ở 2 đầu
    if (selectedSlots.includes(slot)) {
      if (slotIndex === selectedIndices[0] || slotIndex === selectedIndices[selectedIndices.length - 1]) {
        setSelectedSlots(selectedSlots.filter(s => s !== slot));
        if (selectedSlots.length === 1) setSelectedSubCourtId(null); // Bỏ chọn hoàn toàn
      } else {
        setSelectedSlots([slot]);
      }
      return;
    }

    // Nếu liền kề thì thêm vào
    if (slotIndex === selectedIndices[0] - 1 || slotIndex === selectedIndices[selectedIndices.length - 1] + 1) {
      setSelectedSlots([...selectedSlots, slot]);
    } else {
      setSelectedSlots([slot]);
    }
  };

  const onSubmit = async (formData) => {
    if (!selectedDate || selectedSlots.length === 0 || !selectedSubCourtId) {
      toast.warning("Vui lòng chọn ngày và khung giờ trên một sân cụ thể để đặt.");
      return;
    }

    const conflict = selectedSlots.some(slot => otherUsersHeldSlots.includes(`${selectedSubCourtId}_${selectedDate}_${slot}`));
    if (conflict) {
      toast.error("Khung giờ bạn đang chọn vừa bị Chủ sân khóa hoặc người khác giữ chỗ. Vui lòng chọn giờ khác.");
      return;
    }

    const sortedSelected = [...selectedSlots].sort((a, b) => ALL_SLOTS.indexOf(a) - ALL_SLOTS.indexOf(b));
    const startTime = sortedSelected[0].split(' - ')[0] + ':00';
    const endTime = sortedSelected[sortedSelected.length - 1].split(' - ')[1] + ':00';

    try {
      const payload = {
        subCourtId: selectedSubCourtId, // API MỚI DÙNG subCourtId
        fieldId: parseInt(id), // Giữ lại cho tương thích ngược nếu cần
        bookingDate: selectedDate,
        startTime: startTime,
        endTime: endTime,
        paymentMethod: formData.paymentMethod,
        note: formData.note
      };
      
      const bookingRes = await axiosClient.post('/Bookings', payload);
      const bookingId = bookingRes.id; 
      
      if (formData.paymentMethod === 'momo') {
        toast.info("Đang chuyển hướng sang trang thanh toán MoMo...");
        try {
          const paymentRes = await axiosClient.post(`/Payments/create-url/${bookingId}`);
          if (paymentRes.payUrl) {
            window.location.assign(paymentRes.payUrl);
            return;
          }
        } catch (momoError) {
          try {
             await axiosClient.put(`/Bookings/${bookingId}/cancel`);
          } catch (cancelErr) {
             console.error("Rollback failed", cancelErr);
          }
          const errorMsg = momoError.response?.data?.message || 'Lỗi kết nối MoMo';
          toast.error("Không thể tạo link thanh toán MoMo. " + errorMsg);
          return; 
        }
      }

      toast.success("Đặt sân thành công!");
      navigate('/history'); // Redirect to history page makes more sense now
    } catch (error) {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra khi đặt sân.');
    }
  };

  const calculateTotalPrice = () => {
    if (selectedSlots.length === 0) return 0;
    let total = 0;
    selectedSlots.forEach(slot => {
      const [startStr] = slot.split(' - ');
      const slotTime = parseTime(startStr);
      
      let isPeak = false;
      if (activeOption?.peakStartTime && activeOption?.peakEndTime && activeOption?.peakHourPrice) {
        const peakStart = parseTime(activeOption.peakStartTime.substring(0, 5));
        const peakEnd = parseTime(activeOption.peakEndTime.substring(0, 5));
        
        if (slotTime >= peakStart && slotTime < peakEnd) {
          isPeak = true;
        }
      }
      
      if (isPeak) {
        total += activeOption.peakHourPrice / 2;
      } else {
        total += displayPrice / 2;
      }
    });
    
    return total;
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem' }}>Đang tải thông tin...</div>;
  if (!field) return <div style={{ textAlign: 'center', padding: '3rem' }}>Sân không tồn tại.</div>;

  const totalPrice = calculateTotalPrice();

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--color-secondary)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        Đặt sân: <span style={{ color: 'var(--color-primary)' }}>{field.name}</span>
      </h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Map size={18} /> {activeOption?.category?.name || (typeof activeOption?.category === 'string' ? activeOption.category : null) || field.category?.name || 'Môn thể thao'} - Giá: {displayPrice.toLocaleString()}đ/giờ 
        {activeOption?.peakStartTime && (
          <span style={{ color: 'var(--color-warning)', fontWeight: 'bold', marginLeft: '0.5rem' }}>
            (Giờ Vàng {activeOption.peakStartTime.substring(0,5)}-{activeOption.peakEndTime.substring(0,5)}: {activeOption.peakHourPrice.toLocaleString()}đ/giờ)
          </span>
        )}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="grid-cols-3" style={{ gap: '2rem' }}>
        
        {/* Left Column: Date & Time Grid (Takes up 2 columns space) */}
        <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={20} color="var(--color-primary)" /> Chọn ngày
            </h2>
            <input 
              type="date" 
              className="input-field" 
              style={{ maxWidth: '300px' }}
              value={selectedDate} 
              onChange={(e) => {
                const selected = e.target.value;
                if (selectedDate !== selected) {
                  setSelectedDate(selected);
                  setSelectedSlots([]);
                  setSelectedSubCourtId(null);
                }
              }} 
              onBlur={(e) => {
                const selected = e.target.value;
                const today = getLocalTodayString();
                if (selected && selected < today) {
                  toast.error("Không thể chọn ngày trong quá khứ!");
                  setSelectedDate('');
                  setSelectedSlots([]);
                  setSelectedSubCourtId(null);
                }
              }}
              min={getLocalTodayString()} 
            />
          </div>

          <div className="card" style={{ padding: '1.5rem', flex: 1, overflow: 'hidden' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={20} color="var(--color-primary)" /> Chọn Lịch & Sân (Block 30 phút)
            </h2>
            
            {!selectedDate ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)', background: 'var(--color-background)', borderRadius: 'var(--radius-md)' }}>
                Vui lòng chọn ngày trước để xem khung giờ trống.
              </div>
            ) : loadingSlots ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                Đang kiểm tra khung giờ...
              </div>
            ) : subCourts.length === 0 ? (
              <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--color-warning)', background: '#fffbeb', borderRadius: 'var(--radius-md)', border: '1px dashed #fcd34d' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', marginBottom: '0.5rem' }}>Sân này hiện đang cập nhật hệ thống sân con.</h3>
                <p style={{ margin: 0 }}>Vui lòng quay lại sau khi Chủ sân đã hoàn tất cấu hình!</p>
              </div>
            ) : (
              // Multi-column Time Grid
              <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
                {subCourts.map(sc => (
                  <div key={sc.id} style={{ flex: '1', minWidth: '160px' }}>
                    <h3 style={{ 
                      textAlign: 'center', 
                      background: 'var(--color-secondary)', 
                      color: 'white', 
                      padding: '0.75rem', 
                      borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
                      margin: 0,
                      fontSize: '1rem'
                    }}>
                      {sc.name}
                    </h3>
                    <div className="timeslot-container" style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      gap: '0.5rem', 
                      background: '#f8fafc', 
                      padding: '0.75rem', 
                      border: '1px solid #e2e8f0', 
                      borderTop: 'none',
                      borderRadius: '0 0 var(--radius-md) var(--radius-md)',
                      maxHeight: '400px',
                      overflowY: 'auto',
                      position: 'relative'
                    }}>
                      {ALL_SLOTS.map(slot => {
                        const isBooked = isSlotBooked(sc.id, slot, bookedRanges);
                        const isPast = isSlotInPast(slot, selectedDate);
                                                        const isSelected = selectedSubCourtId === sc.id && selectedSlots.includes(slot);
                        const isHeldByOther = otherUsersHeldSlots.includes(`${sc.id}_${selectedDate}_${slot}`) && !isSelected;
                        const isDisabled = isBooked || isPast || isHeldByOther;
                        
                        return (
                          <button
                            key={`${sc.id}-${slot}`}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handleSlotClick(sc.id, slot)}
                            style={{
                              padding: '0.5rem',
                              borderRadius: 'var(--radius-md)',
                              border: isDisabled ? (isHeldByOther ? '1px solid #fcd34d' : '1px solid var(--color-border)') : (isSelected ? '2px solid var(--color-primary)' : '1px solid var(--color-primary-light)'),
                              background: isDisabled ? (isHeldByOther ? '#fef3c7' : '#e2e8f0') : (isSelected ? 'var(--color-primary)' : 'white'),
                              color: isDisabled ? (isHeldByOther ? '#b45309' : '#94a3b8') : (isSelected ? 'white' : 'var(--color-text)'),
                              cursor: isDisabled ? 'not-allowed' : 'pointer',
                              fontWeight: isSelected ? 'bold' : 'normal',
                              transition: 'all 0.15s ease',
                              textDecoration: (isBooked || isPast) ? 'line-through' : 'none',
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
            )}
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '1.5rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><div style={{ width: 12, height: 12, border: '1px solid var(--color-primary-light)', borderRadius: 2 }}></div> Trống</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><div style={{ width: 12, height: 12, background: 'var(--color-primary)', borderRadius: 2 }}></div> Đang chọn</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><div style={{ width: 12, height: 12, background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 2 }}></div> Người khác đang chọn</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><div style={{ width: 12, height: 12, background: '#e2e8f0', border: '1px solid var(--color-border)', borderRadius: 2 }}></div> Đã đặt / Quá giờ</div>
            </div>

            {selectedSlots.length > 0 && (
              <div className="animate-fade-in" style={{ marginTop: '1.5rem', padding: '1rem', background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', borderRadius: 'var(--radius-md)', border: '1px solid #bbf7d0' }}>
                <h3 style={{ fontSize: '1rem', color: 'var(--color-primary-dark)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Sparkles size={18} color="var(--color-primary)" /> Phân tích Thời tiết & Gợi ý từ AI
                </h3>
                {loadingAdvice ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>AI đang phân tích dữ liệu thời tiết...</div>
                ) : (
                  <p style={{ fontSize: '0.95rem', color: 'var(--color-text)', lineHeight: 1.6, margin: 0 }}>
                    {aiAdvice.split('\n').map((line, i) => (
                      <span key={i}>{line.replace(/\*/g, '')}<br /></span>
                    ))}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Order Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div className="card" style={{ padding: '1.5rem', background: 'var(--color-surface)', border: '2px solid var(--color-primary-light)', position: 'sticky', top: '2rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CreditCard size={20} color="var(--color-primary)" /> Tổng Kết
            </h2>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', color: 'var(--color-text)' }}>
              <span>Giá thuê:</span>
              <span style={{ fontWeight: '600' }}>{displayPrice.toLocaleString()}đ / giờ</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', color: 'var(--color-text)' }}>
              <span>Sân đã chọn:</span>
              <span style={{ fontWeight: '600', color: 'var(--color-primary)' }}>
                {selectedSubCourtId ? subCourts.find(sc => sc.id === selectedSubCourtId)?.name : 'Chưa chọn'}
              </span>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', color: 'var(--color-text)' }}>
              <span>Thời lượng:</span>
              <span style={{ fontWeight: '600' }}>{selectedSlots.length * 0.5} giờ</span>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', color: 'var(--color-text)' }}>
              <span>Khung giờ:</span>
              <span style={{ fontWeight: '600', fontSize: '0.9rem', textAlign: 'right', maxWidth: '150px' }}>
                {selectedSlots.length > 0 
                  ? (() => {
                      const sorted = [...selectedSlots].sort((a, b) => ALL_SLOTS.indexOf(a) - ALL_SLOTS.indexOf(b));
                      const start = sorted[0].split(' - ')[0];
                      const end = sorted[sorted.length - 1].split(' - ')[1];
                      return `${start} - ${end}`;
                    })()
                  : 'Chưa chọn'
                }
              </span>
            </div>
            
            <hr style={{ border: 'none', borderTop: '1px dashed var(--color-border)', margin: '1rem 0' }} />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>TỔNG CỘNG:</span>
              <span style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--color-success)' }}>
                {totalPrice.toLocaleString()}đ
              </span>
            </div>

            <div className="input-group">
              <label className="input-label" style={{ fontWeight: '600' }}>Phương thức thanh toán</label>
              <select {...register('paymentMethod')} className="input-field" style={{ background: '#f8fafc', fontWeight: '500' }}>
                <option value="momo">Ví MoMo (Quét QR)</option>
                <option value="at_field">Thanh toán tại sân (Tiền mặt)</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label" style={{ fontWeight: '600' }}>Ghi chú thêm</label>
              <textarea 
                {...register('note')}
                className="input-field" 
                placeholder="Mượn bóng, áo bip..."
                style={{ minHeight: '80px', resize: 'vertical' }}
              />
            </div>

            <div style={{ background: 'rgba(52, 211, 153, 0.1)', padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <Info size={18} color="var(--color-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={{ fontSize: '0.85rem', color: 'var(--color-primary-dark)', margin: 0 }}>
                Kiểm tra kỹ thông tin sân, giờ giấc trước khi thanh toán. Có thể hủy miễn phí trước 2 tiếng.
              </p>
            </div>

            <button type="submit" disabled={selectedSlots.length === 0} className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', opacity: selectedSlots.length === 0 ? 0.5 : 1 }}>
              XÁC NHẬN ĐẶT SÂN
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
