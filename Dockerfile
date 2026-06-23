# ============================================
# KanFlow — Dockerfile
# Multi-stage build: copy static assets into
# a lightweight Nginx container.
# ============================================
FROM nginx:1.27-alpine

# Remove default Nginx welcome page
RUN rm -rf /usr/share/nginx/html/*

# Install curl for healthcheck
RUN apk add --no-cache curl

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the static application files
# The SPA is plain HTML/CSS/JS — no build step required.
COPY public/ /usr/share/nginx/html/
COPY src/ /usr/share/nginx/html/src/

# Expose port 80
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost:80/ || exit 1

# Start Nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
