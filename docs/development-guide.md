# 개발 가이드

DataGov DAP Access Hub 개발 시 참조하는 상세 워크플로, 테스트, 배포 가이드입니다.

## 개발 환경 설정

### 프론트엔드 설정
```bash
npm install              # 의존성 설치
cp .env.example .env     # 환경 변수 파일 생성 및 편집
npm run dev              # 개발 서버 시작 (http://localhost:5173)
```

### 인프라 설정
```bash
cd infra
npm install              # CDK 의존성 설치
npm run build            # TypeScript 컴파일

# CDK 부트스트랩 (최초 1회만)
npx cdk bootstrap

# 스택 차이 확인
npx cdk diff -c ssoInstanceArn=... -c identityStoreId=...
```

## 프론트엔드 개발 워크플로

### 1. 컴포넌트 개발
1. 개발 서버 시작: `npm run dev`
2. `src/components/` 또는 `src/pages/`에서 컴포넌트 편집
3. Hot reload로 즉시 변경사항 확인
4. TypeScript 타입 에러 확인 및 수정

### 2. API 변경
API를 변경할 때는 Mock과 Live 모드를 **병렬로 유지**해야 합니다:

1. `src/api/liveApi.ts`에 실제 API 구현
2. `src/api/mockApi.ts`에 Mock 데이터 구현
3. `src/api/index.ts`에 타입 인터페이스 정의
4. 환경 변수 `VITE_API_MODE`로 전환 (mock/live)

예시:
```typescript
// src/api/index.ts
export interface User {
  userId: string;
  userName: string;
  email: string;
  status: string;
}

// src/api/liveApi.ts
export async function getUsers(): Promise<User[]> {
  const response = await apiClient.get('/viewer/users');
  return response.data.items;
}

// src/api/mockApi.ts
export async function getUsers(): Promise<User[]> {
  return [
    { userId: '1', userName: 'Test User', email: 'test@example.com', status: 'ACTIVE' }
  ];
}
```

### 3. 권한 변경
`src/access.ts`에서 권한 관련 로직 관리:
```typescript
export function canManageGroups(role: UserRole, affiliateCode?: string): boolean {
  if (role === 'ct-admin') return true;
  if (role === 'coe-admin' && affiliateCode) return true;
  return false;
}
```

### 4. 커스텀 훅 사용
공유 로직은 커스텀 훅으로 추출:

**useFilteredData** - 데이터 필터링/검색:
```typescript
// UserDirectory, GroupDirectory, ProjectDirectory에서 사용
import { useFilteredData } from '@/hooks/useFilteredData';

const filtered = useFilteredData(data, query, ["name", "email", "id"]);
```
- null/undefined 값 자동 처리
- 성능 최적화를 위해 useMemo 사용
- 다중 필드 검색 지원

**useTheme** - 테마 관리:
```typescript
import { useTheme } from '@/hooks/useTheme';

const { theme, toggleTheme } = useTheme();
```
- localStorage에 테마 기본 설정 저장 (light/dark)
- DOM에 테마 클래스 자동 적용
- 간단한 토글 방식

**useAuth** - 인증 상태 관리:
```typescript
import { useAuth } from '@/hooks/useAuth';

const { isAuthenticated, profile, role } = useAuth();
```
- storage 이벤트를 통해 브라우저 탭 간 인증 상태 동기화
- 라우트 변경 시 자동 업데이트
- 프로필에서 계산된 사용자 역할 제공

### 5. 스타일링
Tailwind CSS + shadcn/ui 사용:
```tsx
// Tailwind 유틸리티 클래스 사용
<div className="flex items-center justify-between p-4 bg-background">
  <Button variant="outline">Click me</Button>
</div>

// shadcn/ui 컴포넌트 사용
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
```

## 백엔드 개발 워크플로

### 1. Lambda 함수 변경
Lambda 코드는 `infra/lambda/`에 위치:

**reader Lambda** (`reader/handler.py`):
- 읽기 전용 작업
- Catalog 캐시(DynamoDB) 조회 후 IdentityStore API로 폴백
- `/viewer/*` 엔드포인트 구현

