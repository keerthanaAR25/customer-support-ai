
# Security Hardening Guide
 
## 1. Environment Variables
 
Never commit secrets. Use .env files locally, environment variables in production.
 
### Critical Secrets
- JWT_SECRET: 32+ random characters
- Database passwords: Strong, random
- API keys: Rotate regularly
- OAuth tokens: Store securely
 
### .env.production
````
ENVIRONMENT=production
JWT_SECRET=your_long_random_secret_key_min_32_chars
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
JWT_EXPIRATION_HOURS=24
ALLOWED_ORIGINS=https://yourdomain.com
````
 
## 2. Authentication Security
 
### JWT Implementation
```python
# Good: Short expiration
JWT_EXPIRATION_HOURS = 24
 
# Good: Strong secret
JWT_SECRET = secrets.token_urlsafe(32)
 
# Good: Rotation strategy
# Update JWT_SECRET monthly
```
 
### Password Security
```python
# Use bcrypt with cost factor 10+
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
 
# Password requirements
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number
- At least 1 special character
```
 
## 3. Database Security
 
### MongoDB
- Enable authentication
- Use strong passwords
- Whitelist IP addresses
- Enable encryption at rest
- Regular backups
- Audit logging enabled
 
### Connection String
````
mongodb+srv://username:password@cluster.mongodb.net/database
?retryWrites=true
&w=majority
&ssl=true
&authSource=admin
````
 
## 4. API Security
 
### Rate Limiting
```python
# Prevent brute force attacks
- 10 login attempts per minute
- 100 API calls per minute per user
- 1000 API calls per minute per IP
```
 
### Input Validation
```python
# Always validate and sanitize
- Email format validation
- Password strength validation
- Message content validation
- Maximum length enforcement
```
 
### CORS Configuration
```python
# Only allow trusted origins
ALLOWED_ORIGINS = [
    "https://yourdomain.com",
    "https://www.yourdomain.com"
]
 
# Never use "*" in production
```
 
## 5. HTTPS/TLS
 
### Certificate Management
- Use auto-renewal (Let's Encrypt)
- TLS 1.2 minimum
- Strong ciphers only
- HSTS headers enabled
 
### Header Security
```python
# Add security headers
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
Content-Security-Policy: default-src 'self'
```
 
## 6. Dependency Security
 
### Regular Updates
```bash
# Check for vulnerabilities
pip audit
npm audit
 
# Update regularly
pip install --upgrade pip
npm update
```
 
### Lock Dependencies
````
requirements.txt - pin exact versions
package-lock.json - commit to git
````
 
## 7. API Key Management
 
### LLM API Keys
- Store in environment variables
- Rotate keys quarterly
- Monitor usage for anomalies
- Use role-based access
 
### Database Credentials
- Use strong passwords
- Store in secrets manager
- Rotate annually
- Audit access logs
 
## 8. Monitoring & Logging
 
### Security Events to Log
- Login attempts
- Failed authentication
- API rate limit exceeded
- Unusual activity
- Error conditions
 
### Log Retention
- Keep logs for 90 days
- Archive to secure storage
- Regular log reviews
- Automated alerting
 
## 9. Deployment Security
 
### Before Deployment
- [ ] All environment variables set
- [ ] Secrets stored securely
- [ ] HTTPS enabled
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Input validation complete
- [ ] Error messages safe
- [ ] Dependencies updated
 
### Container Security
```dockerfile
# Run as non-root
USER appuser
 
# Minimal base image
FROM python:3.11-slim
 
# No secrets in image
# Use secrets from environment
```
 
## 10. Incident Response
 
### Security Incident Procedure
1. Isolate affected systems
2. Log all actions
3. Preserve evidence
4. Notify users if needed
5. Review and patch
6. Document lessons learned
 
---
 
## Security Checklist
 
- [ ] JWT secret is 32+ characters
- [ ] Passwords hashed with bcrypt
- [ ] All API inputs validated
- [ ] HTTPS/TLS enabled
- [ ] Rate limiting implemented
- [ ] CORS properly configured
- [ ] Security headers set
- [ ] Dependencies updated
- [ ] No secrets in code
- [ ] Logging configured
- [ ] Backups automated
- [ ] Monitoring active
- [ ] Documentation complete
````
 