# Design Guidelines: Secure Messenger App

## 1. Brand Identity

**Purpose**: A privacy-first messaging app for small communities (50-100 users) requiring secure text and voice communication.

**Aesthetic Direction**: **Trustworthy Minimal** – Clean, focused interface with security-conscious design language. Uses deep blue-grays and shields/lock metaphors sparingly to convey protection without paranoia. Calm, professional, with subtle end-to-end encryption indicators.

**Memorable Element**: Every message/call UI element features a tiny encrypted badge (lock icon) that pulses green when E2EE is active, reinforcing security without overwhelming the interface.

## 2. Navigation Architecture

**Root Navigation**: Tab Bar (4 tabs)
- **Chats** (message-square icon): List of conversations
- **Contacts** (users icon): Contact directory
- **Calls** (phone icon): Call history
- **Profile** (user icon): Settings and account

**Core Action**: Floating Action Button for "New Message" (visible on Chats tab only)

## 3. Screen Specifications

### Authentication Stack
**Login Screen**
- Layout: Full-screen, centered content, scrollable
- Header: None (stack-only flow)
- Components:
  - App logo (top third)
  - Phone number input field with country code picker
  - "Send OTP" primary button
  - Privacy policy link (footer)
- Safe area insets: top: insets.top + Spacing.xl, bottom: insets.bottom + Spacing.xl

**OTP Verification Screen**
- Layout: Centered content
- Header: Back button (left)
- Components:
  - 6-digit OTP input (large, individual boxes)
  - Countdown timer (60s)
  - "Resend code" text button
  - "Verify" primary button
- Safe area insets: top: insets.top + Spacing.xl, bottom: insets.bottom + Spacing.xl

### Main Tabs

**Chats Tab**
- Layout: List, transparent header
- Header: "Chats" title, search icon (right)
- Components:
  - Search bar (expandable from header)
  - Conversation cards (avatar, name, last message preview, timestamp, unread badge, encrypted indicator)
  - Empty state: "No conversations yet" with illustration
  - Floating Action Button (bottom-right, elevated)
- Safe area insets: bottom: tabBarHeight + Spacing.xl, top: headerHeight + Spacing.xl
- Visual feedback: Card press shows subtle background color change

**Chat Detail Screen** (modal stack)
- Layout: Scrollable message list, fixed input bar
- Header: Contact avatar + name (center), back (left), phone icon (right)
- Components:
  - Message bubbles (sender: right-aligned, receiver: left-aligned)
  - Each bubble shows encrypted badge (lock, 12x12px)
  - Input bar: text field, attachment icon, send button
  - Typing indicator (animated dots)
- Safe area insets: bottom: insets.bottom + Spacing.md, top: headerHeight
- Visual feedback: Send button scales on press

**Contacts Tab**
- Layout: Alphabetical list, transparent header
- Header: "Contacts" title, add-user icon (right)
- Components:
  - Alphabetical section headers
  - Contact cards (avatar, name, status indicator: online/offline dot)
  - Empty state: "No contacts" with illustration
- Safe area insets: bottom: tabBarHeight + Spacing.xl, top: headerHeight + Spacing.xl

**Calls Tab**
- Layout: List, transparent header
- Header: "Call History" title
- Components:
  - Call log items (avatar, name, call type icon, duration, timestamp)
  - Icons: incoming-green, outgoing-blue, missed-red
  - Empty state: "No call history" with illustration
- Safe area insets: bottom: tabBarHeight + Spacing.xl, top: headerHeight + Spacing.xl

**Active Voice Call Screen** (full-screen modal)
- Layout: Centered content, non-scrollable
- Header: None
- Components:
  - Large contact avatar (center-top)
  - Contact name
  - Call timer
  - Encrypted indicator (lock + "End-to-end encrypted" text)
  - Control buttons (mute, speaker, end call – red circular)
- Background: Subtle gradient matching primary color
- Safe area insets: top: insets.top + Spacing.xl, bottom: insets.bottom + Spacing.xl

**Profile Tab**
- Layout: Scrollable form, transparent header
- Header: "Profile" title
- Components:
  - User avatar (large, centered, tappable)
  - Display name (editable)
  - Phone number (read-only)
  - Settings sections:
    - Notifications (toggle)
    - Privacy (nested screen)
    - Security (nested: backup keys)
    - About
  - Log out button (destructive color)
- Safe area insets: bottom: tabBarHeight + Spacing.xl, top: headerHeight + Spacing.xl

## 4. Color Palette

- **Primary**: #1B4965 (Deep trustworthy blue)
- **Primary Light**: #5FA8D3 (Accents, links)
- **Background**: #F8F9FA (Soft white)
- **Surface**: #FFFFFF (Cards, inputs)
- **Surface Secondary**: #E8EAED (Message bubbles – receiver)
- **Text Primary**: #1A1D1F
- **Text Secondary**: #6C757D
- **Border**: #D1D5DB
- **Success**: #10B981 (Online status, encrypted indicator)
- **Warning**: #F59E0B
- **Destructive**: #EF4444 (End call, delete)
- **Sender Bubble**: #1B4965 (Primary)
- **Receiver Bubble**: #E8EAED

## 5. Typography

**Font**: **Inter** (Google Font) – designed for UI clarity at small sizes
- **Display**: 28px, Bold (screen titles)
- **Heading**: 20px, Semibold (section headers)
- **Body**: 16px, Regular (messages, descriptions)
- **Caption**: 14px, Regular (timestamps, metadata)
- **Label**: 12px, Medium (badges, small labels)

## 6. Assets to Generate

1. **icon.png** – App icon featuring abstract shield + message bubble symbol, primary color, WHERE USED: Device home screen
2. **splash-icon.png** – Same as app icon, WHERE USED: Launch screen
3. **empty-chats.png** – Illustration of two overlapping message bubbles with lock symbol, soft colors, WHERE USED: Chats tab empty state
4. **empty-contacts.png** – Illustration of outlined contact book, WHERE USED: Contacts tab empty state
5. **empty-calls.png** – Illustration of phone with sound waves, WHERE USED: Calls tab empty state
6. **welcome-security.png** – Illustration of shield with checkmark, WHERE USED: Onboarding/first launch
7. **avatar-default-1.png** – Geometric avatar (blue circle), WHERE USED: Default user avatar option
8. **avatar-default-2.png** – Geometric avatar (teal square), WHERE USED: Default user avatar option
9. **avatar-default-3.png** – Geometric avatar (purple hexagon), WHERE USED: Default user avatar option