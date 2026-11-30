# EcoTrack — Community Environmental Operations Platform

Smart civic reporting system connecting Residents, City Administrators, and Field Workers to resolve environmental issues in real time.

---

## ⚡ Quick Start

### 1. Backend (`/server`)
```bash
cd server
npm install
npm run seed      # Populates initial admin & sample data
npm start         # Runs API on http://localhost:5000
```

### 2. Frontend (`/client`)
```bash
cd client
npm install
npm run dev       # Opens Web App on http://localhost:5173
```

---

## 🔑 Login & Accounts

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@ecotrack.org` | (configured in `.env` / seed) | Operations Command Dashboard, Worker Dispatch, Triage |
| **Citizen** | *Self-register via "Create Account"* | (your password) | Report hazards, track remediation, city leaderboard |
| **Field Worker** | *Created by Admin in Worker portal* | (assigned password) | View assigned tasks, mark in-progress & resolved |

---

## 🔄 End-to-End Workflow Guide

```
[Citizen files Report] ──► Status: Pending Verification
           │
           ▼
[Admin verifies & assigns Worker] ──► Status: Assigned
           │
           ▼
[Worker begins remediation] ──► Status: In Progress
           │
           ▼
[Worker cleans site & clicks Resolve] ──► Status: Resolved (+50 Eco-Points to Citizen)
           │
           ▼
[Quality Check] ──► Satisfied (Closed) OR Reopened if problem remains
```

### 1. Citizen: Report an Environmental Hazard
1. Log in (or click **Create Account** to register with your locality/ward).
2. Click **Report issue** in the top bar.
3. Select category (*Garbage Dumping, Clogged Sewage, Toxic Smoke, Water Pollution*), severity, and location/map pin.
4. Click **Submit Report**. Status becomes **`Pending Verification`**.

### 2. Admin: Verify and Dispatch Worker
1. Log in at `admin@ecotrack.org`.
2. Go to **Operations Command** dashboard or **Incident Triage**.
3. Click **Triage / Review** on the incoming report.
4. Click **Verify Report** (moves to **`Verified`**).
5. Select an available officer from the dropdown and click **Assign to Officer** (moves to **`Assigned`**).

### 3. Field Worker: Clean Site & Resolve
1. Log in with worker credentials.
2. Open **Active Work Orders** to see newly assigned jobs.
3. When arriving at the location, click **Start Remediation** (moves to **`In Progress`**).
4. After completing the cleanup, click **Mark as Resolved**, enter resolution notes, and confirm (moves to **`Resolved`**).
5. **The reporting citizen automatically receives +50 Eco-Points.**

### 4. Verification & Reopen
- Citizen tracks progress in **My Reports**.
- If the issue was not properly cleaned, citizen or admin can click **Request Review / Reopen Issue** (moves to **`Reopened`** for re-dispatch).

### 5. Special Waste Collection
- Citizens click **Collection** to request pickup for E-Waste, bulky furniture, or construction debris.
- Admins schedule a date and truck under **Waste Collections**.
- Drivers collect items and mark them **`Collected`**.

### 6. City Leaderboard
- Citizens click **Leaderboard** in the top menu to view live citizen rankings and honor badge tiers (*Green Sentinel* → *Eco Guardian* → *Sustainability Champion* → *Eco Earth Pioneer*).
