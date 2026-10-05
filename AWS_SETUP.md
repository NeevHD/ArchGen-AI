# AWS Setup Guide for ArchGen AI

This document explains the architecture, features, and AWS setup required for ArchGen AI.

## Project Architecture
- **Frontend**: Next.js, React Flow
- **Backend**: FastAPI (Python), Google GenAI
- **Storage**: DynamoDB (Architectures), S3 (Exports & Snapshots)
- **Authentication**: Amazon Cognito
- **Monitoring**: CloudWatch
- **Deployment**: EC2

## Application Code Already Implemented
The application has been prepared to use AWS services once configured. The codebase includes:
- Cognito UI (Login/Signup placeholders) and session management logic.
- DynamoDB data access layer for CRUD operations on architectures.
- S3 upload/download logic for architecture snapshots and PNG exports.
- CloudWatch structured logging and a `/health` endpoint.
- Architecture intelligence engine, cost estimation, versioning, and reports.

## AWS Configuration That Must Be Performed Manually

**WARNING**: Do NOT hard-code AWS credentials. Use IAM Roles for EC2 and environment variables for local development.

### 1. Amazon Cognito Setup
1. Create a Cognito User Pool.
2. Configure App Clients (without client secret for SPA).
3. Set up environment variables: `NEXT_PUBLIC_COGNITO_USER_POOL_ID`, `NEXT_PUBLIC_COGNITO_CLIENT_ID`.

### 2. Amazon DynamoDB Setup
1. Create a table named `ArchGenArchitectures`.
2. Partition Key: `userId` (String).
3. Sort Key: `architectureId` (String).
4. Configure environment variables in backend: `AWS_REGION`, `DYNAMODB_TABLE_NAME`.

### 3. Amazon S3 Setup
1. Create a private S3 bucket.
2. **S3 Versioning**: Enable Versioning on the bucket to keep historical versions of exports and snapshots.
3. **S3 Lifecycle**: Configure lifecycle rules to transition older versions to standard-IA or Glacier, and expire incomplete multipart uploads.
4. Set environment variable: `S3_BUCKET_NAME`.

### 4. IAM & EC2 Deployment
Create a least-privilege IAM policy:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:PutItem",
        "dynamodb:GetItem",
        "dynamodb:Query",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem"
      ],
      "Resource": "arn:aws:dynamodb:REGION:ACCOUNT:table/ArchGenArchitectures"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject"
      ],
      "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:REGION:ACCOUNT:log-group/ArchGenAI:*"
    }
  ]
}
```
Attach this policy to an IAM Role, and attach the Role to the EC2 instance. Deploy the Next.js app and FastAPI app using process managers like PM2 or systemd.

## Local Development
The project works locally without AWS resources. When AWS variables are omitted, the app will fall back to local-only mode, and cloud persistence features will gracefully display "Cloud persistence is not configured."
