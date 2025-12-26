#!/usr/bin/env node
import { App } from "aws-cdk-lib";
import { ApiStack } from "../lib/api-stack";
import { AuthStack } from "../lib/auth-stack";
import { ComputeStack } from "../lib/compute-stack";
import { DataStack } from "../lib/data-stack";
import { FrontendStack } from "../lib/frontend-stack";
import { ObservabilityStack } from "../lib/observability-stack";

const app = new App();
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION };

const dataStack = new DataStack(app, "DataStack", { env });
const authStack = new AuthStack(app, "AuthStack", { env });
const computeStack = new ComputeStack(app, "ComputeStack", {
  env,
  auditTable: dataStack.auditTable,
  catalogTable: dataStack.catalogTable,
});

const apiStack = new ApiStack(app, "ApiStack", {
  env,
  userPool: authStack.userPool,
  readerLambda: computeStack.readerLambda,
  adminLambda: computeStack.adminLambda,
});

new ObservabilityStack(app, "ObservabilityStack", {
  env,
  readerLambda: computeStack.readerLambda,
  adminLambda: computeStack.adminLambda,
});

new FrontendStack(app, "FrontendStack", {
  env,
  api: apiStack.api,
  userPool: authStack.userPool,
  userPoolClient: authStack.userPoolClient,
});
