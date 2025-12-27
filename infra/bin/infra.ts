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

const parseContextUrls = (key: string) => {
  const raw = app.node.tryGetContext(key);
  if (!raw || typeof raw !== "string") return undefined;
  const urls = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return urls.length ? urls : undefined;
};

const dataStack = new DataStack(app, "DataStack", {
  env,
  stackName: "datagov-dap-accesshub-data",
});
const authStack = new AuthStack(app, "AuthStack", {
  env,
  stackName: "datagov-dap-accesshub-auth",
  callbackUrls: parseContextUrls("cognitoCallbackUrls"),
  logoutUrls: parseContextUrls("cognitoLogoutUrls"),
});
const computeStack = new ComputeStack(app, "ComputeStack", {
  env,
  stackName: "datagov-dap-accesshub-compute",
  auditTable: dataStack.auditTable,
  catalogTable: dataStack.catalogTable,
});

const apiStack = new ApiStack(app, "ApiStack", {
  env,
  stackName: "datagov-dap-accesshub-api",
  userPool: authStack.userPool,
  readerLambda: computeStack.readerLambda,
  adminLambda: computeStack.adminLambda,
});

new ObservabilityStack(app, "ObservabilityStack", {
  env,
  stackName: "datagov-dap-accesshub-observability",
  readerLambda: computeStack.readerLambda,
  adminLambda: computeStack.adminLambda,
});

new FrontendStack(app, "FrontendStack", {
  env,
  stackName: "datagov-dap-accesshub-frontend",
  api: apiStack.api,
});
