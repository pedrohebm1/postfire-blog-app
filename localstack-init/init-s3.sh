#!/usr/bin/env bash
set -e

echo "Creating S3 bucket..."
awslocal s3 mb s3://postfire-bucket --region sa-east-1 || true
echo "S3 bucket created successfully."
