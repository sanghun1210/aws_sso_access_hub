import { Stack, StackProps } from "aws-cdk-lib";
import {
  CognitoUserPoolsAuthorizer,
  LambdaIntegration,
  MethodOptions,
  RestApi,
} from "aws-cdk-lib/aws-apigateway";
import { UserPool } from "aws-cdk-lib/aws-cognito";
import { Function as LambdaFunction } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

export type ApiStackProps = StackProps & {
  userPool: UserPool;
  readerLambda: LambdaFunction;
  adminLambda: LambdaFunction;
};

export class ApiStack extends Stack {
  public readonly api: RestApi;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    this.api = new RestApi(this, "AccessHubApi", {
      restApiName: "dap-access-hub",
    });

    const authorizer = new CognitoUserPoolsAuthorizer(this, "CognitoAuthorizer", {
      cognitoUserPools: [props.userPool],
    });

    const authOptions: MethodOptions = {
      authorizer,
      authorizationType: authorizer.authorizationType,
    };

    const viewer = this.api.root.addResource("viewer");
    const admin = this.api.root.addResource("admin");

    const viewerIntegration = new LambdaIntegration(props.readerLambda);
    const adminIntegration = new LambdaIntegration(props.adminLambda);

    viewer.addResource("users").addMethod("GET", viewerIntegration, authOptions);
    viewer.addResource("groups").addMethod("GET", viewerIntegration, authOptions);
    viewer.addResource("projects").addMethod("GET", viewerIntegration, authOptions);
    viewer.addResource("accounts").addMethod("GET", viewerIntegration, authOptions);
    viewer.addResource("audit-logs").addMethod("GET", viewerIntegration, authOptions);

    const group = admin.addResource("group");
    group.addMethod("POST", adminIntegration, authOptions);
    group.addMethod("PATCH", adminIntegration, authOptions);
    group.addMethod("DELETE", adminIntegration, authOptions);

    const membership = admin.addResource("membership");
    membership.addMethod("POST", adminIntegration, authOptions);
    membership.addMethod("DELETE", adminIntegration, authOptions);

    const health = this.api.root.addResource("health");
    health.addMethod("GET", viewerIntegration);
  }
}
