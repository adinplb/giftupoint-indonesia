# GiftuPoint - Google Cloud Platform Deployment Guide

**Cloud Provider**: Google Cloud Platform (GCP)
**Region**: asia-southeast2 (Jakarta, Indonesia)
**Deployment**: Cloud Run (Serverless)
**Status**: Production-Ready

---

## Table of Contents
1. [Overview](#overview)
2. [Setup Guide](#setup-guide)
3. [Cost Analysis](#cost-analysis)
4. [Deployment Process](#deployment-process)
5. [Hurdles & Solutions](#hurdles--solutions)

---

## Overview

### Why Google Cloud Platform?

| Aspect | AWS | Azure | GCP | Winner |
|--------|-----|-------|-----|--------|
| **Free Tier** | 12 months | 12 months | Always free | 🏆 GCP |
| **Firestore** | DynamoDB | CosmosDB | Native | 🏆 GCP |
| **Serverless** | Lambda | Functions | Cloud Run | 🏆 GCP |
| **Indonesia Region** | ✅ Jakarta | ❌ Singapore | ✅ Jakarta | 🏆 GCP/AWS |
| **Pricing** | Complex | Complex | Simple | 🏆 GCP |
| **Developer UX** | Good | Medium | Excellent | 🏆 GCP |

**Why GCP specifically for GiftuPoint:**
- ✅ **Firestore native** - Best NoSQL real-time database integration
- ✅ **Cloud Run** - Simplest serverless container platform
- ✅ **Always-free tier** - Generous limits (not time-limited)
- ✅ **asia-southeast2** - Low latency for Indonesian customers
- ✅ **Integrated ecosystem** - Firestore + Storage + Run work seamlessly

### GCP Services Used

```
┌─────────────────────────────────────────────────┐
│           GCP Services Stack                    │
├─────────────────────────────────────────────────┤
│ Cloud Run          → API Backend (FastAPI)      │
│ Firestore          → NoSQL Database             │
│ Cloud Storage      → Images, QR codes           │
│ Secret Manager     → API keys, credentials      │
│ Cloud Build        → CI/CD pipeline             │
│ Cloud Logging      → Application logs           │
│ Cloud Monitoring   → Metrics & alerts           │
│ Container Registry → Docker images              │
└─────────────────────────────────────────────────┘
```

### Architecture on GCP

```
Internet
    ↓
[Cloud Load Balancer]  ← HTTPS only
    ↓
[Cloud Run]            ← FastAPI container
    ↓                     (auto-scaling 0-1000)
    ├─→ [Firestore]    ← Real-time NoSQL DB
    ├─→ [Cloud Storage] ← Images/QR codes
    └─→ [Secret Manager] ← Twilio credentials

[Cloud Build]          ← CI/CD (auto-deploy on git push)
[Cloud Logging]        ← Centralized logs
```

---

## Setup Guide

### Prerequisites

1. **Google Account**
   - Gmail account
   - Or Google Workspace account

2. **Credit Card**
   - Required for verification (even for free tier)
   - Will NOT be charged unless you upgrade

3. **Local Development Tools**
   - `gcloud` CLI installed
   - Docker installed
   - Git installed

### Step 1: Create GCP Project (5 minutes)

1. **Go to Console**
   - Visit [console.cloud.google.com](https://console.cloud.google.com)
   - Sign in with Google account

2. **Create New Project**
   - Click project dropdown → "New Project"
   - Project name: `giftupoint`
   - Project ID: `giftupoint-prod` (globally unique!)
   - Location: No organization (for personal projects)
   - Click "Create"

3. **Enable Billing**
   - Navigation menu → Billing
   - Link billing account
   - Add credit card (for verification)
   - **Note**: Free tier is generous, won't charge unless you upgrade

4. **Note Your Project Details**
   ```
   Project Name: giftupoint
   Project ID: giftupoint-prod
   Project Number: 123456789012
   ```

### Step 2: Enable Required APIs (10 minutes)

**Enable via Console:**
1. Navigation menu → APIs & Services → Library
2. Search and enable each:

**Required APIs:**
```bash
# Or enable via gcloud CLI:
gcloud services enable \
  run.googleapis.com \
  firestore.googleapis.com \
  storage.googleapis.com \
  secretmanager.googleapis.com \
  cloudbuild.googleapis.com \
  containerregistry.googleapis.com
```

- ✅ **Cloud Run API** - Serverless containers
- ✅ **Cloud Firestore API** - NoSQL database
- ✅ **Cloud Storage API** - File storage
- ✅ **Secret Manager API** - Secure credentials
- ✅ **Cloud Build API** - CI/CD
- ✅ **Container Registry API** - Docker images

### Step 3: Setup Firestore (5 minutes)

1. **Create Firestore Database**
   - Navigation menu → Firestore
   - Click "Create database"

2. **Choose Mode**
   - Select **"Native mode"** (not Datastore mode!)
   - Native mode required for real-time updates

3. **Choose Location**
   - Select **"asia-southeast2 (Jakarta)"**
   - ⚠️ **Cannot change later!**
   - Jakarta gives lowest latency for Indonesian users

4. **Create Database**
   - Click "Create database"
   - Wait ~1 minute for provisioning

5. **Create Collections** (via code, not manually)
   ```python
   # Collections will be auto-created by backend:
   # - customers
   # - rewards
   # - transactions
   # - broadcasts
   # - stores
   # - redemptions
   ```

6. **Create Indexes** (for query performance)

   **Via gcloud:**
   ```bash
   # Create firestore.indexes.json
   gcloud firestore indexes create --index-file=firestore.indexes.json
   ```

   **firestore.indexes.json:**
   ```json
   {
     "indexes": [
       {
         "collectionGroup": "transactions",
         "queryScope": "COLLECTION",
         "fields": [
           {"fieldPath": "owner_id", "order": "ASCENDING"},
           {"fieldPath": "created_at", "order": "DESCENDING"}
         ]
       },
       {
         "collectionGroup": "rewards",
         "queryScope": "COLLECTION",
         "fields": [
           {"fieldPath": "owner_id", "order": "ASCENDING"},
           {"fieldPath": "is_active", "order": "ASCENDING"}
         ]
       }
     ]
   }
   ```

### Step 4: Setup Cloud Storage (5 minutes)

1. **Create Storage Bucket**
   - Navigation menu → Cloud Storage → Buckets
   - Click "Create bucket"

2. **Bucket Configuration**
   ```
   Name: giftupoint-images
   Location type: Region
   Location: asia-southeast2 (Jakarta)
   Storage class: Standard
   Access control: Uniform
   Protection tools: None (for MVP)
   ```

3. **Set CORS Policy** (allow frontend uploads)

   **cors.json:**
   ```json
   [
     {
       "origin": ["http://localhost:3000", "https://your-frontend.com"],
       "method": ["GET", "POST", "PUT", "DELETE"],
       "responseHeader": ["Content-Type"],
       "maxAgeSeconds": 3600
     }
   ]
   ```

   **Apply:**
   ```bash
   gsutil cors set cors.json gs://giftupoint-images
   ```

4. **Create Folders** (optional)
   ```
   gs://giftupoint-images/
   ├── qr-codes/
   ├── promotions/
   └── vouchers/
   ```

### Step 5: Setup Secret Manager (5 minutes)

1. **Create Secrets**
   - Navigation menu → Secret Manager
   - Click "Create secret"

2. **Create Required Secrets:**

   **a. Twilio Account SID**
   ```
   Name: twilio-account-sid
   Secret value: ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

   **b. Twilio Auth Token**
   ```
   Name: twilio-auth-token
   Secret value: your_auth_token_here
   ```

   **c. JWT Secret Key**
   ```
   Name: jwt-secret-key
   Secret value: (generate random 32-char string)
   ```

   **d. Service Account Key** (for Firestore)
   ```
   Name: service-account-key
   Secret value: (paste JSON key content)
   ```

3. **Generate Service Account Key**
   ```bash
   gcloud iam service-accounts create giftupoint-backend \
     --display-name="GiftuPoint Backend Service Account"

   gcloud iam service-accounts keys create service-account-key.json \
     --iam-account=giftupoint-backend@giftupoint-prod.iam.gserviceaccount.com

   # Upload to Secret Manager
   gcloud secrets create service-account-key \
     --data-file=service-account-key.json
   ```

4. **Grant Permissions to Service Account**
   ```bash
   # Firestore access
   gcloud projects add-iam-policy-binding giftupoint-prod \
     --member="serviceAccount:giftupoint-backend@giftupoint-prod.iam.gserviceaccount.com" \
     --role="roles/datastore.user"

   # Storage access
   gcloud projects add-iam-policy-binding giftupoint-prod \
     --member="serviceAccount:giftupoint-backend@giftupoint-prod.iam.gserviceaccount.com" \
     --role="roles/storage.objectAdmin"

   # Secret Manager access
   gcloud projects add-iam-policy-binding giftupoint-prod \
     --member="serviceAccount:giftupoint-backend@giftupoint-prod.iam.gserviceaccount.com" \
     --role="roles/secretmanager.secretAccessor"
   ```

### Step 6: Setup Cloud Build (CI/CD) (10 minutes)

1. **Create cloudbuild.yaml**

   ```yaml
   # d:\dashboard-owner\cloudbuild.yaml
   steps:
     # Build backend Docker image
     - name: 'gcr.io/cloud-builders/docker'
       args:
         - 'build'
         - '-t'
         - 'gcr.io/$PROJECT_ID/giftupoint-backend:$COMMIT_SHA'
         - '-t'
         - 'gcr.io/$PROJECT_ID/giftupoint-backend:latest'
         - './backend'

     # Push to Container Registry
     - name: 'gcr.io/cloud-builders/docker'
       args:
         - 'push'
         - 'gcr.io/$PROJECT_ID/giftupoint-backend:$COMMIT_SHA'

     # Deploy to Cloud Run
     - name: 'gcr.io/cloud-builders/gcloud'
       args:
         - 'run'
         - 'deploy'
         - 'giftupoint-backend'
         - '--image=gcr.io/$PROJECT_ID/giftupoint-backend:$COMMIT_SHA'
         - '--region=asia-southeast2'
         - '--platform=managed'
         - '--allow-unauthenticated'
         - '--set-env-vars=WHATSAPP_PROVIDER=twilio'

   images:
     - 'gcr.io/$PROJECT_ID/giftupoint-backend:$COMMIT_SHA'
     - 'gcr.io/$PROJECT_ID/giftupoint-backend:latest'

   timeout: '1200s'
   ```

2. **Connect GitHub Repository**
   - Navigation menu → Cloud Build → Triggers
   - Click "Connect Repository"
   - Select "GitHub" → Authenticate
   - Choose repository: `your-org/giftupoint`

3. **Create Build Trigger**
   ```
   Name: deploy-backend-prod
   Event: Push to a branch
   Source: main (branch)
   Configuration: Cloud Build configuration file (cloudbuild.yaml)
   Location: /cloudbuild.yaml
   ```

4. **Grant Cloud Build Permissions**
   ```bash
   PROJECT_NUMBER=$(gcloud projects describe giftupoint-prod --format='value(projectNumber)')

   gcloud projects add-iam-policy-binding giftupoint-prod \
     --member="serviceAccount:${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com" \
     --role="roles/run.admin"

   gcloud projects add-iam-policy-binding giftupoint-prod \
     --member="serviceAccount:${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com" \
     --role="roles/iam.serviceAccountUser"
   ```

5. **Test Build**
   ```bash
   # Manual trigger
   gcloud builds submit --config=cloudbuild.yaml
   ```

---

## Cost Analysis

### Free Tier (Always Free)

GCP provides **always-free tier** (not time-limited like AWS):

| Service | Free Tier | After Free Tier |
|---------|-----------|-----------------|
| **Cloud Run** | 2M requests/month | $0.40 per 1M requests |
| | 360,000 GB-seconds | $0.00002400 per GB-second |
| | 180,000 vCPU-seconds | $0.00001800 per vCPU-second |
| **Firestore** | 50,000 reads/day | $0.06 per 100K reads |
| | 20,000 writes/day | $0.18 per 100K writes |
| | 20,000 deletes/day | $0.02 per 100K deletes |
| | 1 GB storage | $0.18 per GB/month |
| **Cloud Storage** | 5 GB storage | $0.02 per GB/month |
| | 5,000 Class A operations | $0.05 per 10K ops |
| **Cloud Build** | 120 build-minutes/day | $0.003 per build-minute |

### Cost Calculation: Small Setup (10 Merchants)

**Assumptions:**
- 857 transactions/month
- 10,000 API requests/month
- 50,000 Firestore reads/day
- 5,000 Firestore writes/day

**Monthly Costs:**

| Service | Usage | Cost |
|---------|-------|------|
| **Cloud Run** | 10K requests | **$0** (free tier) |
| **Firestore** | 1.5M reads/month | **$0** (free tier) |
| | 150K writes/month | **$0** (free tier) |
| **Cloud Storage** | 2 GB | **$0** (free tier) |
| **Cloud Build** | 30 builds/month | **$0** (free tier) |
| **TOTAL GCP** | | **$0/month** ✅ |

**With WhatsApp (Twilio):**
- WhatsApp: Rp 728,500/month
- **Total: Rp 728,500/month**

### Cost Calculation: Medium Setup (50 Merchants)

**Assumptions:**
- 4,285 transactions/month
- 50,000 API requests/month
- 250,000 Firestore reads/day
- 25,000 Firestore writes/day

**Monthly Costs:**

| Service | Usage | Cost |
|---------|-------|------|
| **Cloud Run** | 50K requests | **$0** (free tier) |
| **Firestore** | 7.5M reads/month | **$4** (exceeds free) |
| | 750K writes/month | **$0.54** (exceeds free) |
| **Cloud Storage** | 10 GB | **$0.10** |
| **Cloud Build** | 100 builds/month | **$0** (free tier) |
| **TOTAL GCP** | | **$4.64/month** (~Rp 73K) |

**With WhatsApp:**
- WhatsApp: Rp 3,642,500/month
- **Total: Rp 3,715,500/month**

### Cost Calculation: Large Setup (500 Merchants)

**Assumptions:**
- 42,850 transactions/month
- 500,000 API requests/month
- 2.5M Firestore reads/day
- 250,000 Firestore writes/day

**Monthly Costs:**

| Service | Usage | Cost |
|---------|-------|------|
| **Cloud Run** | 500K requests | **$0** (free tier) |
| **Firestore** | 75M reads/month | **$42** |
| | 7.5M writes/month | **$11** |
| **Cloud Storage** | 100 GB | **$2** |
| **Cloud Build** | 500 builds/month | **$15** |
| **TOTAL GCP** | | **$70/month** (~Rp 1.1M) |

**With WhatsApp:**
- WhatsApp: Rp 36,425,000/month
- **Total: Rp 37,525,000/month**

**Key Insight:** GCP cost is **only 3% of total cost**. WhatsApp is 97%!

### Cost Optimization Strategies

1. **Use Firestore Wisely**
   - Index frequently queried fields
   - Fetch only needed fields (not entire documents)
   - Cache rarely-changing data (point rules)
   - Use batch operations

2. **Optimize Cloud Run**
   - Set min instances to 0 (scale to zero when idle)
   - Use appropriate CPU/memory allocation
   - Enable request timeout (default 5 min is too high)

3. **Storage Optimization**
   - Compress images before upload
   - Delete old QR codes monthly
   - Use Cloud Storage Lifecycle policies

4. **Monitoring & Alerts**
   - Set budget alerts ($10, $50, $100)
   - Monitor daily costs in Billing dashboard
   - Use Cloud Monitoring to track usage

---

## Deployment Process

### Option 1: Manual Deployment (Quick Start)

**1. Build Docker Image**
```bash
cd backend
docker build -t gcr.io/giftupoint-prod/giftupoint-backend:v1.0 .
```

**2. Push to Container Registry**
```bash
docker push gcr.io/giftupoint-prod/giftupoint-backend:v1.0
```

**3. Deploy to Cloud Run**
```bash
gcloud run deploy giftupoint-backend \
  --image=gcr.io/giftupoint-prod/giftupoint-backend:v1.0 \
  --region=asia-southeast2 \
  --platform=managed \
  --allow-unauthenticated \
  --min-instances=0 \
  --max-instances=100 \
  --cpu=1 \
  --memory=512Mi \
  --timeout=60s \
  --set-env-vars="\
ENVIRONMENT=production,\
GCP_PROJECT_ID=giftupoint-prod,\
GCP_REGION=asia-southeast2,\
WHATSAPP_PROVIDER=twilio,\
TWILIO_ACCOUNT_SID=ACxxxxxx,\
TWILIO_AUTH_TOKEN=your_token,\
TWILIO_WHATSAPP_NUMBER=+6285123342224"
```

**4. Get Service URL**
```bash
gcloud run services describe giftupoint-backend \
  --region=asia-southeast2 \
  --format='value(status.url)'

# Output: https://giftupoint-backend-xyz123.a.run.app
```

**5. Test Deployment**
```bash
curl https://giftupoint-backend-xyz123.a.run.app/api/v1/health
# Should return: {"status": "healthy"}
```

### Option 2: CI/CD Deployment (Automated)

**1. Push to GitHub**
```bash
git add .
git commit -m "Deploy to production"
git push origin main
```

**2. Cloud Build Auto-Triggers**
- Build starts automatically
- See progress: Console → Cloud Build → History

**3. Monitor Build**
```bash
gcloud builds list --limit=1
gcloud builds log <BUILD_ID> --stream
```

**4. Verify Deployment**
```bash
# Check Cloud Run revision
gcloud run revisions list \
  --service=giftupoint-backend \
  --region=asia-southeast2

# Check logs
gcloud logging read "resource.type=cloud_run_revision" --limit=20
```

### Environment Variables Configuration

**Set all environment variables:**
```bash
gcloud run services update giftupoint-backend \
  --region=asia-southeast2 \
  --update-env-vars="\
ENVIRONMENT=production,\
DEBUG=False,\
SECRET_KEY=your-secret-key-32-chars,\
GCP_PROJECT_ID=giftupoint-prod,\
GCP_REGION=asia-southeast2,\
WHATSAPP_PROVIDER=twilio,\
TWILIO_ACCOUNT_SID=ACxxxxxx,\
TWILIO_AUTH_TOKEN=your_token,\
TWILIO_WHATSAPP_NUMBER=+6285123342224,\
TWILIO_TEMPLATE_WELCOME_CAROUSEL=HXxxxxxx,\
TWILIO_TEMPLATE_TRANSACTION_CONFIRMATION=HXxxxxxx,\
TWILIO_TEMPLATE_VOUCHER_DELIVERY=HXxxxxxx,\
TWILIO_TEMPLATE_PROMOTIONAL_OFFER=HXxxxxxx,\
STORAGE_BUCKET_NAME=giftupoint-images,\
ALLOWED_ORIGINS=https://your-frontend.com"
```

**Or use Secret Manager (more secure):**
```bash
# Reference secrets instead of plain text
gcloud run services update giftupoint-backend \
  --region=asia-southeast2 \
  --update-secrets="\
TWILIO_ACCOUNT_SID=twilio-account-sid:latest,\
TWILIO_AUTH_TOKEN=twilio-auth-token:latest,\
SECRET_KEY=jwt-secret-key:latest"
```

---

## Hurdles & Solutions

### 1. Cold Start Latency ⚠️ MEDIUM SEVERITY

**Problem:**
- First request after idle takes 1-3 seconds (cold start)
- FastAPI + Python takes time to initialize

**Example:**
```
No traffic for 15 minutes
→ Cloud Run scales to 0 instances
→ New request arrives
→ Cold start: 2 seconds
→ User sees slow response
```

**Solution:**

**a. Set Minimum Instances**
```bash
gcloud run services update giftupoint-backend \
  --region=asia-southeast2 \
  --min-instances=1  # Keep 1 instance warm
```

**Cost:** ~$5-10/month for 1 idle instance

**b. Optimize Container**
```dockerfile
# Dockerfile optimization
FROM python:3.11-slim  # Use slim image (smaller)

# Use multi-stage build
FROM python:3.11-slim as builder
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM python:3.11-slim
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
```

**c. FastAPI Optimization**
```python
# Preload dependencies at startup
@app.on_event("startup")
async def startup():
    # Initialize Firestore connection
    await db.initialize()
    # Initialize Twilio client
    await twilio_service.initialize()
```

**Trade-off:** Higher cost (min instances) vs faster response

---

### 2. Firestore Multi-Region Limitations ⚠️ HIGH SEVERITY

**Problem:**
- Firestore is **single-region** (cannot write to multiple regions)
- If asia-southeast2 goes down → database unavailable

**Impact:**
- No automatic failover to another region
- Dependency on single region availability

**Solution:**

**a. Accept Risk (Recommended for MVP)**
- asia-southeast2 SLA: 99.95% uptime
- Downtime: ~22 minutes/month
- Acceptable for MVP

**b. Backup & Restore**
```bash
# Schedule daily backups
gcloud firestore export gs://giftupoint-backups/$(date +%Y%m%d)

# Restore if needed
gcloud firestore import gs://giftupoint-backups/20251218
```

**c. Multi-Region Architecture (Complex)**
```
Primary: Firestore (asia-southeast2)
Secondary: Cloud SQL PostgreSQL (asia-northeast1)
Sync: Cloud Functions trigger on Firestore changes
```

**Cost:** High ($100+/month for dual-write setup)

---

### 3. Cloud Run Request Timeout ⚠️ LOW SEVERITY

**Problem:**
- Cloud Run has **max 60 minutes timeout** (we use 60s)
- Long-running tasks (large broadcasts) might timeout

**Example:**
```
Owner sends broadcast to 10,000 customers
Twilio rate limit: 80 msg/sec
Time needed: 125 seconds > 60s timeout
→ Request times out!
```

**Solution:**

**a. Use Background Jobs**
```python
from fastapi import BackgroundTasks

@router.post("/broadcasts")
async def send_broadcast(
    broadcast: BroadcastCreate,
    background_tasks: BackgroundTasks
):
    # Create broadcast record
    broadcast_id = db.create("broadcasts", broadcast.dict())

    # Send in background
    background_tasks.add_task(send_to_customers, broadcast_id)

    return {"id": broadcast_id, "status": "queued"}

async def send_to_customers(broadcast_id):
    # Runs in background, not bound by request timeout
    broadcast = db.get("broadcasts", broadcast_id)
    customers = db.query("customers", ...)

    for customer in customers:
        await twilio_service.send_text(customer.phone, broadcast.message)
```

**b. Use Cloud Tasks (Better)**
```python
from google.cloud import tasks_v2

def queue_broadcast(broadcast_id, customers):
    """Queue broadcast to Cloud Tasks"""
    client = tasks_v2.CloudTasksClient()
    parent = client.queue_path(project, location, queue)

    # Create tasks in batches of 100
    for batch in chunks(customers, 100):
        task = {
            "http_request": {
                "http_method": "POST",
                "url": f"{service_url}/api/v1/internal/send-batch",
                "body": json.dumps({
                    "broadcast_id": broadcast_id,
                    "customers": batch
                }).encode()
            }
        }
        client.create_task(parent=parent, task=task)
```

**Cost:** Cloud Tasks: $0.40 per 1M tasks (very cheap)

---

### 4. Container Registry Storage Costs ⚠️ LOW SEVERITY

**Problem:**
- Every build creates new Docker image
- Old images accumulate → storage costs increase

**Example:**
```
100 builds/month × 500 MB/image = 50 GB storage
Cost: 50 GB × $0.02 = $1/month (low, but wasteful)
```

**Solution:**

**a. Auto-Delete Old Images**
```bash
# Delete images older than 30 days
gcloud container images list-tags gcr.io/giftupoint-prod/giftupoint-backend \
  --filter="timestamp.datetime < $(date -d '30 days ago' --iso-8601)" \
  --format="get(digest)" | \
  xargs -I {} gcloud container images delete "gcr.io/giftupoint-prod/giftupoint-backend@{}" --quiet
```

**b. Use Lifecycle Policy**
```bash
# Keep only last 10 images
gsutil lifecycle set lifecycle.json gs://artifacts.giftupoint-prod.appspot.com
```

**lifecycle.json:**
```json
{
  "lifecycle": {
    "rule": [
      {
        "action": {"type": "Delete"},
        "condition": {
          "numNewerVersions": 10
        }
      }
    ]
  }
}
```

---

### 5. IAM Permission Issues ⚠️ MEDIUM SEVERITY

**Problem:**
- Service account lacks permissions
- Firestore queries fail with "Permission denied"

**Common errors:**
```
Error: Missing or insufficient permissions.
Code: PERMISSION_DENIED
```

**Solution:**

**Check Service Account Permissions:**
```bash
# List roles for service account
gcloud projects get-iam-policy giftupoint-prod \
  --flatten="bindings[].members" \
  --filter="bindings.members:giftupoint-backend@" \
  --format="table(bindings.role)"
```

**Grant Required Roles:**
```bash
SERVICE_ACCOUNT=giftupoint-backend@giftupoint-prod.iam.gserviceaccount.com

# Firestore access
gcloud projects add-iam-policy-binding giftupoint-prod \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/datastore.user"

# Storage access
gcloud projects add-iam-policy-binding giftupoint-prod \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/storage.objectAdmin"

# Secret Manager access
gcloud projects add-iam-policy-binding giftupoint-prod \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/secretmanager.secretAccessor"

# Logging
gcloud projects add-iam-policy-binding giftupoint-prod \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/logging.logWriter"
```

---

### 6. Cloud Build Timeout ⚠️ LOW SEVERITY

**Problem:**
- Default build timeout: 10 minutes
- Large Docker builds might timeout

**Solution:**

**Increase Timeout:**
```yaml
# cloudbuild.yaml
timeout: '1200s'  # 20 minutes
```

**Optimize Build:**
```dockerfile
# Use Docker layer caching
FROM python:3.11-slim

# Install dependencies first (cached layer)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy code (changes frequently)
COPY . .
```

---

### 7. Firestore Index Creation Delays ⚠️ MEDIUM SEVERITY

**Problem:**
- Complex queries require composite indexes
- Index creation takes 5-15 minutes
- Queries fail until index is ready

**Error:**
```
FirestoreError: The query requires an index.
Create index at: https://console.firebase.google.com/...
```

**Solution:**

**a. Pre-create Indexes**
```bash
# Create all indexes upfront
gcloud firestore indexes create --index-file=firestore.indexes.json
```

**b. Wait for Index Creation**
```bash
# Check index status
gcloud firestore indexes list --database=(default)
```

**c. Handle Gracefully in Code**
```python
try:
    results = db.query("transactions",
                      filters=[("owner_id", "==", owner_id)],
                      order_by="-created_at")
except Exception as e:
    if "index" in str(e).lower():
        logger.error(f"Index required: {e}")
        # Fallback: fetch without ordering
        results = db.query("transactions",
                          filters=[("owner_id", "==", owner_id)])
```

---

### 8. Cloud Run Cold Start After Deployment ⚠️ LOW SEVERITY

**Problem:**
- New deployment kills all instances
- First request after deploy = cold start

**Solution:**

**a. Gradual Traffic Migration**
```bash
# Deploy new revision without full traffic
gcloud run deploy giftupoint-backend \
  --image=gcr.io/giftupoint-prod/giftupoint-backend:v2.0 \
  --region=asia-southeast2 \
  --no-traffic  # Deploy but don't route traffic yet

# Gradually shift traffic
gcloud run services update-traffic giftupoint-backend \
  --region=asia-southeast2 \
  --to-revisions=giftupoint-backend-00002-xyz=10  # 10% traffic

# Monitor errors, then increase
gcloud run services update-traffic giftupoint-backend \
  --region=asia-southeast2 \
  --to-revisions=giftupoint-backend-00002-xyz=100  # 100% traffic
```

**b. Pre-Warm New Revision**
```bash
# Send test requests to warm up
for i in {1..10}; do
  curl https://giftupoint-backend-xyz123.a.run.app/api/v1/health
done
```

---

## Monitoring & Debugging

### Cloud Logging

**View Logs:**
```bash
# Recent logs
gcloud logging read "resource.type=cloud_run_revision" --limit=100

# Filter by severity
gcloud logging read "resource.type=cloud_run_revision AND severity>=ERROR" --limit=50

# Filter by time
gcloud logging read "resource.type=cloud_run_revision AND timestamp>\"2025-12-18T10:00:00Z\""

# Follow live logs (tail)
gcloud logging tail "resource.type=cloud_run_revision"
```

**Search Logs in Console:**
- Navigation menu → Logging → Logs Explorer
- Query:
  ```
  resource.type="cloud_run_revision"
  resource.labels.service_name="giftupoint-backend"
  severity>=ERROR
  ```

### Cloud Monitoring

**Create Dashboard:**
1. Navigation menu → Monitoring → Dashboards
2. Create dashboard with metrics:
   - Request count
   - Request latency (p50, p95, p99)
   - Error rate
   - Instance count
   - CPU utilization
   - Memory utilization

**Set Up Alerts:**
```bash
# Alert if error rate > 5%
gcloud alpha monitoring policies create \
  --notification-channels=CHANNEL_ID \
  --display-name="High Error Rate" \
  --condition-threshold-value=0.05 \
  --condition-threshold-duration=300s
```

### Performance Monitoring

**Key Metrics to Track:**
- **Request latency**: Should be < 500ms (p95)
- **Error rate**: Should be < 1%
- **Instance count**: Monitor scaling behavior
- **Firestore reads**: Track cost

**Query Performance:**
```python
import time

async def query_with_logging(collection, filters):
    start = time.time()
    results = db.query(collection, filters=filters)
    duration = time.time() - start

    logger.info(f"Query {collection} took {duration:.3f}s")

    if duration > 1.0:
        logger.warning(f"Slow query: {collection} ({duration:.3f}s)")

    return results
```

---

## Production Deployment Checklist

### Pre-Deployment
- [ ] GCP project created (`giftupoint-prod`)
- [ ] Billing account linked
- [ ] All APIs enabled (Run, Firestore, Storage, etc.)
- [ ] Firestore database created (asia-southeast2)
- [ ] Cloud Storage bucket created (`giftupoint-images`)
- [ ] Service account created with proper permissions
- [ ] Secret Manager secrets configured
- [ ] Firestore indexes created

### Deployment
- [ ] `cloudbuild.yaml` configured
- [ ] GitHub repository connected to Cloud Build
- [ ] Build trigger created (push to `main`)
- [ ] Environment variables set in Cloud Run
- [ ] Service deployed successfully
- [ ] Health endpoint returns 200 OK
- [ ] Twilio webhook configured with Cloud Run URL

### Post-Deployment
- [ ] Send test transaction
- [ ] Send test WhatsApp message
- [ ] Check Cloud Logs for errors
- [ ] Monitor for 24 hours
- [ ] Set up budget alerts
- [ ] Set up error alerting (email/Slack)
- [ ] Document service URL for team

---

## Support Resources

- **GCP Documentation**: [cloud.google.com/docs](https://cloud.google.com/docs)
- **Cloud Run Docs**: [cloud.google.com/run/docs](https://cloud.google.com/run/docs)
- **Firestore Docs**: [cloud.google.com/firestore/docs](https://cloud.google.com/firestore/docs)
- **Support**: Console → Support → Create case
- **Pricing Calculator**: [cloud.google.com/products/calculator](https://cloud.google.com/products/calculator)

---

**Last Updated**: December 2025
**Status**: ✅ Production-Ready
**Region**: asia-southeast2 (Jakarta)
