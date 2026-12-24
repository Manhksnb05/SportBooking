# SportBooking (SportBook)

Cross-platform **Sports Venue Booking System** (Web & Mobile) built with **Java 17 + Spring Boot 3**, **SQL Server on Docker**, **React (Vite)**, and **Flutter (Dart)** — featuring real-time slot locking over WebSocket (STOMP) and AI venue/weather consultation powered by Google Gemini.

## Architecture & Project Structure

```text
SportBooking/
├── backend/             # Java 17, Spring Boot 3, Spring Data JPA, Spring Security, STOMP WebSocket
├── frontend/            # React + Vite Web Application
├── sportbook_mobile/    # Flutter (Dart) Cross-platform Mobile App (Android / iOS / Web)
├── docker-compose.yml   # SQL Server 2022 container (port 1435)
└── start.bat            # Quick launcher for Docker DB + Backend + React Frontend
```

## Key Features

- **RESTful Backend & Containerized DB:** 16 normalized JPA entities on **SQL Server 2022 (Docker)** with automated `DataSeederService` and interactive **Swagger / OpenAPI** docs (`/swagger-ui.html`).
- **Real-time Slot Holding & Booking Engine:** **WebSocket (STOMP + SockJS)** broadcasts concurrent held slots across users, prevents overlapping bookings, supports dynamic peak-hour pricing, and enforces a 24-hour self-cancellation policy.
- **Authentication & Security:** **Spring Security** with **JWT Access & Refresh Tokens**, Role-Based Access Control (**RBAC**: `ADMIN`, `OWNER`, `USER`), **Google OAuth 2.0**, and **TOTP 2FA** (Google Authenticator).
- **AI Consultant (RAG) & Weather Advice:** Integrates **Google Gemini API** with live venue context from the database and **Open-Meteo** weather data for time-slot recommendations.
- **Payments, Reviews, Notifications & Incidents:** MoMo sandbox payment integration, SMTP email alerts, user reviews, real-time notifications, partner/owner registration approval, and customer incident reporting with support chat.
- **Unified Web & Mobile Sync:** Both React Web and Flutter Mobile connect to the same Spring Boot REST API so bookings, slot locks, profiles, reviews, and incidents synchronize instantly.

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Java 17, Spring Boot 3.3, Spring Data JPA, Spring Security, WebSocket (STOMP), OpenAPI/Swagger |
| **Database** | Microsoft SQL Server 2022 (Docker) |
| **Web Frontend** | React, Vite, Axios, SockJS + STOMP.js, Recharts |
| **Mobile App** | Flutter 3, Dart 3, Material 3, `http`, `shared_preferences`, `url_launcher` |
| **Integrations** | Google Gemini API, Open-Meteo API, Google OAuth 2.0, TOTP 2FA, MoMo Payment, SMTP Mail |

## Getting Started

### 1. Prerequisites
- Java 17 & Maven 3.9+
- Docker Desktop
- Node.js 18+ (for Web Frontend)
- Flutter 3.x (for Mobile App)

### 2. Configure Local Secrets (Optional for Email / Gemini AI / Google OAuth)
Copy `backend/src/main/resources/application-local.example.yml` to `backend/src/main/resources/application-local.yml` and fill in your credentials (this file is gitignored).

### 3. Start Database, Backend & Web
```bash
# 1. Start SQL Server on Docker (port 1435)
docker compose up -d

# 2. Run Spring Boot Backend (port 8080)
cd backend
mvn spring-boot:run

# 3. Run React Web Frontend (port 5173)
cd ../frontend
npm install
npm run dev
```

*(On Windows, you can also run `start.bat` after starting Docker Desktop).*

### 4. Run Flutter Mobile App
```bash
cd sportbook_mobile
flutter pub get
flutter run
```
- Android Emulator connects automatically to `http://10.0.2.2:8080`.
- Flutter Web connects to `http://localhost:8080`.
- Physical devices can update the Server URL directly from the Login or Profile screen.

### Default Seeded Accounts
- **Admin:** `manhksnb05@gmail.com` / `123456`
- **Customer:** `khachhang1@gmail.com` / `User@123`
