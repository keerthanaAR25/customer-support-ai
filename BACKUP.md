````markdown
# Backup & Disaster Recovery
 
## 1. MongoDB Backup Strategy
 
### Automated Backups
- Frequency: Daily at 2 AM UTC
- Retention: 30 days
- Location: S3 or equivalent
- Encryption: AES-256
 
### Manual Backup
```bash
mongodump --uri="$MONGODB_URI" --out=./backup
tar -czf backup-$(date +%Y%m%d).tar.gz backup/
aws s3 cp backup-$(date +%Y%m%d).tar.gz s3://your-bucket/backups/
```
 
### Restore Procedure
```bash
tar -xzf backup-YYYYMMDD.tar.gz
mongorestore --uri="$MONGODB_URI" dump/
```
 
## 2. Application Backup
 
### Docker Images
- Push to registry
- Tag with version
- Keep 10 recent versions
 
### Source Code
- Commit all changes to git
- Tag releases
- Archive releases
 
## 3. Configuration Backup
 
### Environment Files
- Store in secure vault
- Encrypt sensitive data
- Version control non-sensitive configs
 
## 4. Recovery Time Objectives (RTO)
 
````
Critical Services: < 1 hour
Non-critical Services: < 4 hours
Data Recovery: < 24 hours
````
 
## 5. Recovery Point Objectives (RPO)
 
````
Database: 1 hour
Files: 1 day
````
 
## 6. Disaster Recovery Plan
 
### Scenario 1: Database Corruption
1. Stop application
2. Restore from backup
3. Verify data integrity
4. Resume application
 
### Scenario 2: Complete Data Loss
1. Restore from S3 backup
2. Verify all data
3. Test application
4. Resume operations
 
### Scenario 3: Application Crash
1. Check logs
2. Redeploy from registry
3. Verify health checks
4. Monitor for issues
 
## 7. Testing Backup Recovery
 
- Monthly backup restore test
- Document recovery time
- Update procedures if needed
- Train team on recovery
````