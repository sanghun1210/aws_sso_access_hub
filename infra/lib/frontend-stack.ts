import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import { RestApi } from "aws-cdk-lib/aws-apigateway";
import { UserPool, UserPoolClient } from "aws-cdk-lib/aws-cognito";
import { Construct } from "constructs";

export type FrontendStackProps = StackProps & {
  api: RestApi;
  userPool: UserPool;
  userPoolClient: UserPoolClient;
};

export class FrontendStack extends Stack {
  constructor(scope: Construct, id: string, props: FrontendStackProps) {
    super(scope, id, props);

    new CfnOutput(this, "ApiBaseUrl", {
      value: props.api.url,
    });

    new CfnOutput(this, "UserPoolId", {
      value: props.userPool.userPoolId,
    });

    new CfnOutput(this, "UserPoolClientId", {
      value: props.userPoolClient.userPoolClientId,
    });
  }
}
