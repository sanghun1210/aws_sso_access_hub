# Welcome to your CDK TypeScript project

This is a blank project for CDK development with TypeScript.

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

* `npm run build`   compile typescript to js
* `npm run watch`   watch for changes and compile
* `npm run test`    perform the jest unit tests
* `npx cdk deploy`  deploy this stack to your default AWS account/region
* `npx cdk diff`    compare deployed stack with current state
* `npx cdk synth`   emits the synthesized CloudFormation template

## 배포 준비
0) 의존성 설치
   - `npm install`
1) 부트스트랩
   - `npx cdk bootstrap`
2) 필수 컨텍스트 설정
   - `ssoInstanceArn`, `identityStoreId`
   - 예: `npx cdk deploy -c ssoInstanceArn=... -c identityStoreId=...`
3) (선택) Cognito Hosted UI 콜백/로그아웃 URL 설정
   - `cognitoCallbackUrls`, `cognitoLogoutUrls` (콤마로 복수 지정)
   - 예: `-c cognitoCallbackUrls=https://app.example.com/auth/callback -c cognitoLogoutUrls=https://app.example.com/`
4) 배포
   - `npx cdk deploy`

## 한 줄 배포 명령
```
cd infra && npx cdk bootstrap && npx cdk deploy -c ssoInstanceArn=arn:aws:sso:::instance/ssoins-7230ada41337c22a -c identityStoreId=d-9b6707f9f3
```

## 스택별 배포 (AuthStack 예시)
Hosted UI 콜백/로그아웃 URL은 AuthStack에만 적용되므로, 필요 시 AuthStack만 배포할 수 있습니다.

```
cd infra
npx cdk deploy AuthStack \
  -c ssoInstanceArn=... \
  -c identityStoreId=... \
  -c cognitoCallbackUrls=https://app.example.com/auth/callback \
  -c cognitoLogoutUrls=https://app.example.com/
```
