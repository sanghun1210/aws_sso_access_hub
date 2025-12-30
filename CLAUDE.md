# CLAUDE.md

이 파일은 이 저장소에서 작업할 때 Claude Code (claude.ai/code)에게 가이드를 제공합니다.

## 프로젝트 개요

DataGov DAP Access Hub는 감사 로깅과 함께 SSO 사용자, 그룹, 계정 할당을 관리하는 내부 AWS 콘솔입니다. 이 시스템은 DataZone + Identity Center 운영을 대상으로 하며, 드릴다운 네비게이션(프로젝트 → 그룹 → 사용자)이 있는 셀프서비스 검색 중심 UX를 사용합니다.

**모든 커뮤니케이션과 커밋은 한글로 작성해야 합니다.**

## 개발 명령어

### 프론트엔드 (React SPA)
```bash
npm install              # 의존성 설치
npm run dev              # 개발 서버 시작 (Vite)
npm run build            # 프로덕션 빌드 (TypeScript + Vite)
npm run preview          # 프로덕션 빌드 미리보기
npm test                 # 테스트 실행 (Vitest)
npm run test:ui          # 테스트 UI로 실행
npm run test:coverage    # 커버리지와 함께 테스트 실행
```

### 인프라 (AWS CDK)
```bash
cd infra
npm install              # CDK 의존성 설치
npm run build            # TypeScript를 JS로 컴파일
npm run watch            # 개발용 워치 모드
npm run test             # Jest 단위 테스트 실행
npx cdk bootstrap        # CDK 부트스트랩 (최초 1회)
npx cdk synth            # CloudFormation 템플릿 합성
npx cdk diff             # 배포된 스택과 현재 상태 비교
npx cdk deploy           # 모든 스택 배포

# 필수 컨텍스트와 함께 배포
npx cdk deploy -c ssoInstanceArn=... -c identityStoreId=...

# 특정 스택만 배포
npx cdk deploy AuthStack -c ssoInstanceArn=... -c identityStoreId=...
```

## 아키텍처

### 스택 구성 (CDK)
인프라는 `infra/lib/`에 6개의 독립적인 스택으로 분리되어 있습니다:

- **DataStack** (`data-stack.ts`): GSI 및 TTL이 있는 DynamoDB 테이블 (Audit + Catalog)
- **AuthStack** (`auth-stack.ts`): Cognito User Pool, Client (PKCE), Domain, Groups (ct-admin/coe-admin)
- **ComputeStack** (`compute-stack.ts`): Lambda 함수 (reader/admin), EventBridge 스케줄러
- **ApiStack** (`api-stack.ts`): API Gateway (REST) + Cognito Authorizer, `/viewer/**` 및 `/admin/**` 라우트
- **ObservabilityStack** (`observability-stack.ts`): CloudWatch Logs, Alarms, SNS 토픽
- **FrontendStack** (`frontend-stack.ts`): VITE_* 환경 변수가 있는 Amplify Hosting

### Lambda 함수
`infra/lambda/`에 위치:

- **reader** (`reader/handler.py`): 읽기 전용 작업, Catalog 캐시(DynamoDB) 조회 후 IdentityStore API로 폴백
  - `/viewer/*` 엔드포인트 구현 (users, groups, projects, accounts, audit-logs)
  - 계열사 기반 필터링 및 페이지네이션 처리
  - 그룹 메타데이터 파싱을 위해 `group_parser.py` 사용

- **admin** (`admin/handler.py`): 관리자 그룹 검증 및 전체 감사 로깅이 있는 쓰기 작업
  - `/admin/*` 엔드포인트 구현 (그룹 CRUD, 멤버십 관리)
  - 성공 및 실패 이벤트 모두 Audit 테이블에 기록
  - CoE 관리자에 대한 계열사 스코프 강제

### 프론트엔드 아키텍처
Vite를 사용하는 `src/`의 React 19 SPA:

- **라우팅**: 역할 기반 접근 제어가 있는 React Router
- **인증**: OAuth2 Code Grant + PKCE 플로우가 있는 Cognito Hosted UI (`src/auth.ts`)
  - `id_token`(기본) 및 `access_token`을 localStorage에 저장
  - CSRF 보호가 있는 sessionStorage의 상태 관리

