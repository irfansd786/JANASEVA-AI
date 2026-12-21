# JANASEVA AI — Competition Demo Guide (Innovision AP 2026)

This 5-minute script walks judges through the full end-to-end **Report → Resolve → Verify → Prevent** lifecycle using **three browser tabs** communicating live via shared browser state.

---

## Setup Before Presenting

Open **3 separate browser tabs** (same browser profile):

1. **Tab 1 — Citizen Portal:** Open `/` → Select **Telugu (తెలుగు)** → Login with Mobile `9000000001` and OTP `123456`.
2. **Tab 2 — Government Officer Portal:** Open `/officer/login` → Auto-fill (`officer@janaseva.example` / `Officer@123`) → Sign In.
3. **Tab 3 — Super Admin Portal:** Open `/admin/login` → Auto-fill (`admin@janaseva.example` / `Admin@123`) → Sign In.

*(Each tab keeps its own independent role session while syncing complaints, tasks, evidence, and notifications live!)*

---

## Live Demo Scenario: Recurring Drainage Overflow in Kothapeta, Guntur

1. **Citizen (Tab 1) — Report in Telugu:**
   - Show the accessible Citizen Home screen (friendly family photo, large **Speak your problem** microphone button, Take Photo, Type Problem, Track Complaint).
   - Open **Speak your problem** (`/citizen/report/voice`). Use your mic or click the sample Telugu drainage chip:  
     *"మా వీధిలో కాలువ మురుగునీరు రోడ్డుపైకి పొంగి ప్రవహిస్తోంది..."*
   - Continue to **Confirm Complaint**.
2. **Duplicate Detection & Community Incident:**
   - Notice the **rule-based classification** automatically suggests **Drainage and sewage**, priority **CRITICAL**, and detects the existing nearby master incident **INC-1001** in Kothapeta!
   - Click **Join this incident** and submit. A unique Complaint ID is issued (preserving the citizen's individual ID!).
   - Click **Print Acknowledgement** or **Track Complaint** to show the 8-step timeline.
3. **Officer (Tab 2) — Live Notification & Multi-Department Tasks:**
   - Switch to Tab 2 (no refresh needed!). Show the notification bell badge updated automatically.
   - Open **JS-1001** (Kothapeta School Drain Overflow). Point out:
     - Original Telugu description + English preview + Voice readout button.
     - AI Analysis panel with transparent **Priority Score explanation**.
     - **Multi-Department Tasks** (Drainage, Sanitation, Roads). Notice **Submit Resolution Evidence** is blocked until mandatory tasks are marked `COMPLETED`.
   - Complete the pending tasks on `JS-1001` (or create a new task!).
4. **Evidence Verification & Reused-Photo Detection:**
   - Click **Submit Resolution Evidence**, upload an after-repair photo (or click **Use Demo After Photo**), check the repair checklist, and submit.
   - Mention **Admin → Resolution Verification** already highlights **JS-1006** where our browser-side file fingerprint check caught a reused evidence photo & timestamp mismatch!
5. **Citizen (Tab 1) — Verify Resolution / Reopen Loop:**
   - Open **JS-1002** (or the complaint just submitted) → **Verify Resolution**.
   - Show the **Before / After** photo comparison and the two large buttons: **Solved** (green) and **Not Solved** (red).
   - Try **Not Solved** to demonstrate reopening with a reason (preserves prior evidence and alerts Officer + Admin), then demonstrate **Solved** with a 5-star rating!
6. **Super Admin (Tab 3) — Geographic Intelligence & Preventive Analytics:**
   - Show the **Dashboard** KPIs updating dynamically across date filters (`Today / 7d / 30d / All / Custom`).
   - Open **Live Incident Map** (Andhra Pradesh clusters + Heatmap toggle).
   - Open **Recurring Issues** and **Preventive Maintenance** — show how historical Guntur East drainage complaints trigger a rule-based preventive desilting recommendation. Click **Approve** or **Schedule**.
   - Open **Reports** → download a live CSV or print a formatted PDF summary.
   - Open **Audit Logs** to show full accountability of every step performed during the demo!

---

## Resetting After Practice

Go to **Super Admin → Settings → Reset Demonstration Data** (protected by a confirmation modal) to restore the clean 108-complaint competition dataset.
