-- =========================================================================
-- Office Visitor and Meeting Management System (OVMS) - Database Schema
-- Target RDBMS: PostgreSQL / Supabase
-- =========================================================================

DROP TABLE IF EXISTS "Notifications" CASCADE;
DROP TABLE IF EXISTS "MeetingAttendees" CASCADE;
DROP TABLE IF EXISTS "Meetings" CASCADE;
DROP TABLE IF EXISTS "Visitors" CASCADE;
DROP TABLE IF EXISTS "Rooms" CASCADE;
DROP TABLE IF EXISTS "Users" CASCADE;

CREATE TABLE "Users" (
    "UserId" SERIAL PRIMARY KEY,
    "FullName" VARCHAR(150) NOT NULL,
    "Email" VARCHAR(150) UNIQUE NOT NULL,
    "PasswordHash" VARCHAR(255) NOT NULL,
    "Role" VARCHAR(50) NOT NULL DEFAULT 'Employee',
    "Department" VARCHAR(100) NULL,
    "Designation" VARCHAR(100) NULL,
    "Phone" VARCHAR(50) NULL,
    "AvatarUrl" VARCHAR(500) NULL,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "UpdatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "Rooms" (
    "RoomId" SERIAL PRIMARY KEY,
    "RoomName" VARCHAR(100) NOT NULL,
    "Location" VARCHAR(150) NOT NULL,
    "Capacity" INTEGER NOT NULL DEFAULT 6,
    "Amenities" VARCHAR(300) NULL,
    "IsAvailable" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "Visitors" (
    "VisitorId" SERIAL PRIMARY KEY,
    "FullName" VARCHAR(150) NOT NULL,
    "Email" VARCHAR(150) NOT NULL,
    "Phone" VARCHAR(50) NOT NULL,
    "Company" VARCHAR(150) NULL,
    "GovtIdNumber" VARCHAR(100) NULL,
    "Address" VARCHAR(250) NULL,
    "PhotoUrl" VARCHAR(500) NULL,
    "QrCodeKey" VARCHAR(100) NULL,
    "CreatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "Meetings" (
    "MeetingId" SERIAL PRIMARY KEY,
    "Title" VARCHAR(200) NOT NULL,
    "Description" TEXT NULL,
    "HostId" INTEGER NOT NULL REFERENCES "Users"("UserId") ON DELETE CASCADE,
    "RoomId" INTEGER NULL REFERENCES "Rooms"("RoomId") ON DELETE SET NULL,
    "MeetingType" VARCHAR(50) NOT NULL DEFAULT 'Meeting',
    "StartTime" TIMESTAMP NOT NULL,
    "EndTime" TIMESTAMP NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Scheduled',
    "VideoCallUrl" VARCHAR(500) NULL,
    "CreatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "UpdatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "MeetingAttendees" (
    "AttendeeId" SERIAL PRIMARY KEY,
    "MeetingId" INTEGER NOT NULL REFERENCES "Meetings"("MeetingId") ON DELETE CASCADE,
    "VisitorId" INTEGER NOT NULL REFERENCES "Visitors"("VisitorId") ON DELETE CASCADE,
    "PassCode" VARCHAR(50) NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Invited',
    "CheckInTime" TIMESTAMP NULL,
    "CheckOutTime" TIMESTAMP NULL,
    "BadgeIssued" BOOLEAN NOT NULL DEFAULT FALSE,
    "BadgeNumber" VARCHAR(50) NULL,
    "Remarks" VARCHAR(500) NULL,
    "CreatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "Notifications" (
    "NotificationId" SERIAL PRIMARY KEY,
    "UserId" INTEGER NOT NULL REFERENCES "Users"("UserId") ON DELETE CASCADE,
    "Title" VARCHAR(200) NOT NULL,
    "Message" TEXT NOT NULL,
    "NotificationType" VARCHAR(50) NOT NULL DEFAULT 'System',
    "IsRead" BOOLEAN NOT NULL DEFAULT FALSE,
    "CreatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Seed Demo Data
INSERT INTO "Users" ("FullName", "Email", "PasswordHash", "Role", "Department", "Designation", "Phone", "AvatarUrl")
VALUES
('Washi Mazumder', 'washi@sage.com', 'hashed_pass_123', 'Admin', 'Product Management', 'Lead Product Manager', '+8801700000001', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'),
('Barbara Gordon', 'barbara@sage.com', 'hashed_pass_123', 'Employee', 'Design & UI/UX', 'Senior Designer', '+8801700000002', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150'),
('Sarah Connor', 'sarah.reception@sage.com', 'hashed_pass_123', 'Receptionist', 'Operations', 'Front Desk Lead', '+8801700000003', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150'),
('Alex Mercer', 'alex@sage.com', 'hashed_pass_123', 'Employee', 'Engineering', 'Tech Lead', '+8801700000004', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150');

INSERT INTO "Rooms" ("RoomName", "Location", "Capacity", "Amenities")
VALUES
('Zoom Innovation Lab', 'Floor 3, East Wing', 12, '4K Display, Polycom Video Bar, Dual Whiteboard'),
('Boardroom 775', '775 Rolling Green Rd, Level 4', 20, '4K Conference Setup, Smart Mic, Presentation Hub'),
('Creative UI Studio', 'Floor 2, Creative Hub', 8, 'Interactive Touch Board, Dual Monitors'),
('Focus Room A', 'Floor 1, West Wing', 4, 'Video Conferencing Pod, Soundproof Glass');

INSERT INTO "Visitors" ("FullName", "Email", "Phone", "Company", "GovtIdNumber", "Address")
VALUES
('Michael Vance', 'michael.vance@techcorp.com', '+1-555-0199', 'TechCorp Solutions', 'NID-98321045', 'Silicon Plaza, Floor 5'),
('Elena Rostova', 'elena@novadesign.io', '+1-555-0288', 'Nova Design Co.', 'NID-88219432', 'Austin, TX'),
('David Kim', 'david.k@vanguard.org', '+1-555-0377', 'Vanguard Media', 'NID-77218321', 'Seattle, WA');

INSERT INTO "Meetings" ("Title", "Description", "HostId", "RoomId", "MeetingType", "StartTime", "EndTime", "Status", "VideoCallUrl")
VALUES
('Marketing Strategy Meeting', 'Quarterly roadmap sync and marketing review', 1, 1, 'Meeting', NOW() + INTERVAL '2 hours', NOW() + INTERVAL '3 hours', 'Scheduled', 'https://zoom.us/j/984218321'),
('Creative UI Workshop', 'Design system alignment & component handoff session', 2, 2, 'Workshop', NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 2 hours', 'Scheduled', 'https://meet.google.com/abc-defg-hij'),
('Independence Day Observance', 'Office closed for national holiday', 1, NULL, 'Holiday', '2026-10-05 09:00:00', '2026-10-05 18:00:00', 'Scheduled', NULL),
('Annual Product Keynote Prep', 'Review deck and demo walkthrough with executive guests', 1, 2, 'Event', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 3 hours', 'Scheduled', NULL);

INSERT INTO "MeetingAttendees" ("MeetingId", "VisitorId", "PassCode", "Status", "BadgeIssued", "BadgeNumber")
VALUES
(1, 1, 'PASS-9821', 'Approved', TRUE, 'BDG-001'),
(2, 2, 'PASS-4412', 'Invited', FALSE, NULL),
(4, 3, 'PASS-7731', 'Approved', TRUE, 'BDG-003');

INSERT INTO "Notifications" ("UserId", "Title", "Message", "NotificationType", "IsRead")
VALUES
(1, 'Upcoming Meeting Alert', 'Marketing Strategy Meeting will start in 2 hours in Zoom Innovation Lab.', 'MeetingInvite', FALSE),
(1, 'Visitor Pre-Registration', 'Michael Vance has registered and accepted your meeting invite.', 'VisitorArrival', FALSE),
(2, 'Room Booking Confirmed', 'Boardroom 775 booked for Creative UI Workshop.', 'System', TRUE);