- **권한 부여**: 3단계 역할 모델 (`src/access.ts`):
  - CT Admin: 모든 데이터 및 작업에 대한 전체 액세스
  - CoE Admin: 계열사 그룹으로 범위 제한 (모두 읽기, 본인 계열사만 쓰기)
  - User: 프로젝트 및 제한된 사용자 데이터에 대한 읽기 전용 액세스

- **API 레이어** (`src/api/`):
  - `client.ts`: 인증 헤더 주입이 있는 핵심 HTTP 클라이언트
  - `liveApi.ts`: 실제 백엔드 통합
  - `mockApi.ts`: 개발용 Mock 데이터
  - `VITE_API_MODE`를 통한 환경 기반 전환

- **레이아웃** (`src/layouts/`):
  - `AppShell`: 메인 레이아웃 컨테이너 (22줄로 축소, Phase 1.2 리팩토링 완료)

- **페이지** (`src/pages/`): Dashboard, UserDirectory, GroupDirectory, ProjectDirectory, AuditLog

- **컴포넌트** (`src/components/`):
  - **데이터 표시**: DataTable, SearchBar, StatCard, LoadingState, ErrorState
  - **레이아웃 요소**: Sidebar, TopBar, ProfileDropdown (AppShell에서 분리)

- **커스텀 훅** (`src/hooks/`):
  - `useFilteredData`: 검색 기능을 위한 범용 데이터 필터링 훅
  - `useTheme`: 테마 관리 (localStorage 지속성이 있는 light/dark 모드)
  - `useAuth`: 탭 간 동기화가 있는 인증 상태 관리

- **테스트** (`src/hooks/__tests__/`, `src/components/__tests__/`):
  - Vitest + React Testing Library 사용
  - 90개 테스트, 98.59% 커버리지
  - 모든 핵심 훅 및 컴포넌트 테스트 완료

- **스타일링**: Tailwind CSS + shadcn/ui (Radix) + 다크 모드 지원

### 데이터 모델

**DynamoDB Catalog 테이블** (SSO/Orgs의 key-value 캐시):
- 타입: `affiliate`, `project`, `group`, `user`
- 계열사 스코프 키: `affiliateCode` (소문자 정규화)
- 프로젝트 ID 규칙: `dz-<affiliateCode>-<projectKey>`
- 그룹 타입: DZ (DataZone 고정), 향후: SHARED, QS, CONTROL
- GSI: 필터링 및 집계를 위한 `type-index`, `affiliate-index`

**DynamoDB Audit 테이블** (모든 쓰기 작업):
- pk: `audit#YYYY-MM-DD`
- sk: `req#<uuid>`
- 필드: actor, action, resource, status, timestamp, ttl
- GSI: `actor-index`, `resource-index`, `action-index`, `status-index`

### 권한 모델

**3단계 계층**:
1. CT Admin (Control Tower Admin): 전체 액세스, 계열사 제한 없음, 모든 그룹/사용자/프로젝트 관리 가능
2. CoE Admin (Affiliate CoE): 본인 계열사로 범위 제한, 범위 내에서 그룹/멤버 관리 가능
3. User: 프로젝트 및 사용자 디렉토리에 대한 읽기 전용 액세스

**접근 매트릭스**:
| 메뉴/기능 | CT Admin | CoE Admin | User |
|----------|----------|-----------|------|
| Dashboard | R (전체) | R (본인 계열사) | R (제한) |
| User Directory | RW (전체) | R (전체) / W (본인 계열사 그룹만) | R (제한) |
| Group Directory | RW (전체) | RW (본인 계열사만) | - |
| Project Directory | R (전체) | R (전체) | R (읽기 전용) |
| Audit Log | R (전체) | - | - |

## 주요 구현 패턴

### 커스텀 훅 사용법

