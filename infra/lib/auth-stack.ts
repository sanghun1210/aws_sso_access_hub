import { CfnOutput, Stack, StackProps } from "aws-cdk-lib";
import {
  AccountRecovery,
  OAuthScope,
  UserPool,
  UserPoolClient,
  UserPoolDomain,
} from "aws-cdk-lib/aws-cognito";
import { Construct } from "constructs";

export class AuthStack extends Stack {
  public readonly userPool: UserPool;
  public readonly userPoolClient: UserPoolClient;
  public readonly userPoolClientPublic: UserPoolClient;
  public readonly userPoolDomain: UserPoolDomain;

  constructor(scope: Construct, id: string, props?: StackProps & { callbackUrls?: string[]; logoutUrls?: string[] }) {
    super(scope, id, props);

    const callbackUrls = props?.callbackUrls?.length ? props.callbackUrls : ["http://localhost:5173/auth/callback"];
    const logoutUrls = props?.logoutUrls?.length ? props.logoutUrls : ["http://localhost:5173/"];

    this.userPool = new UserPool(this, "UserPool", {
      userPoolName: "datagov-dap-accesshub-userpool",
      selfSignUpEnabled: false,
      accountRecovery: AccountRecovery.EMAIL_ONLY,
    });

    this.userPoolClient = new UserPoolClient(this, "UserPoolClient", {
      userPool: this.userPool,
      userPoolClientName: "datagov-dap-accesshub-userpool-client",
      oAuth: {
        callbackUrls,
        logoutUrls,
        flows: {
          authorizationCodeGrant: true,
        },
        scopes: [OAuthScope.EMAIL, OAuthScope.OPENID, OAuthScope.PROFILE],
      },
    });

    this.userPoolClientPublic = new UserPoolClient(this, "UserPoolClientPublic", {
      userPool: this.userPool,
      generateSecret: false,
      userPoolClientName: "datagov-dap-accesshub-userpool-client-public",
      oAuth: {
        callbackUrls,
        logoutUrls,
        flows: {
          authorizationCodeGrant: true,
        },
        scopes: [OAuthScope.EMAIL, OAuthScope.OPENID, OAuthScope.PROFILE],
      },
    });

    this.userPoolDomain = new UserPoolDomain(this, "UserPoolDomain", {
      userPool: this.userPool,
      cognitoDomain: {
        domainPrefix: `${id.toLowerCase()}-auth`,
      },
    });

    new CfnOutput(this, "UserPoolId", {
      value: this.userPool.userPoolId,
    });

    new CfnOutput(this, "UserPoolClientId", {
      value: this.userPoolClientPublic.userPoolClientId,
    });
  }
}
