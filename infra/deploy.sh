#!/usr/bin/env bash
set -euo pipefail

SSO_INSTANCE_ARN="arn:aws:sso:::instance/ssoins-7230ada41337c22a"
IDENTITY_STORE_ID="d-9b6707f9f3"

echo "CDK bootstrap..."
npx cdk bootstrap

echo "CDK deploy with SSO context..."
npx cdk deploy \
  -c ssoInstanceArn="${SSO_INSTANCE_ARN}" \
  -c identityStoreId="${IDENTITY_STORE_ID}"
