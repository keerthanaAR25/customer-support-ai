# Complete Deployment Guide

## 1. Docker Deployment (Development)

### Build Images
\`\`\`bash
docker-compose build
\`\`\`

### Start Services
\`\`\`bash
docker-compose up -d
\`\`\`

### View Logs
\`\`\`bash
docker-compose logs -f backend
docker-compose logs -f frontend
\`\`\`

### Stop Services
\`\`\`bash
docker-compose down
\`\`\`

## 2. Kubernetes Deployment (Production)

### Prerequisites
- Kubernetes cluster (GKE, EKS, AKS)
- kubectl CLI installed
- Container registry (Docker Hub, GCR, ECR)

### Build and Push Images
\`\`\`bash
docker build -t your-registry/ai-support-backend:latest ./backend
docker build -t your-registry/ai-support-frontend:latest ./frontend

docker push your-registry/ai-support-backend:latest
docker push your-registry/ai-support-frontend:latest
\`\`\`

### Create Secrets
\`\`\`bash
kubectl create secret generic ai-support-secrets \
  --from-literal=mongodb-uri=$MONGODB_URI \
  --from-literal=jwt-secret=$JWT_SECRET \
  --from-literal=gemini-api-key=$GEMINI_API_KEY
\`\`\`

### Deploy
\`\`\`bash
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml
\`\`\`

### Check Status
\`\`\`bash
kubectl get pods
kubectl get services
\`\`\`

### View Logs
\`\`\`bash
kubectl logs -f deployment/ai-support-backend
\`\`\`

## 3. Vercel Deployment (Frontend)

1. Connect GitHub repository to Vercel
2. Set environment variables
3. Deploy automatically on push

## 4. Railway Deployment (Backend)

1. Connect GitHub repository to Railway
2. Add environment variables in Railway dashboard
3. Deploy automatically

## 5. MongoDB Atlas (Database)

1. Create M0 or larger cluster
2. Get connection string
3. Add to environment variables

## 6. Monitoring Setup

### Prometheus
\`\`\`bash
# Add to kubernetes
kubectl apply -f monitoring/prometheus.yaml
\`\`\`

### Grafana
\`\`\`bash
# Add to kubernetes
kubectl apply -f monitoring/grafana.yaml
\`\`\`

## 7. Scaling

### Horizontal Pod Autoscaling
\`\`\`bash
kubectl apply -f k8s/hpa.yaml
\`\`\`

### Load Testing
\`\`\`bash
# Using Apache Bench
ab -n 1000 -c 50 https://your-api-url.com/health
\`\`\`

## 8. Troubleshooting

### Check Application Health
\`\`\`bash
curl https://your-api-url.com/health
\`\`\`

### View Error Logs
\`\`\`bash
# Docker
docker logs backend-container

# Kubernetes
kubectl logs deployment/ai-support-backend
\`\`\`

### Database Connection Issues
- Verify MongoDB URI
- Check network whitelist
- Verify credentials

## 9. Backup Strategy

### MongoDB Backups
\`\`\`bash
# Automated backups through MongoDB Atlas
# Or manual export
mongodump --uri="$MONGODB_URI" --out=./backup
\`\`\`

## 10. Security Checklist

- [ ] Enable HTTPS/SSL
- [ ] Set strong JWT_SECRET
- [ ] Use environment variables for secrets
- [ ] Enable authentication on MongoDB
- [ ] Use firewall rules
- [ ] Enable rate limiting
- [ ] Set up monitoring/alerts
- [ ] Regular security updates
- [ ] Backup database regularly