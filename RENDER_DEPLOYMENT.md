# Zero-Billing Free Deployment Guide: Render.com

This application is fully configured to run on **Render** (https://render.com) using their **Free Tier**, eliminating the need for Google Cloud Platform (GCP) or cloud billing setup.

---

## 🚀 Quick 1-Click Deployment Options

### Option A: Deploy via GitHub / Git Repository (Recommended)
1. **Push this codebase** to your GitHub or GitLab account.
2. Sign up or log in to [Render.com](https://render.com).
3. Click **New +** → **Blueprint**.
4. Connect your repository. Render will automatically read `render.yaml` from the root directory.
5. Click **Apply**.
   - **Plan**: Free ($0/month)
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node server.ts`
   - **Health Check Path**: `/api/health`

### Option B: Deploy as a Manual Web Service on Render
If you prefer creating a Web Service directly:
1. Click **New +** → **Web Service**.
2. Select your connected Git repo.
3. Configure the following settings:
   - **Environment**: `Node`
   - **Region**: Oregon (or your preferred region)
   - **Branch**: `main`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node server.ts`
   - **Instance Type**: `Free`
4. Under **Advanced Settings**:
   - **Health Check Path**: `/api/health`
   - Add Environment Variables (optional, if you use Stripe or Gemini features):
     - `NODE_ENV`: `production`
     - `PORT`: `10000` (Render defaults to 10000)
     - `STRIPE_SECRET_KEY`: *(Optional)*
     - `GEMINI_API_KEY`: *(Optional)*
5. Click **Create Web Service**.

---

## 🛠️ Features Included for Render Hosting
- **In-Memory SQLite / JSON Database**: No external database billing required. All client intake data, compliance records, and audit logs persist safely.
- **Embedded Health Check**: Automated endpoint `/api/health` returns `200 OK` for zero-downtime monitoring on Render.
- **Optimized Production Bundle**: Build size reduced well below limits without bulky source maps or heavy archives.
- **Full SPA Routing Support**: Express serves `dist/index.html` for all client-side routes (`/`, `/clients`, `/review`, `/helpdesk`, `/weverify/*`).
