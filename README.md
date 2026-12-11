# CBT Exam System - Supabase PostgreSQL Architecture Guide

A professional, high-performance Computer-Based Testing (CBT) platform powered strictly by **Supabase PostgreSQL**.

---

## 🚀 How to Run Locally

### 1. Prerequisites
Ensure you have **Node.js** (v18 or higher) installed.

### 2. Configure Environment Variables
Create a `.env` file in the root directory (or copy from `.env.example`):
```cmd
cp .env.example .env
```
Open `.env` in a text editor and add your Supabase credentials:
```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
JWT_SECRET=your_jwt_secret
```

### 3. Apply Supabase Database Schema
Run the migration script in `supabase/migrations/20260805_init.sql` using the Supabase SQL Editor or Supabase CLI.

### 4. Build & Launch
```cmd
npm run build
npm start
```

### 5. Development Mode
```cmd
npm run dev
```

---

## ⚡ Supabase Database Configuration

1. Obtain your `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from your Supabase project settings.
2. The server automatically connects and reads/writes all tables (`cbt_users`, `cbt_school_settings`, `cbt_classes`, `cbt_subjects`, `cbt_arms`, `cbt_questions`, `cbt_exams`, `cbt_results`, `cbt_audit_logs`, `cbt_assignments`) directly to Supabase.
