import { Duration, Stack, StackProps } from "aws-cdk-lib";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import { Runtime, Function as LambdaFunctionConstruct, Code } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Table } from "aws-cdk-lib/aws-dynamodb";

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
    };

    this.readerLambda = new LambdaFunctionConstruct(this, "ReaderLambda", {
      runtime: Runtime.PYTHON_3_11,
      handler: "handler.handler",
      code: Code.fromAsset("lambda/reader"),
      timeout: Duration.seconds(10),
      environment: commonEnv,
    });

    this.adminLambda = new LambdaFunctionConstruct(this, "AdminLambda", {
      runtime: Runtime.PYTHON_3_11,
      handler: "handler.handler",
      code: Code.fromAsset("lambda/admin"),
      timeout: Duration.seconds(10),
      environment: commonEnv,
    });

    props.auditTable.grantWriteData(this.adminLambda);
    props.catalogTable.grantReadWriteData(this.adminLambda);
    props.catalogTable.grantReadData(this.readerLambda);

    const syncRule = new Rule(this, "CatalogSyncRule", {
      schedule: Schedule.rate(Duration.minutes(30)),
    });

    syncRule.addTarget(new LambdaFunction(this.readerLambda));
  }
}
