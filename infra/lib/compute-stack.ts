import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Runtime, Function as LambdaFunctionConstruct, Code } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Table } from "aws-cdk-lib/aws-dynamodb";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";

export type ComputeStackProps = StackProps & {
  auditTable: Table;
  catalogTable: Table;
};

export class ComputeStack extends Stack {
  public readonly readerLambda: LambdaFunctionConstruct;
  public readonly adminLambda: LambdaFunctionConstruct;

  constructor(scope: Construct, id: string, props: ComputeStackProps) {
    super(scope, id, props);

    const commonEnv = {
      AUDIT_TABLE_NAME: props.auditTable.tableName,
      CATALOG_TABLE_NAME: props.catalogTable.tableName,
      SSO_INSTANCE_ARN: this.node.tryGetContext("ssoInstanceArn") ?? "",
      IDENTITY_STORE_ID: this.node.tryGetContext("identityStoreId") ?? "",
      DATAZONE_DOMAIN_ID: this.node.tryGetContext("datazoneDomainId") ?? "",
      CORS_ORIGIN: this.node.tryGetContext("corsOrigin") ?? "http://localhost:5173",
    };

    this.readerLambda = new LambdaFunctionConstruct(this, "ReaderLambda", {
      functionName: "datagov-dap-accesshub-reader-lambda",
      runtime: Runtime.PYTHON_3_11,
      handler: "handler.handler",
      code: Code.fromAsset("lambda/reader"),
      timeout: Duration.seconds(30),
      memorySize: 512,
      environment: commonEnv,
    });

    this.adminLambda = new LambdaFunctionConstruct(this, "AdminLambda", {
      functionName: "datagov-dap-accesshub-admin-lambda",
      runtime: Runtime.PYTHON_3_11,
      handler: "handler.handler",
      code: Code.fromAsset("lambda/admin"),
      timeout: Duration.seconds(10),
      environment: commonEnv,
    });

    props.auditTable.grantWriteData(this.adminLambda);
    props.catalogTable.grantReadWriteData(this.adminLambda);
    props.catalogTable.grantReadWriteData(this.readerLambda);
    props.auditTable.grantReadData(this.readerLambda);

    this.readerLambda.addToRolePolicy(
      new PolicyStatement({
        actions: [
          "identitystore:ListUsers",
          "identitystore:DescribeUser",
          "identitystore:ListGroups",
          "identitystore:DescribeGroup",
          "identitystore:ListGroupMemberships",
          "sso:ListAccountAssignments",
          "sso:ListAccountsForProvisionedPermissionSet",
          "organizations:ListAccounts",
          "datazone:ListProjects",
          "datazone:GetProject",
        ],
        resources: ["*"],
      })
    );

    this.adminLambda.addToRolePolicy(
      new PolicyStatement({
        actions: [
          "identitystore:CreateGroup",
          "identitystore:UpdateGroup",
          "identitystore:DeleteGroup",
          "identitystore:CreateGroupMembership",
          "identitystore:DeleteGroupMembership",
          "identitystore:ListGroupMemberships",
        ],
        resources: ["*"],
      })
    );

    const syncRule = new Rule(this, "CatalogSyncRule", {
      ruleName: "datagov-dap-accesshub-catalog-sync-rule",
      schedule: Schedule.rate(Duration.minutes(30)),
    });

    syncRule.addTarget(new LambdaFunction(this.readerLambda));
  }
}
