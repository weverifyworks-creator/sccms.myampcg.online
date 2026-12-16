# Self-Hosting Guide (Zero Google Cloud Required)

This application is **100% cloud-agnostic**. You do **not** need a Google Cloud Project, Google Cloud account, or Cloud Run to publish and host this portal.

---

## Quick Architecture Overview

- **Frontend:** React 19 + Vite + Tailwind CSS (compiled to static files in `/dist`).
- **Backend:** Node.js Express server (`server.ts` / compiled to `dist/server.cjs`), listening on port `3000`.
- **Database:** Auto-detects PostgreSQL (via `SQL_HOST` or `DATABASE_URL`) or defaults to zero-config local storage (`db.json`).
- **Email/IMAP:** Direct SMTP/IMAP integration using your mailbox (`helpdesk@weverify.works` on `mail.spacemail.com`).

---

## Hosting Options (Choose What Fits Your Setup)

### Option 1: Your Own VPS or Dedicated Server (Recommended)
Works on any Linux server (DigitalOcean droplet, Linode/Akamai, Hetzner, AWS EC2, Contabo, Vultr, OVH, or an in-office server).

#### Method A: Docker & Docker Compose (Fastest & Easiest)
1. Copy or git clone the codebase to your server.
2. In the project folder, create your `.env` file (copy from `.env.example`):
   ```bash
   cp .env.example .env
   # Add your mail password:
   # SMTP_PASS=your_email_password
   # IMAP_PASS=your_email_password
   ```
3. Run with Docker Compose:
   ```bash
   docker compose up -d --build
   ```
4. Check running status:
   ```bash
   docker compose logs -f
   ```
Your app is now running on port `3000` with automated restart on server reboots.

---

#### Method B: Native Node.js & PM2 (Process Manager)
1. Install Node.js 20 or 22 on your Ubuntu/Debian server:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs
   sudo npm install -g pm2
   ```
2. Navigate to your app directory:
   ```bash
   npm install
   npm run build
   ```
3. Start the application with PM2:
   ```bash
   pm2 start dist/server.cjs --name "weverify-portal"
   pm2 save
   pm2 startup
   ```

---

### Option 2: Nginx Reverse Proxy & Free SSL (Let's Encrypt)
To point your custom domain (e.g., `weverify.works` or `portal.weverify.works`) to the app with automatic HTTPS:

1. Install Nginx and Certbot:
   ```bash
   sudo apt-get install -y nginx certbot python3-certbot-nginx
   ```

2. Create an Nginx configuration file: `/etc/nginx/sites-available/weverify`:
   ```nginx
   server {
       server_name weverify.works www.weverify.works;

       client_max_body_size 50M;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

3. Enable the site and test Nginx:
   ```bash
   sudo ln -s /etc/nginx/sites-available/weverify /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

4. Obtain a free automatic SSL certificate:
   ```bash
   sudo certbot --nginx -d weverify.works -d www.weverify.works
   ```

---

### Option 3: Modern Non-Google Cloud Platforms (Managed PaaS)
If you prefer not to manage a Linux server directly, you can deploy to any of these platforms without Google Cloud:

1. **Render.com** (Free / $7 mo):
   - Connect your GitHub repository.
   - Choose **Web Service** (Node environment).
   - Build Command: `npm install && npm run build`
   - Start Command: `node dist/server.cjs`
   - Add environment variables (`SMTP_PASS`, `IMAP_PASS`, etc.) in the dashboard.

2. **Railway.app**:
   - Link your repository; Railway will automatically detect the `Dockerfile` or `package.json` and deploy.

3. **Coolify / CapRover** (Open-source self-hosted alternatives to Heroku/Vercel):
   - Install Coolify or CapRover on a $5/mo VPS.
   - Deploy directly via Git webhook or Dockerfile with one click.

4. **Fly.io**:
   - Run `fly launch` in the project root to deploy the Docker container to Fly.io's global network.

---

## Environment Variables Reference

| Variable | Description | Default |
|---|---|---|
| `PORT` | Listening port | `3000` |
| `NODE_ENV` | Environment mode | `production` |
| `SMTP_HOST` | Outbound mail server | `mail.spacemail.com` |
| `SMTP_PORT` | Outbound mail port | `465` (SSL) |
| `SMTP_USER` | Email account | `helpdesk@weverify.works` |
| `SMTP_PASS` | Email password | *(your password)* |
| `IMAP_HOST` | Inbound mail server | `mail.spacemail.com` |
| `IMAP_PORT` | Inbound mail port | `993` (SSL) |
| `IMAP_USER` | Email account | `helpdesk@weverify.works` |
| `IMAP_PASS` | Email password | *(your password)* |
| `DATABASE_URL` | Optional PostgreSQL connection string | *(optional; defaults to `db.json`)* |
| `STRIPE_SECRET_KEY` | Optional Stripe API Secret Key | *(optional)* |
| `VITE_GEMINI_API_KEY`| Optional Gemini API Key for AI features | *(optional)* |
