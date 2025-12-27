import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import { RestApi } from "aws-cdk-lib/aws-apigateway";
import { Construct } from "constructs";

export type FrontendStackProps = StackProps & {
  api: RestApi;
};

export class FrontendStack extends Stack {
  constructor(scope: Construct, id: string, props: FrontendStackProps) {
    super(scope, id, props);

    new CfnOutput(this, "ApiBaseUrl", {
      value: props.api.url,
    });
  }
}
