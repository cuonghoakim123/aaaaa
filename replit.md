# SecureChat - Ứng dụng Chat Bảo Mật

## Tổng quan
SecureChat là ứng dụng nhắn tin và gọi thoại bảo mật, được thiết kế cho nhóm nhỏ 50-100 người dùng. Ứng dụng chạy trên cả Android và iOS thông qua React Native/Expo.

## Trạng thái hiện tại
- **Backend API hoàn chỉnh**: PostgreSQL + Express với đầy đủ CRUD
- **Real-time**: WebSocket cho nhận tin nhắn tức thì
- **OTP Demo mode**: Chấp nhận bất kỳ mã 6 số (Twilio integration khả dụng cho SMS thật)

## Kiến trúc

### Backend (Express.js)
- server/index.ts: Server chính với CORS, body parsing
- server/routes.ts: Tất cả API endpoints + WebSocket
- server/storage.ts: DatabaseStorage class với Drizzle ORM
- server/db.ts: PostgreSQL connection pool

### Database Schema (shared/schema.ts)
- **users**: id, phone, name, avatar, status, isOnline, lastSeen
- **contacts**: userId, contactUserId, nickname
- **conversations**: id, type (direct/group), name, avatar
- **conversation_participants**: conversationId, userId, lastReadAt
- **messages**: conversationId, senderId, content, type, isEncrypted
- **call_logs**: callerId, receiverId, type, status, duration
- **sessions**: userId, token, expiresAt
- **otp_codes**: phone, code, expiresAt, verified

### API Endpoints

#### Authentication
- POST /api/auth/request-otp - Yêu cầu OTP {phone}
- POST /api/auth/verify-otp - Xác thực OTP {phone, code, name?}
- POST /api/auth/logout - Đăng xuất
- GET /api/auth/me - Lấy thông tin user hiện tại
- PUT /api/auth/profile - Cập nhật profile

#### Contacts
- GET /api/contacts - Danh sách liên hệ
- POST /api/contacts - Thêm liên hệ {phone, nickname?}
- DELETE /api/contacts/:contactUserId - Xóa liên hệ
- GET /api/users/search?phone=xxx - Tìm user theo SĐT

#### Conversations
- GET /api/conversations - Danh sách cuộc trò chuyện
- POST /api/conversations/direct - Tạo/lấy conversation 1-1 {userId}
- GET /api/conversations/:id - Chi tiết conversation

#### Messages
- GET /api/conversations/:id/messages - Lấy tin nhắn
- POST /api/conversations/:id/messages - Gửi tin nhắn {content, type}
- POST /api/conversations/:id/read - Đánh dấu đã đọc

#### Calls
- GET /api/calls - Lịch sử cuộc gọi
- POST /api/calls - Tạo log cuộc gọi

### WebSocket
- Path: /ws?token=xxx
- Events: new_message, incoming_call, ping/pong

### Frontend (React Native/Expo)
- client/screens/: Màn hình app
- client/components/: UI components
- client/context/: AuthContext
- client/lib/: API client, storage
- client/navigation/: React Navigation
- client/constants/: Theme, colors

## Chạy ứng dụng
1. Backend: npm run server:dev (port 5000)
2. Frontend: npm run expo:dev (port 8081)
3. Database: npm run db:push (push schema)
4. Quét QR code với Expo Go để test trên thiết bị

## Tính năng đã hoàn thành
- Đăng nhập bằng số điện thoại + OTP
- Nhắn tin 1-1 real-time với WebSocket
- Quản lý danh bạ (thêm, xóa, tìm kiếm)
- Lịch sử cuộc trò chuyện
- Indicator mã hóa E2EE (UI)
- Giao diện gọi thoại (UI demo)
- Profile cá nhân

## Ghi chú

### SMS OTP thật
Để gửi OTP qua SMS, tích hợp Twilio connector trong Replit.

### WebRTC cho gọi thoại
Cần STUN/TURN server để triển khai gọi thoại thật.

## Cập nhật gần đây
- 23/01/2026: Tích hợp PostgreSQL database với Drizzle ORM
- 23/01/2026: Thêm WebSocket cho real-time messaging
- 23/01/2026: Hoàn thành API backend cho auth, contacts, conversations, messages