**admin Lambda** (`admin/handler.py`):
- 쓰기 작업 (그룹 CRUD, 멤버십 관리)
- 관리자 그룹 검증
- 성공/실패 모두 Audit 테이블에 기록

### 2. CDK 스택 변경
스택 파일은 `infra/lib/`에 위치:

```bash
# 스택 편집 후 빌드
cd infra
npm run build

# 변경사항 확인
npx cdk diff -c ssoInstanceArn=... -c identityStoreId=...

# 특정 스택만 배포
npx cdk deploy ComputeStack -c ssoInstanceArn=... -c identityStoreId=...
```

### 3. 그룹 메타데이터 파싱
시스템은 그룹 이름에서 계열사 코드 및 프로젝트 메타데이터를 추출:
- `infra/lambda/reader/group_parser.py`에 파싱 로직 포함
- DataZone 패턴: `dz-<affiliate>-<project>-<role>`
- 패턴이 일치하지 않을 때 description/name으로 폴백
- 모든 `affiliateCode` 값은 저장을 위해 소문자로 정규화

## 새 API 엔드포인트 추가

1. **Lambda 핸들러에서 정의** (reader 또는 admin):
```python
# infra/lambda/reader/handler.py
def get_new_resource(event, context):
    # 구현
    return {
        'statusCode': 200,
        'body': json.dumps({'items': []})
    }
```

2. **API Gateway 라우트 추가** (`infra/lib/api-stack.ts`):
```typescript
const newResource = viewerResource.addResource('new-resource');
newResource.addMethod('GET', new apigateway.LambdaIntegration(readerLambda), {
  authorizer: cognitoAuthorizer,
});
```

3. **프론트엔드 타입 정의** (`src/api/index.ts`):
```typescript
export interface NewResource {
  id: string;
  name: string;
}
```

4. **Live API 구현** (`src/api/liveApi.ts`):
```typescript
export async function getNewResources(): Promise<NewResource[]> {
  const response = await apiClient.get('/viewer/new-resource');
  return response.data.items;
}
```

5. **Mock API 구현** (`src/api/mockApi.ts`):
```typescript
export async function getNewResources(): Promise<NewResource[]> {
  return [{ id: '1', name: 'Mock Resource' }];
}
```

6. **API exports 업데이트** (`src/api/index.ts`):
```typescript
export { getNewResources } from './implementation';
```

## 테스트

### 자동 테스트 (프론트엔드)

**테스트 실행**:
```bash
npm test                 # Vitest로 유닛/통합 테스트 실행
npm run test:ui          # 테스트 UI로 실행 (개발 중 유용)
npm run test:coverage    # 커버리지 리포트 생성
```

**테스트 작성**:
1. 모든 커스텀 훅은 `src/hooks/__tests__/`에 테스트 작성
2. 모든 컴포넌트는 `src/components/__tests__/`에 테스트 작성
3. React Testing Library 사용 (렌더링, 사용자 이벤트, assertion)
4. vitest의 `vi.mock()`으로 외부 의존성 모킹

**예시**:
```typescript
// src/hooks/__tests__/useFilteredData.test.ts
import { renderHook } from '@testing-library/react';
import { useFilteredData } from '../useFilteredData';

describe('useFilteredData', () => {
  it('필터링된 데이터를 반환한다', () => {
    const data = [
      { name: 'Alice', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ];
    const { result } = renderHook(() =>
      useFilteredData(data, 'alice', ['name', 'email'])
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe('Alice');
  });
});
```

### 수동 테스트

**프론트엔드**:
- Mock 모드 사용: `VITE_API_MODE=mock npm run dev`
- Live 모드 사용: `VITE_API_MODE=live npm run dev`

**백엔드**:
- AWS에 배포 후 실제 Identity Center 데이터로 테스트
- 다양한 사용자 역할(CT Admin, CoE Admin, User)로 테스트

**테스트 체크리스트**:
- [ ] 인증 플로우 (로그인/로그아웃)
- [ ] 권한별 접근 제어 (CT Admin, CoE Admin, User)
- [ ] 검색/필터링 기능
- [ ] CRUD 작업 (그룹, 멤버십)
- [ ] 감사 로그 기록
- [ ] 에러 처리

## 배포

