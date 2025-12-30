import { Stack, StackProps } from "aws-cdk-lib";
import {
  CognitoUserPoolsAuthorizer,
  Cors,
  GatewayResponse,
  ResponseType,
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
      defaultCorsPreflightOptions: {
        allowOrigins: ["http://localhost:5173"],
        allowMethods: Cors.ALL_METHODS,
        allowHeaders: ["Authorization", "Content-Type"],
      },
    });

    const corsHeaders = {
      "Access-Control-Allow-Origin": "'http://localhost:5173'",
      "Access-Control-Allow-Headers": "'Authorization,Content-Type'",
      "Access-Control-Allow-Methods": "'GET,POST,PATCH,DELETE,OPTIONS'",
    };

    new GatewayResponse(this, "UnauthorizedResponse", {
      restApi: this.api,
      type: ResponseType.UNAUTHORIZED,
      responseHeaders: corsHeaders,
    });

    new GatewayResponse(this, "ForbiddenResponse", {
      restApi: this.api,
      type: ResponseType.ACCESS_DENIED,
      responseHeaders: corsHeaders,
    });

    new GatewayResponse(this, "Default4xxResponse", {
      restApi: this.api,
      type: ResponseType.DEFAULT_4XX,
      responseHeaders: corsHeaders,
    });

    new GatewayResponse(this, "Default5xxResponse", {
      restApi: this.api,
      type: ResponseType.DEFAULT_5XX,
      responseHeaders: corsHeaders,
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
    viewer.addResource("dashboard").addMethod("GET", viewerIntegration, authOptions);
    viewer.addResource("audit-logs").addMethod("GET", viewerIntegration, authOptions);

    const datazone = viewer.addResource("datazone");
    datazone.addResource("projects").addMethod("GET", viewerIntegration, authOptions);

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
