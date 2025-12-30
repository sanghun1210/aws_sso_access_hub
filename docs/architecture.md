# 아키텍처 명세서

DataGov DAP Access Hub의 전체 아키텍처, 데이터 모델, API 계약, 권한 매트릭스를 정의합니다.

## 프로젝트 개요
- 목표: SSO 사용자/그룹/계정 할당을 셀프서비스로 조회·관리하고 모든 변경을 DynamoDB 감사 로그로 기록.
- 대상: DataZone + Identity Center 운영용 내부 콘솔(SEO 불필요).
- 핵심 UX: 검색 중심, 리스트 + 상세, 프로젝트/그룹/사용자 드릴다운.

## 목표 아키텍처
- 프론트엔드: React SPA (Amplify Hosting).
- 백엔드: API Gateway(REST) + Cognito Authorizer + Lambda(reader/admin).
- 연동: IAM Identity Center, IdentityStore, Organizations (옵션: CloudTrail Lake).
- 데이터: DynamoDB (Audit + Catalog).

## 인증/인가
- Cognito Hosted UI(OAuth2 Code Grant + PKCE) 로그인.
- API Gateway Cognito Authorizer로 토큰 검증.
- 경로 분리:
  - /viewer/**: 조회 전용 (Lambda reader).
  - /admin/**: 관리 작업 (Lambda admin) + admin 그룹 재검증.

## 권한 모델(3단계)
- CT 관리자(Control Tower Admin)
  - 전체 AWS 계정/SSO 사용자/그룹/프로젝트 관리.
  - 그룹 생성/수정/삭제 가능.
  - 계열사 필터 제한 없음.
  - 모든 메뉴 접근 가능.
- 계열사 CoE 관리자
  - 본인 계열사 SSO 그룹만 조회/수정/삭제/생성 가능.
  - 그룹 내 사용자 추가/삭제 가능(본인 계열사 그룹만).
  - 사용자 검색은 전체 사용자 대상(조작은 스코프 제한).
  - 데이터포탈 프로젝트 구성원 조회 가능.
- 일반 사용자
  - 프로젝트 구성원 조회 중심(읽기 전용).
  - 사용자/그룹 관리 기능 비활성화.
  - 모든 페이지 읽기 전용.

## 권한 매트릭스(메뉴 기준)
| 메뉴/기능 | CT 관리자 | 계열사 CoE 관리자 | 일반 사용자 |
| --- | --- | --- | --- |
| Dashboard | R(전체) | R(본인 계열사) | R(제한) |
| User Directory | RW(전체) | R(전체) / W(본인 계열사 그룹만) | R(제한) |
| Group Directory | RW(전체) | RW(본인 계열사 그룹만) | - |
| Project Directory | R(전체) | R(전체) | R(읽기 전용) |
| 프로젝트 그룹 생성 | RW(전체) | RW(본인 계열사) | - |
| 그룹 멤버 추가/삭제 | RW(전체) | RW(본인 계열사 그룹만) | - |
| Audit Log | R(전체) | - | - |

## 권한 매트릭스 주석
- R: 읽기, W: 쓰기, RW: 읽기/쓰기.
- "제한"은 읽기 전용이며 UI에서 관리 기능 비활성화.
- 계열사 스코프는 Catalog 메타(그룹-계열사 매핑)를 기준으로 강제.
- 일반 사용자는 Group Directory 접근 불가, Project Directory는 조회만 허용.
- Audit Log는 Admin Center 내에서 CT Admin만 접근.

## 프론트 스택(고정)
- Vite + React 19 + TypeScript (strict)
- React Router
- Tailwind CSS
- shadcn/ui (Radix)
- Lucide icons
- Dark mode (system + toggle)
- TanStack Query, React Hook Form + Zod, Toast/Skeleton/EmptyState 패턴

## UX 규칙(콘솔 표준)
- App Shell: 사이드바 + sticky 탑바.
- Page Header: 제목 + 부제 + 기본 액션.
- 데이터 페이지: Search/Filter + Table + Row hover + Skeleton/Empty/Error 상태.
- 드릴다운: 프로젝트 -> 그룹 -> 사용자, 그룹 -> 사용자/프로젝트, 사용자 -> 그룹.

## 데이터 모델(최소)
- Audit 테이블
  - pk: audit#YYYY-MM-DD
  - sk: req#<uuid>
  - actor/action/resource/timestamp/ttl
  - GSI: actor-index, resource-index
- Catalog 테이블
  - SSO/Orgs 메타 캐시(key-value)
  - GSI: type-index
  - 그룹 메타 관리: affiliate/role/type/projectId/source 등
  - 스코프 키: affiliateCode (예: hds, pap, tec)
  - 프로젝트 ID 규칙: dz-<affiliateCode>-<projectKey>
  - 그룹 타입: DZ 고정(향후 SHARED 등 확장 고려)
  - 프로젝트 메타에도 affiliateCode 저장(스코프 필터 기준)

## 매핑 규칙(요약)
- affiliateCode는 저장 시 소문자 정규화, UI/그룹명 표시는 대문자 사용.
- projectId는 DataZone 내부 ID를 우선 키로 사용, projectKey는 별도 저장.
- 권한/스코프 판정은 Catalog 메타 기준, 그룹명/description은 표시용으로만 사용.
- 상세 규칙: docs/mapping-rules.md
- 그룹 타입 분류: DZ/QS/CONTROL/AWS로 구분하며 비표준 그룹은 affiliateCode만 보존.
- Catalog 예시 스냅샷: docs/catalog-snapshot.md
- /viewer 검증 체크리스트: docs/viewer-validation-checklist.md

## Catalog 스키마 초안(타입별)
| 타입 | pk | sk | 주요 필드 |
| --- | --- | --- | --- |
| affiliate | affiliate#<affiliateCode> | meta | name, affiliateCode |
| project | project#<projectId> | meta | projectId, projectKey, projectName, affiliateCode, type=DZ |
| group | group#<groupId> | meta | groupId, groupName, affiliateCode, projectId, type=DZ, source=manual/system |
| user | user#<userId> | meta | userId, userName, email, status |

## 초기 API 엔드포인트
- 조회: /viewer/users, /viewer/groups, /viewer/accounts, /viewer/projects
- 관리: /admin/group, /admin/membership
- 헬스: /health

## API 권한 매트릭스(초기)
| 엔드포인트 | CT 관리자 | 계열사 CoE 관리자 | 일반 사용자 |
| --- | --- | --- | --- |
| /viewer/users | R | R | R |
| /viewer/groups | R | R | - |
| /viewer/accounts | R | - | - |
| /viewer/projects | R | R | R |
| /admin/membership | RW | RW(본인 계열사 그룹만) | - |
| /admin/group | RW | RW(본인 계열사 그룹만) | - |

## API 액션 권한(상세)
- /admin/group:create
  - CT Admin: 허용
  - CoE: 본인 계열사 그룹만 허용
- /admin/group:update
  - CT Admin: 허용
  - CoE: 본인 계열사 그룹만 허용
- /admin/group:delete
  - CT Admin: 허용
  - CoE: 본인 계열사 그룹만 허용
- /admin/membership:add
  - CT Admin: 허용
  - CoE: 본인 계열사 그룹만 허용
- /admin/membership:remove
  - CT Admin: 허용
  - CoE: 본인 계열사 그룹만 허용
- bulk add/remove, 프로젝트-그룹 매핑: 현 단계 제외(추후 확장).

## MVP API 스펙(초안)
### 공통
- Auth: Cognito JWT(Bearer)
- 응답 기본 필드: requestId, timestamp
- 페이징: limit, nextToken
- 검색: q(부분일치), filters(affiliateCode, type 등)

### GET /viewer/users
- Query: q, affiliateCode?, groupId?, projectId?, limit, nextToken
- Response:
  - items: [{ userId, userName, email, status, affiliateCode? }]

### GET /viewer/groups
- Query: q, affiliateCode?, projectId?, type=dz, limit, nextToken
- Response:
  - items: [{ groupId, groupName, affiliateCode, projectId?, type, memberCount? }]

### GET /viewer/projects
- Query: q, affiliateCode?, limit, nextToken
- Response:
  - items: [{ projectId, projectKey, projectName, affiliateCode, type=dz }]

### GET /viewer/accounts
- Query: q, limit, nextToken
- Response:
  - items: [{ accountId, accountName, accountEmail?, status? }]

### GET /viewer/audit-logs
- Query: startDate, endDate, action?, actor?, status?, limit, nextToken
- Response:
  - items: [{ auditId, actor, action, resource, status, timestamp }]

### POST /admin/group
- Body: { groupName, affiliateCode, projectId, type=dz, description? }
- Response: { groupId }

### PATCH /admin/group
- Body: { groupId, groupName?, description? }
- Response: { groupId }

### DELETE /admin/group
- Query: groupId
- Response: { groupId }

### POST /admin/membership
- Body: { groupId, userId }
- Response: { groupId, userId }

### DELETE /admin/membership
- Body: { groupId, userId }
- Response: { groupId, userId }

## 메뉴(최소)
- Dashboard (요약 지표)
- User Directory
- Group Directory
- Project Directory
- Audit Log

## Dashboard 지표(초기)
- 전체 사용자 수
- 전체 그룹 수
- 전체 프로젝트 수
- 최근 7일 변경 건수(추가/삭제)
- 이번 주 신규 그룹 생성 수
- 오류/실패 감사 로그 카운트(CT Admin 전용)
- 계열사별 그룹 수/사용자 수(CT Admin 전체, CoE는 본인 계열사만)

## Dashboard 데이터 소스(권장)
- 사용자/그룹/프로젝트 집계: Catalog 캐시(DynamoDB) 기준.
- 신규 그룹 생성 수: Audit 로그(action=create-group) 기준.

## Dashboard 쿼리 설계(초기)
- 전체 사용자/그룹/프로젝트 수: Catalog 테이블 type별 GSI 카운트.
- 최근 7일 변경 건수: Audit pk를 날짜별로 조회(최근 7일 partition range).
- 이번 주 신규 그룹 생성 수: Audit에서 action=create-group 필터.
- 오류/실패 감사 로그 카운트: Audit에서 status=failed 필터.
- 계열사별 그룹/사용자 수: Catalog에서 affiliateCode 기준 집계.

## 인덱스 설계(대시보드 최소)
- Catalog GSI: type-index (pk=type, sk=createdAt#id) -> 타입별 집계.
- Catalog GSI: affiliate-index (pk=affiliateCode, sk=type#id) -> 계열사별 집계.
- Audit GSI: action-index (pk=action, sk=timestamp#reqId) -> 신규 그룹 생성 수 집계.
- Audit GSI: status-index (pk=status, sk=timestamp#reqId) -> 실패 건수 집계.

## 단계별 로드맵
- Phase 1: 읽기 중심 MVP (Project Directory, Group Directory, Audit Log 조회).
- Phase 2: CoE 운영 기능 (그룹 멤버 관리 + 그룹 생성).
- Phase 3: Admin 확장 (일괄 매핑, 계정 할당, 고급 감사).

## 운영 메모
- 모든 쓰기 작업은 실패 포함 Audit 기록 필수.
- 프로덕션에서는 feature flag로 쓰기 기능을 게이트.
- 초기 Project Access Group 생성은 DZ(데이터 포털 전용)만 허용.
- 그룹 메타(계열사/타입/프로젝트)는 Catalog 기준으로 관리.
- Catalog 적재 시 affiliateCode가 비어 있으면 속성을 저장하지 않음(affiliate-index 제약 회피).
- 모든 대화와 커밋은 한글로 진행.
- Cognito SPA 로그인은 PKCE + public client(generateSecret=false) 사용.
- 프론트는 id_token을 기본 토큰으로 사용(API Gateway Cognito Authorizer 대응).

## CDK 스택 구성(초안)
- DataStack: DynamoDB Audit/Catalog 테이블, TTL 설정.
- AuthStack: Cognito User Pool/Client/Domain, 그룹(CT Admin/CoE).
- ComputeStack: Lambda reader/admin, EventBridge 스케줄(캐시 동기화).
- ApiStack: API Gateway(REST) + Cognito Authorizer, /viewer/**, /admin/**.
- ObservabilityStack: CloudWatch Logs/Alarm, SNS 알림.
- FrontendStack: Amplify Hosting, VITE_* 환경변수.

## 리소스/스택 네이밍(고정)
- Stack 이름: datagov-dap-accesshub-{data|auth|compute|api|observability|frontend}
- DynamoDB 테이블: datagov-dap-accesshub-audit-table, datagov-dap-accesshub-catalog-table
- Cognito UserPool: datagov-dap-accesshub-userpool
- Cognito UserPoolClient: datagov-dap-accesshub-userpool-client (기존), datagov-dap-accesshub-userpool-client-public (SPA)
- Lambda 함수명: datagov-dap-accesshub-reader-lambda, datagov-dap-accesshub-admin-lambda
- EventBridge Rule: datagov-dap-accesshub-catalog-sync-rule
- SNS Topic: datagov-dap-accesshub-alarm-topic
- CloudWatch Alarm: datagov-dap-accesshub-reader-errors-alarm, datagov-dap-accesshub-admin-errors-alarm

## IAM 최소권한(초안)
- reader Lambda
  - identitystore:ListUsers/DescribeUser
  - identitystore:ListGroups/DescribeGroup
  - identitystore:ListGroupMemberships
  - sso:ListAccountAssignments/ListAccountsForProvisionedPermissionSet
  - organizations:ListAccounts
  - dynamodb:GetItem/Query/Scan (Catalog)
  - logs:CreateLogGroup/Stream/PutLogEvents
- admin Lambda
  - identitystore:CreateGroup/UpdateGroup/DeleteGroup
  - identitystore:CreateGroupMembership/DeleteGroupMembership
  - sso:CreateAccountAssignment/DeleteAccountAssignment (현재 범위 제외)
  - dynamodb:PutItem/UpdateItem (Audit/Catalog)
  - logs:CreateLogGroup/Stream/PutLogEvents

## 검증 현황
- Catalog 캐시 적재 및 /viewer 기본 조회/필터/드릴다운 검증 완료(2025-12-27).
- admin Lambda 그룹/멤버 관리 및 Audit 기록 검증 완료(2025-12-27).
