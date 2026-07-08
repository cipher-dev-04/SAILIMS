# SAIL Internship Management System - Deployment Guide

This document outlines the steps required to deploy the system to production or staging servers.

## 1. Prerequisites
- **Operating System**: Linux (Ubuntu 22.04 LTS recommended) or Windows Server.
- **Python**: 3.10 or higher.
- **Node.js**: 18.x or higher (with npm).
- **Database**: MySQL 8.x instance.
- **Web Server**: Nginx (used as reverse proxy for both FastAPI and React static pages).

---

## 2. Backend Deployment

### 2.1 Database Initialization
1. Connect to your MySQL server and execute `backend/sql/schema.sql` to initialize all tables:
   ```bash
   mysql -u root -p < sql/schema.sql
   ```
2. Seed the initial roles, plants, units, and administrators by running `backend/sql/seed_data.sql`:
   ```bash
   mysql -u root -p < sql/seed_data.sql
   ```

### 2.2 Environment Configurations
Create a `.env` file in the root of the `backend/` directory:
```ini
DATABASE_URL=mysql+pymysql://<user>:<password>@<host>:3306/sail_ims
SECRET_KEY=generate_a_secure_cryptographic_random_hex_string
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
UPLOAD_DIR=storage
```

### 2.3 Process Management (Systemd Service)
For production, run Uvicorn under systemd process management to ensure auto-restarts on crashes:

1. Create a service file `/etc/systemd/system/sail-ims.service`:
```ini
[Unit]
Description=SAIL Internship API Service
After=network.target

[Service]
User=sail_user
WorkingDirectory=/var/www/SAILIMS/backend
ExecStart=/var/www/SAILIMS/backend/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 4
Restart=always

[Install]
WantedBy=multi-user.target
```
2. Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable sail-ims.service
sudo systemctl start sail-ims.service
```

---

## 3. Frontend Deployment

### 3.1 Build Output
1. Navigate to the `frontend/` directory.
2. Edit `frontend/src/services/api.js` to ensure the API `baseURL` points to your domain or server IP address.
3. Compile production bundle:
   ```bash
   npm install
   # Generates static assets inside frontend/dist
   npm run build
   ```

### 3.2 Web Server Configuration (Nginx)
Configure Nginx to serve the React SPA static files and proxy API requests to Uvicorn:

Create `/etc/nginx/sites-available/sail-ims`:
```nginx
server {
    listen 80;
    server_name sail-ims.sail.co.in;

    # Serve React SPA static files
    location / {
        root /var/www/SAILIMS/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Proxy API requests to backend
    location /api/v1/ {
        proxy_pass http://127.0.0.1:8000/api/v1/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Static uploads serving (Resumes, Photographs, etc.)
    location /storage/ {
        alias /var/www/SAILIMS/backend/storage/;
        expires 7d;
        add_header Cache-Control "public, no-transform";
    }
}
```
Enable the site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/sail-ims /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```