**useFilteredData** - 페이지 간 중복 필터링 로직 제거:
```typescript
// UserDirectory, GroupDirectory, ProjectDirectory에서 사용
const filtered = useFilteredData(data, query, ["name", "email", "id"]);
```
- null/undefined 값 자동 처리
- 성능 최적화를 위해 useMemo 사용
- 다중 필드 검색 지원

**useTheme** - 중앙 집중식 테마 관리:
```typescript
const { theme, toggleTheme } = useTheme();
```
- localStorage에 테마 기본 설정 저장 (light/dark)
- DOM에 테마 클래스 자동 적용
- 간단한 토글 방식으로 단순화 (system 모드 제거)

**useAuth** - 탭 간 동기화가 있는 인증 상태:
```typescript
const { isAuthenticated, profile, role } = useAuth();
```
- storage 이벤트를 통해 브라우저 탭 간 인증 상태 동기화
- 라우트 변경 시 자동 업데이트
- 프로필에서 계산된 사용자 역할 제공

### 그룹 메타데이터 파싱
시스템은 그룹 이름에서 계열사 코드 및 프로젝트 메타데이터를 추출하기 위해 패턴 매칭을 사용합니다:
- `infra/lambda/reader/group_parser.py`에 파싱 로직 포함
- DataZone 패턴: `dz-<affiliate>-<project>-<role>`
- 패턴이 일치하지 않을 때 description/name으로 폴백
- 모든 `affiliateCode` 값은 저장을 위해 소문자로 정규화

### API 권한 부여
- `/viewer/**` 라우트: Cognito JWT 검증만 (모든 인증된 사용자)
- `/admin/**` 라우트: Lambda에서 추가 관리자 그룹 멤버십 확인
- CoE 관리자: 백엔드가 쓰기 작업에 대한 계열사 스코프 강제

### 감사 로깅
모든 관리 작업(그룹 생성/업데이트/삭제, 멤버 추가/제거)은 다음을 수행해야 합니다:
1. action/actor/resource와 함께 시도 기록
2. 적절한 상태와 함께 성공 및 실패 모두 로그
3. `AUDIT_TTL_DAYS` 환경 변수를 기반으로 TTL 설정

### 환경 구성
프론트엔드에는 다음 VITE_* 변수가 필요합니다 (`.env.example` 참조):
- `VITE_API_MODE`: `mock` 또는 `live`
- `VITE_API_BASE_URL`: 백엔드 API 엔드포인트
- `VITE_COGNITO_DOMAIN`: Hosted UI를 위한 Cognito 도메인
- `VITE_COGNITO_CLIENT_ID`: Public 클라이언트 ID (시크릿 없음)
- `VITE_COGNITO_REDIRECT_URI`: OAuth 콜백 URL
- `VITE_COGNITO_LOGOUT_URI`: 로그아웃 후 리디렉션
- `VITE_COGNITO_CT_ADMIN_GROUP`: CT 관리자 그룹 이름
- `VITE_COGNITO_COE_ADMIN_GROUP`: CoE 관리자 그룹 이름

## 개발 워크플로

### 프론트엔드 변경 작업
1. 개발 서버 시작: `npm run dev`
2. `src/components/` 또는 `src/pages/`에서 컴포넌트 편집
3. API 변경 시 `src/api/liveApi.ts`와 `src/api/mockApi.ts`를 병렬로 업데이트
4. 권한 변경 시 `src/access.ts` 업데이트
5. 공유 로직의 경우 `src/hooks/`에 커스텀 훅 생성 고려:
   - 데이터 필터링/검색: `useFilteredData` 사용 또는 확장
   - 상태 관리: `useAuth` 및 `useTheme`의 패턴 따르기
   - 항상 타입 안전성을 위해 TypeScript 사용
6. **테스트 작성** (새 컴포넌트/훅 생성 시):
   - 테스트 파일 생성: `컴포넌트명.test.tsx` 또는 `훅명.test.ts`
   - 기본 동작, 엣지 케이스, 사용자 상호작용 테스트
   - `npm test` 실행하여 테스트 통과 확인

