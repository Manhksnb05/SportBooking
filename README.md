# ⚽ SportBooking (SportBook)

> **Hệ thống đặt sân thể thao đa nền tảng (Web & Mobile)** tích hợp giữ chỗ thời gian thực qua **WebSocket (STOMP)** và **Trợ lý AI Tư vấn sân bãi & thời tiết** sử dụng **Google Gemini**.

![Java](https://img.shields.io/badge/Java-17-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL%20Server-2022%20(Docker)-CC2927?style=flat-square&logo=microsoftsqlserver&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?style=flat-square&logo=react&logoColor=black)
![Flutter](https://img.shields.io/badge/Flutter-3.x%20(Dart)-02569B?style=flat-square&logo=flutter&logoColor=white)
![Gemini AI](https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=flat-square&logo=google&logoColor=white)

---

## 📑 Mục lục

1. [Giới thiệu dự án](#-1-giới-thiệu-dự-án)
2. [Tính năng nổi bật](#-2-tính-năng-nổi-bật)
3. [Hình ảnh giao diện](#-3-hình-ảnh-giao-diện)
4. [Công nghệ & Kiến trúc hệ thống](#-4-công-nghệ--kiến-trúc-hệ-thống)
5. [Hướng dẫn cài đặt & khởi chạy](#-5-hướng-dẫn-cài-đặt--khởi-chạy)
6. [Hướng dẫn sử dụng](#-6-hướng-dẫn-sử-dụng)
7. [Tài liệu API (Swagger)](#-7-tài-liệu-api-swagger)

---

## 🎯 1. Giới thiệu dự án

**SportBooking (SportBook)** là nền tảng giúp người chơi dễ dàng tìm kiếm, kiểm tra khung giờ trống và đặt sân thể thao trực tuyến (Bóng đá, Cầu lông, Tennis, Bóng rổ...), đồng thời hỗ trợ chủ sân và quản trị viên vận hành hiệu quả trên cùng một hệ thống đồng bộ.

Dự án được xây dựng theo kiến trúc **Client–Server thống nhất**:
- **Backend RESTful API & WebSocket:** Xây dựng bằng **Java 17 + Spring Boot 3.3**, kết nối cơ sở dữ liệu **Microsoft SQL Server 2022** chạy trên **Docker**.
- **Ứng dụng Web:** Xây dựng bằng **React + Vite**, đầy đủ giao diện cho Khách hàng, Chủ sân và Quản trị viên (Admin).
- **Ứng dụng Mobile:** Xây dựng bằng **Flutter (Dart)** hỗ trợ Android / iOS / Web, kết nối trực tiếp chung Backend với bản Web — mọi thao tác đăng nhập, đặt sân, hủy lịch, hỏi AI hay gửi báo cáo sự cố đều **đồng bộ tức thời** giữa Web và App.

---

## ✨ 2. Tính năng nổi bật

### 👤 Dành cho Khách hàng (`USER`)
- **Xác thực & Bảo mật hiện đại:** Đăng ký/Đăng nhập bằng JWT (Access & Refresh Token), đăng nhập nhanh qua **Google OAuth 2.0**, hỗ trợ bảo mật 2 lớp **TOTP 2FA** (Google Authenticator) và quên mật khẩu qua Email SMTP.
- **Tìm kiếm & Khám phá sân:** Lọc theo môn thể thao, tên sân, khu vực; xem chi tiết giá thuê, đánh giá sao và danh sách sân con.
- **Đặt sân & Giữ chỗ thời gian thực (Realtime Slot Locking):**
  - Chọn khung giờ linh hoạt (mỗi slot 30 phút / 1 giờ).
  - Sử dụng **WebSocket (STOMP + SockJS)** để khóa tạm thời khung giờ đang được người khác chọn, tránh xung đột/đặt trùng lịch.
  - Tự động tính giá theo khung giờ thường / giờ cao điểm.
- **Thanh toán & Chính sách hủy lịch:** Hỗ trợ thanh toán tiền mặt tại sân hoặc ví điện tử **MoMo (Sandbox)**; cho phép khách hàng tự hủy lịch miễn phí trước giờ chơi **24 giờ**.
- **Trợ lý AI Tư vấn (Google Gemini RAG) & Thời tiết:** Hỏi đáp thông minh dựa trên dữ liệu sân thực tế trong database kết hợp dự báo thời tiết từ **Open-Meteo** để gợi ý khung giờ chơi phù hợp.
- **Tương tác & Hỗ trợ:** Đánh giá sân sau khi chơi, nhận thông báo trạng thái đơn đặt, gửi báo cáo sự cố kèm ảnh minh họa và theo dõi tiến độ xử lý.

### 🏟️ Dành cho Chủ sân / Đối tác (`OWNER`)
- Đăng ký trở thành đối tác chủ sân ngay trên hệ thống và chờ Admin phê duyệt.
- Quản lý danh sách cụm sân, sân con, bảng giá theo khung giờ và theo dõi lịch đặt của khách hàng.

### 🛡️ Dành cho Quản trị viên (`ADMIN`)
- **Dashboard Thống kê tổng quan:** Theo dõi tổng doanh thu, tổng lượt đặt sân, số sân đang hoạt động và biểu đồ doanh thu 7 ngày gần nhất.
- **Quản trị toàn diện:** Quản lý danh mục môn thể thao, quản lý sân bãi, quản lý tài khoản người dùng, phê duyệt yêu cầu đối tác và tiếp nhận/xử lý báo cáo sự cố.

---

## 🖼️ 3. Hình ảnh giao diện

### 🌐 Giao diện Web (React + Vite)

| Trang chủ & Tìm kiếm sân | Danh sách sân thể thao nổi bật |
| :---: | :---: |
| ![Web Home](docs/screenshots/web-home.png) | ![Web Venues](docs/screenshots/web-venues.png) |
| **Đặt sân & Giữ chỗ realtime (WebSocket)** | **Lịch sử đặt sân & Trợ lý AI Gemini** |
| ![Web Booking](docs/screenshots/web-booking.png) | ![Web History AI](docs/screenshots/web-history-ai.png) |
| **Báo cáo sự cố & Hỗ trợ khách hàng** | **Trang Quản trị hệ thống (Admin Dashboard)** |
| ![Web Incidents](docs/screenshots/web-incidents.png) | ![Web Admin](docs/screenshots/web-admin.png) |

### 📱 Giao diện Ứng dụng Mobile (Flutter + Dart — Đồng bộ với Web)

| Đăng nhập chung tài khoản Web | Màn hình Khám phá sân thể thao |
| :---: | :---: |
| ![Mobile Login](docs/screenshots/mobile-login.png) | ![Mobile Home](docs/screenshots/mobile-home.png) |
| **Đặt lịch sân & Gợi ý thời tiết AI** | **Lịch đặt sân đồng bộ trực tiếp với Web** |
| ![Mobile Booking](docs/screenshots/mobile-booking.png) | ![Mobile History](docs/screenshots/mobile-history.png) |
| **Trợ lý AI Tư vấn sân bãi (Gemini)** | **Hồ sơ cá nhân & Báo cáo sự cố đồng bộ** |
| ![Mobile AI Chat](docs/screenshots/mobile-ai-chat.png) | ![Mobile Profile Incidents](docs/screenshots/mobile-profile-incidents.png) |

---

## 🏗️ 4. Công nghệ & Kiến trúc hệ thống

### Công nghệ sử dụng (Tech Stack)

| Tầng hệ thống | Công nghệ |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot 3.3, Spring Data JPA, Spring Security (JWT + OAuth2), STOMP WebSocket, OpenAPI/Swagger |
| **Cơ sở dữ liệu** | Microsoft SQL Server 2022 chạy trên Docker (16 bảng chuẩn hóa, tự động khởi tạo dữ liệu mẫu `DataSeederService`) |
| **Web Frontend** | React, Vite, Axios, SockJS + STOMP.js, Recharts |
| **Mobile App** | Flutter 3, Dart 3, Material 3, `http`, `shared_preferences`, `url_launcher` |
| **Dịch vụ tích hợp** | Google Gemini API, Open-Meteo Weather API, Google OAuth 2.0, TOTP 2FA, MoMo Payment Sandbox, Gmail SMTP |

### Cấu trúc thư mục

```text
SportBooking/
├── backend/                     # Spring Boot 3.3 REST API, Security, WebSocket, AI & Payment Services
│   └── src/main/resources/
│       ├── application.yml                # Cấu hình chung (SQL Server, JPA, WebSocket...)
│       └── application-local.example.yml  # Mẫu cấu hình khóa bí mật (Gemini, Gmail, OAuth2...)
├── frontend/                    # Ứng dụng Web React + Vite
├── sportbook_mobile/            # Ứng dụng Mobile Flutter (Android / iOS / Web)
├── docs/screenshots/            # Ảnh chụp giao diện thực tế dùng trong tài liệu
├── docker-compose.yml           # Khởi tạo container SQL Server 2022 (port 1435:1433)
└── start.bat                    # Script khởi chạy nhanh Database + Backend + Web trên Windows
```

---

## 🚀 5. Hướng dẫn cài đặt & khởi chạy

### Yêu cầu môi trường
- **Java 17** & **Maven 3.9+**
- **Docker Desktop** (để chạy SQL Server 2022)
- **Node.js 18+** (cho Web Frontend)
- **Flutter 3.x** & Android Studio / Chrome (cho Mobile App)

### Bước 1: Clone dự án
```bash
git clone https://github.com/Manhksnb05/SportBooking.git
cd SportBooking
```

### Bước 2: Cấu hình khóa bí mật cục bộ (Tùy chọn cho AI Gemini, Email, Google OAuth)
Sao chép file cấu hình mẫu để tạo file `application-local.yml` (file này đã được đưa vào `.gitignore` để bảo mật):

```bash
cp backend/src/main/resources/application-local.example.yml backend/src/main/resources/application-local.yml
```
Mở `backend/src/main/resources/application-local.yml` và điền các khóa của bạn (nếu muốn dùng đầy đủ tính năng AI Gemini, gửi Email SMTP hoặc đăng nhập Google):
- `gemini.api-key`: API Key lấy tại [Google AI Studio](https://aistudio.google.com/)
- `spring.mail.username` & `spring.mail.password`: Email và App Password Gmail
- `google.client-id`: Client ID cho Google OAuth 2.0

### Bước 3: Khởi động Cơ sở dữ liệu (SQL Server trên Docker)
Mở **Docker Desktop**, sau đó chạy:
```bash
docker compose up -d
```
- Container `sportbook-sqlserver` sẽ chạy tại cổng **`1435`** (database: `SportBookDb`).
- Khi Backend khởi động lần đầu, `DataSeederService` sẽ tự động tạo sẵn các tài khoản mẫu, danh mục môn thể thao và sân thể thao mẫu.

### Bước 4: Khởi chạy Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
- Backend chạy tại: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### Bước 5: Khởi chạy Web Frontend (React + Vite)
Mở một cửa sổ Terminal mới:
```bash
cd frontend
npm install
npm run dev
```
- Truy cập Web tại: `http://localhost:5173`

> 💡 **Mẹo chạy nhanh trên Windows:** Sau khi mở Docker Desktop, bạn có thể nhấn đúp vào file `start.bat` ở thư mục gốc để tự động khởi động cả **SQL Server Docker + Backend + React Web**.

### Bước 6: Khởi chạy Ứng dụng Mobile (Flutter)
Mở một cửa sổ Terminal mới (đảm bảo Backend đang chạy ở cổng `8080`):
```bash
cd sportbook_mobile
flutter pub get

# Chạy trên máy ảo Android / điện thoại cắm cáp:
flutter run

# Hoặc chạy thử nhanh trên trình duyệt Chrome:
flutter run -d chrome
```

**Lưu ý cấu hình địa chỉ Server trên Mobile App:**
- **Android Emulator:** Tự động kết nối tới `http://10.0.2.2:8080`.
- **Flutter Web (Chrome/Edge):** Tự động kết nối tới `http://localhost:8080`.
- **Điện thoại thật (cùng mạng Wi-Fi):** Nhấn vào biểu tượng Server ở góc trên phải màn hình **Đăng nhập** (hoặc trong mục **Cá nhân → Cấu hình địa chỉ Server**) và nhập `http://<IP_MÁY_TÍNH>:8080`.

---

## 📖 6. Hướng dẫn sử dụng

### 🔑 Tài khoản mẫu được tạo sẵn

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (`ADMIN`)** | `manhksnb05@gmail.com` | `123456` | Toàn quyền quản trị Dashboard, sân bãi, danh mục, người dùng, đối tác, sự cố |
| **Khách hàng (`USER`)** | `khachhang1@gmail.com` | `User@123` | Tìm sân, đặt sân, hủy lịch, hỏi AI, đánh giá sân, báo cáo sự cố |

### 🏃 Luồng sử dụng cho Khách hàng (Web & Mobile)
1. **Đăng nhập / Đăng ký:** Truy cập Web (`http://localhost:5173`) hoặc mở App Flutter, đăng nhập bằng tài khoản khách hàng mẫu hoặc đăng ký tài khoản mới.
2. **Tìm kiếm & Chọn sân:** Tại trang **Trang chủ / Khám phá**, nhập tên sân hoặc chọn bộ lọc môn thể thao (*Bóng đá, Cầu lông, Tennis, Bóng rổ*), sau đó nhấn **Xem Chi Tiết & Đặt Sân**.
3. **Đặt lịch giữ chỗ realtime:**
   - Chọn **Ngày chơi** và **Sân con** (*Sân 1, Sân 2...*).
   - Xem **Gợi ý thời tiết từ AI** ngay trên màn hình đặt sân.
   - Chạm chọn các khung giờ còn trống (các ô màu xám là đã đặt, ô màu vàng là người khác đang giữ chỗ theo thời gian thực).
   - Chọn phương thức thanh toán (**Tiền mặt tại sân** hoặc **Ví MoMo**), nhập ghi chú (nếu có) và nhấn **Xác nhận đặt sân**.
4. **Quản lý lịch đặt & Hủy sân:** Vào mục **Lịch sử đặt sân** (Web) hoặc tab **Lịch đặt** (Mobile) để xem chi tiết giao dịch hoặc bấm **Hủy lịch** (áp dụng cho lịch còn cách giờ chơi trên 24 giờ).
5. **Hỏi Trợ lý AI Tư vấn:**
   - Trên **Web**: Nhấn nút biểu tượng chat màu xanh ở góc dưới bên phải màn hình.
   - Trên **Mobile**: Chọn tab **AI Tư vấn** ở thanh điều hướng dưới cùng.
   - Chọn câu hỏi gợi ý hoặc nhập trực tiếp (ví dụ: *"Hệ thống hiện có những sân nào?"*, *"Giá thuê sân bóng đá bao nhiêu?"*) để AI Gemini trả lời theo dữ liệu thực tế.
6. **Báo cáo sự cố & Hồ sơ:** Vào mục **Báo cáo sự cố** để gửi phản ánh về chất lượng sân/dịch vụ, hoặc vào **Hồ sơ** để cập nhật thông tin cá nhân và bật bảo mật 2 lớp (2FA).

### 🛠️ Luồng sử dụng cho Quản trị viên (Admin)
1. Đăng nhập trên Web bằng tài khoản Admin (`manhksnb05@gmail.com` / `123456`).
2. Nhấn mục **Admin** trên thanh điều hướng để mở bảng điều khiển **Quản trị hệ thống**.
3. Chuyển đổi giữa 6 tab quản trị:
   - **Tổng quan:** Xem tổng doanh thu, tổng lượt đặt, số sân hoạt động và biểu đồ doanh thu 7 ngày.
   - **Quản lý danh mục:** Thêm / sửa / xóa môn thể thao.
   - **Quản lý Sân bãi:** Xem, thêm mới hoặc cập nhật thông tin các cụm sân.
   - **Quản lý Người dùng:** Xem danh sách tài khoản, phân quyền hoặc khóa/mở khóa tài khoản.
   - **Duyệt Đối Tác:** Phê duyệt hoặc từ chối yêu cầu đăng ký làm chủ sân.
   - **Quản lý Sự Cố:** Xem phản hồi từ khách hàng và cập nhật trạng thái xử lý (*Đang xử lý / Đã giải quyết*).

### 🔄 Trải nghiệm đồng bộ Web ↔ Mobile
1. Đăng nhập cùng tài khoản `khachhang1@gmail.com` trên cả **Web** và **Mobile App**.
2. Thực hiện **đặt một khung giờ mới** hoặc **gửi báo cáo sự cố** trên Web.
3. Mở tab **Lịch đặt** hoặc **Cá nhân → Báo cáo sự cố** trên Mobile App (kéo xuống để làm mới nếu cần) — dữ liệu đơn đặt sân, trạng thái khung giờ đã khóa và phiếu sự cố sẽ hiển thị đồng nhất ngay lập tức.

---

## 📡 7. Tài liệu API (Swagger)

Khi Backend đang chạy, mở trình duyệt tại **`http://localhost:8080/swagger-ui.html`** để xem và kiểm thử trực tiếp toàn bộ API:

| Nhóm API | Đường dẫn cơ sở | Chức năng chính |
| :--- | :--- | :--- |
| **Auth** | `/api/auth/**` | Đăng ký, đăng nhập JWT, Refresh Token, Google OAuth2, 2FA TOTP, Quên mật khẩu |
| **Fields & Categories** | `/api/fields/**`, `/api/categories/**` | Danh sách sân, tìm kiếm/lọc sân, chi tiết sân con, đánh giá sân |
| **Bookings** | `/api/bookings/**` | Kiểm tra khung giờ trống, tạo đơn đặt sân, lịch sử đặt, hủy lịch trước 24h |
| **Realtime WebSocket** | `/ws` (STOMP) | Giữ chỗ / nhả chỗ khung giờ thời gian thực giữa nhiều người dùng |
| **AI & Weather** | `/api/ai/**` | Trợ lý chat Gemini RAG theo dữ liệu sân, phân tích thời tiết Open-Meteo |
| **Incidents & Notifications** | `/api/incidents/**`, `/api/notifications/**` | Gửi/xem báo cáo sự cố, trò chuyện hỗ trợ, thông báo hệ thống |
| **Admin & Owner** | `/api/admin/**`, `/api/owner/**` | Thống kê doanh thu, quản lý sân/người dùng/danh mục, duyệt đối tác |
