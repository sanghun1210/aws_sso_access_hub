# CLAUDE.md

이 파일은 Claude Code에게 프로젝트 가이드를 제공합니다.

## 프로젝트 개요

DataGov DAP Access Hub - SSO 사용자/그룹/계정 할당 관리 내부 AWS 콘솔
- **대상**: DataZone + Identity Center 운영
- **UX**: 검색 중심, 드릴다운 네비게이션 (프로젝트 → 그룹 → 사용자)
- **기술**: React 19 + Vite + TypeScript + AWS CDK + Lambda (Python) + DynamoDB

**중요: 모든 커뮤니케이션과 커밋은 한글로 작성, Claude/AI 관련 내용 포함 금지**

## 빠른 시작

```bash
# 프론트엔드
npm install && npm run dev

# 인프라 배포 (cdk.json에 설정값 저장되어 있음)
cd infra
npm install && npm run build
npx cdk deploy ComputeStack ApiStack
```

**참고**: `ssoInstanceArn`, `identityStoreId`, `datazoneDomainId`는 `infra/cdk.json`에 이미 설정되어 있습니다.

## 핵심 아키텍처

**기술 스택**:
- 프론트: React 19 + Vite + TypeScript + Tailwind + shadcn/ui
- 백엔드: API Gateway + Lambda + Cognito Authorizer
- 데이터: DynamoDB (Audit + Catalog) + Identity Center API + DataZone API

**권한 모델 (3단계)**:
1. CT Admin - 전체 액세스
2. CoE Admin - 본인 계열사만
3. User - 읽기 전용

**CDK 스택**: DataStack, AuthStack, ComputeStack, ApiStack, ObservabilityStack, FrontendStack

**주요 기능**:
- 사용자/그룹/프로젝트 디렉토리 (Identity Center 동기화)
- DataZone 프로젝트 목록 조회 (DataZone API 직접 호출)
- 감사 로그 (모든 관리 작업 추적)
- 대시보드 (운영 현황 요약)

## 핵심 개발 원칙

### 코드 작성
- TypeScript strict 모드
- 공유 로직은 커스텀 훅으로 (`useFilteredData`, `useAuth`, `useTheme`)
- Mock/Live API 병렬 유지 (`VITE_API_MODE`)
- 테스트 필수 (Vitest + React Testing Library)

### Git 커밋
- **한글로 작성**, 현재 시제
- **AI 관련 내용 절대 금지** ("🤖 Generated with...", "Co-Authored-By: Claude" 등)

### 주요 제약
- Cognito: Public 클라이언트 + PKCE, `id_token` 기본 사용
- Catalog: 빈 `affiliateCode` 저장 안 함 (GSI 제약)
- API: `/viewer/**` (JWT만), `/admin/**` (그룹 검증 추가)
- Audit: 모든 관리 작업은 성공/실패 모두 기록
- DataZone: 도메인 ID는 Lambda 환경변수(`DATAZONE_DOMAIN_ID`)로 설정, `infra/cdk.json`에서 관리

### 환경변수 및 설정
- **cdk.json**: SSO Instance ARN, Identity Store ID, DataZone Domain ID 저장
- **Lambda 환경변수**: `DATAZONE_DOMAIN_ID`, `SSO_INSTANCE_ARN`, `IDENTITY_STORE_ID`
- **.env** (프론트엔드): API 엔드포인트, Cognito 설정

## 작업 시작 전 필수 안내

**중요**: 이 파일(CLAUDE.md)만으로 작업을 시작할 수 있습니다. 추가 문서는 **필요할 때만** 읽으세요.

### 언제 추가 문서를 읽어야 하나요?

작업에 따라 해당 문서만 선택적으로 읽으세요:

| 작업 | 참조 문서 |
|------|----------|
| 프론트엔드 개발 (컴포넌트/훅) | [docs/development-guide.md](docs/development-guide.md) - "프론트엔드 개발 워크플로" |
| API 추가/변경 | [docs/development-guide.md](docs/development-guide.md) - "새 API 엔드포인트 추가" |
| Lambda 함수 수정 | [docs/development-guide.md](docs/development-guide.md) - "백엔드 개발 워크플로" |
| CDK 스택 변경 | [docs/development-guide.md](docs/development-guide.md) - "CDK 스택 변경" |
| 권한 관련 작업 | [docs/architecture.md](docs/architecture.md) - "권한 모델" 및 "권한 매트릭스" |
| 데이터 모델 이해 | [docs/architecture.md](docs/architecture.md) - "데이터 모델" 및 "Catalog 스키마" |
| 그룹 매핑 규칙 | [docs/mapping-rules.md](docs/mapping-rules.md) |
| 테스트 작성 | [docs/development-guide.md](docs/development-guide.md) - "테스트" |
| 배포 | [docs/development-guide.md](docs/development-guide.md) - "배포" |
| 트러블슈팅 | [docs/development-guide.md](docs/development-guide.md) - "트러블슈팅" |

## 참조 문서

### 필수 문서
- **[docs/architecture.md](docs/architecture.md)**: 전체 아키텍처, 데이터 모델, API 계약, 권한 매트릭스
- **[docs/development-guide.md](docs/development-guide.md)**: 개발 워크플로, 테스트, 배포, 트러블슈팅

### 추가 문서
- [docs/mapping-rules.md](docs/mapping-rules.md): 그룹 이름 패턴 및 계열사 추출 규칙
- [docs/catalog-snapshot.md](docs/catalog-snapshot.md): Catalog 데이터 구조 예시
- [docs/affiliate-mapping.md](docs/affiliate-mapping.md): 계열사 코드 매핑
- [docs/viewer-validation-checklist.md](docs/viewer-validation-checklist.md): 읽기 작업 테스트 체크리스트
- [PLAN.md](PLAN.md): 구현 로드맵 및 진행 상태