### 백엔드 변경 작업
1. Lambda 코드: `infra/lambda/reader/handler.py` 또는 `infra/lambda/admin/handler.py` 편집
2. 스택 변경: `infra/lib/`의 해당 스택 파일 편집
3. 빌드: `cd infra && npm run build`
4. 가능하면 Mock 이벤트로 로컬 테스트
5. 배포: `npx cdk deploy ComputeStack` (또는 관련 스택)

### 새 API 엔드포인트 추가
1. Lambda 핸들러에서 정의 (reader 또는 admin)
2. 필요 시 `infra/lib/api-stack.ts`에서 API Gateway 라우트 업데이트
3. `src/api/liveApi.ts`에 TypeScript 인터페이스 추가
4. `src/api/mockApi.ts`에 Mock 버전 구현
5. `src/api/index.ts` exports 업데이트

### 테스트
- **자동 테스트** (프론트엔드):
  - `npm test` - Vitest로 유닛/통합 테스트 실행
  - `npm run test:ui` - 테스트 UI로 실행 (개발 중 유용)
  - `npm run test:coverage` - 커버리지 리포트 생성
  - 테스트 작성 시:
    - 모든 커스텀 훅은 `src/hooks/__tests__/`에 테스트 작성
    - 모든 컴포넌트는 `src/components/__tests__/`에 테스트 작성
    - React Testing Library 사용 (렌더링, 사용자 이벤트, assertion)
    - vitest의 vi.mock()으로 외부 의존성 모킹
- **수동 테스트**:
  - 프론트엔드: Mock 모드를 사용하여 `npm run dev`로 테스트
  - 백엔드: AWS에 배포하고 실제 Identity Center 데이터로 테스트
  - 항상 다양한 사용자 역할(CT Admin, CoE Admin, User)로 테스트

### Git 커밋
- **커밋 메시지는 한글로 작성**
- **Claude/AI 관련 내용 포함 금지** (예: "🤖 Generated with Claude Code", "Co-Authored-By: Claude" 등)
- 간결하고 명확한 제목 (현재 시제 사용)
- 필요 시 본문에 세부 변경 사항 나열
- 예시:
  ```
  사용자 디렉토리 검색 기능 개선

  - 필터링 로직을 useFilteredData 훅으로 추출
  - 다중 필드 검색 지원
  - 성능 최적화
  ```

## 중요한 제약 사항

### 인증 플로우
- Public Cognito 클라이언트와 함께 PKCE 플로우 사용 (클라이언트 시크릿 없음)
- 프론트엔드는 `id_token`을 기본 토큰으로 저장 (API Gateway Cognito Authorizer가 예상)
- `access_token`도 저장되지만 현재 사용되지 않음
- 토큰 만료는 localStorage에서 자동 정리와 함께 추적

### Catalog 제약 사항
- 빈 `affiliateCode` 필드는 저장되지 않음 (GSI 제약 위반 방지)
- 그룹 이름이 표준 패턴을 따르지 않을 수 있음 - 파서가 엣지 케이스 처리
- 프로젝트는 Catalog 동기화 중 그룹에서 파생됨
- 모든 계열사 코드는 일관성을 위해 소문자로 정규화

### 배포 의존성
- CDK 컨텍스트로 `ssoInstanceArn` 및 `identityStoreId`를 제공해야 함
- Cognito 콜백/로그아웃 URL은 프론트엔드 배포 URL과 일치해야 함
- 환경별로 CORS origin 구성
- Feature flag가 프로덕션에서 쓰기 작업을 게이트할 수 있음

## 참조 문서

상세한 사양은 `docs/` 디렉토리를 참조하세요:
- `mapping-rules.md`: 그룹 이름 패턴 및 계열사 추출 규칙
- `catalog-snapshot.md`: Catalog 데이터 구조 예시
- `viewer-validation-checklist.md`: 읽기 작업을 위한 테스트 체크리스트
- `affiliate-mapping.md`: 계열사 코드 매핑 세부 정보

완전한 아키텍처 사양, 권한 매트릭스, API 계약 및 데이터 스키마는 `AGENTS.md`를 참조하세요.

구현 로드맵 및 현재 진행 상태는 `PLAN.md`를 참조하세요.