### 프론트엔드 배포
Amplify Hosting 사용 (자동 배포):
1. `main` 브랜치에 푸시
2. Amplify가 자동으로 빌드 및 배포
3. 환경 변수는 Amplify Console에서 설정

### 백엔드 배포

**전체 스택 배포**:
```bash
cd infra
npm run build
npx cdk deploy --all -c ssoInstanceArn=... -c identityStoreId=...
```

**특정 스택만 배포**:
```bash
npx cdk deploy ComputeStack -c ssoInstanceArn=... -c identityStoreId=...
```

**배포 전 확인**:
```bash
# 변경사항 확인
npx cdk diff -c ssoInstanceArn=... -c identityStoreId=...

# CloudFormation 템플릿 합성
npx cdk synth
```

### 배포 의존성
- CDK 컨텍스트로 `ssoInstanceArn` 및 `identityStoreId` 필수
- Cognito 콜백/로그아웃 URL은 프론트엔드 배포 URL과 일치해야 함
- 환경별로 CORS origin 구성
- Feature flag가 프로덕션에서 쓰기 작업을 게이트할 수 있음

## 환경 구성

### 프론트엔드 환경 변수 (.env)
```bash
VITE_API_MODE=mock                              # mock 또는 live
VITE_API_BASE_URL=https://api.example.com       # 백엔드 API 엔드포인트
VITE_COGNITO_DOMAIN=xxx.auth.region.amazoncognito.com
VITE_COGNITO_CLIENT_ID=xxx                      # Public 클라이언트 ID
VITE_COGNITO_REDIRECT_URI=http://localhost:5173 # OAuth 콜백 URL
VITE_COGNITO_LOGOUT_URI=http://localhost:5173   # 로그아웃 후 리디렉션
VITE_COGNITO_CT_ADMIN_GROUP=ct-admin            # CT 관리자 그룹 이름
VITE_COGNITO_COE_ADMIN_GROUP=coe-admin          # CoE 관리자 그룹 이름
```

### Lambda 환경 변수
CDK에서 자동으로 설정:
- `IDENTITY_STORE_ID`: Identity Store ID
- `SSO_INSTANCE_ARN`: SSO Instance ARN
- `AUDIT_TABLE_NAME`: Audit 테이블 이름
- `CATALOG_TABLE_NAME`: Catalog 테이블 이름
- `AUDIT_TTL_DAYS`: Audit 로그 TTL (기본: 90일)

## 트러블슈팅

### 프론트엔드

**문제**: Cognito 로그인 실패
- **해결**: `.env` 파일에서 `VITE_COGNITO_*` 변수 확인
- Cognito User Pool에서 콜백 URL이 정확히 등록되었는지 확인

**문제**: API 호출 실패
- **해결**: `VITE_API_BASE_URL`이 올바른지 확인
- 브라우저 개발자 도구에서 CORS 에러 확인
- API Gateway에서 CORS 설정 확인

### 백엔드

**문제**: Lambda 권한 에러
- **해결**: IAM 역할에 필요한 권한이 있는지 확인
- CloudWatch Logs에서 상세 에러 메시지 확인

**문제**: DynamoDB GSI 에러
- **해결**: `affiliateCode`가 빈 문자열이면 속성을 저장하지 않음
- GSI 파티션 키는 null/빈 값을 허용하지 않음

## 베스트 프랙티스

### 코드 작성
- TypeScript strict 모드 사용
- ESLint/Prettier로 코드 스타일 일관성 유지
- 공유 로직은 커스텀 훅으로 추출
- 컴포넌트는 단일 책임 원칙 따르기

### 보안
- 환경 변수에 민감한 정보 저장 금지
- API 토큰은 localStorage에 저장 (XSS 방지 주의)
- CSRF 보호를 위해 state 파라미터 사용
- 백엔드에서 권한 재검증 필수

### 성능
- React.memo, useMemo, useCallback 적절히 사용
- 큰 리스트는 가상화 (react-window) 고려
- API 응답 캐싱 (TanStack Query)
- 이미지 최적화 및 lazy loading

### 유지보수
- 주석은 "왜"에 집중 ("무엇"은 코드로 설명)
- 테스트 커버리지 유지
- 문서 업데이트 (코드 변경 시)
- 커밋 메시지 명확하게 작성
