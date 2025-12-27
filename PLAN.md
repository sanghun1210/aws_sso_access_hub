## 단계별 진행 계획
1) 기준 확정
   - Phase 1 MVP 범위와 사용자 역할 확정(DCoE 스코프 제한 vs Admin 전체).
   - 시스템 경계(데이터존/SSO/외부 연동) 확정.
   - 콘솔 UX 규칙 및 프론트 스택 고정(합의 내용 반영).
   - 사이트맵 기준으로 화면/권한 범위 확정.
   - 권한 모델(CT Admin / 계열사 CoE / 일반 사용자)별 접근 메뉴 및 동작 범위 확정.

2) API + 데이터 계약(MVP)
   - /viewer/users, /viewer/groups, /viewer/accounts 요청/응답 JSON 정의.
   - 검색/필터 쿼리 파라미터 정의(프로젝트/그룹/사용자 드릴다운).
   - Audit 로그 스키마 및 관리자 작업 기록 규칙 정의.

3) 프론트 IA(정보구조)
   - 사이트맵 기반 라우트 맵 확정:
     - Dashboard: 요약 지표(사용자/그룹/프로젝트/최근 변경/신규 그룹/오류/계열사별 집계).
     - User Directory: 검색/필터, 목록, 상세(기본 정보, 소속 그룹, 참여 프로젝트).
     - Group Directory: 검색/필터, 목록, 프로젝트 그룹 생성(분리), 상세(Info/Members/Relations).
     - Project Directory: 검색/필터, 목록, 상세(기본 정보, 프로젝트 그룹 목록, 프로젝트 사용자 목록).
     - Audit Log: 별도 메뉴(CT Admin 전용).
     - Admin Center(Admin): 현재 범위 제외(필요 시 추후 확장).
   - 컴포넌트 계약: DataTable, DetailPanel, Search/Filter, Tabs.
   - TanStack Query 캐시/키 전략 정의.

4) 백엔드 설계
   - reader Lambda: 조회 전용 연동 + 캐시 전략.
   - admin Lambda: admin 재검증 + 성공/실패 모두 Audit 기록.
   - DynamoDB 테이블 + GSI + TTL 설계.

5) 인프라(CDK)
   - Data/Auth/Compute/Api/Observability/Frontend 스택 구성.
   - API Gateway + Cognito Authorizer 라우팅(/viewer/**, /admin/**).
   - reader/admin 최소 권한 정책 설계.
   - 환경 설정 및 feature flag 정의.

6) 구현 롤아웃
   - Phase 1: 읽기 UI + reader APIs + Audit Log 조회.
   - Phase 2: 멤버십 관리 + 프로젝트 그룹 생성.
   - Phase 3: 일괄 매핑 + 계정 할당 + 고급 감사 + Admin Center 확장.

## 사전 준비 체크리스트
- MVP 산출물 우선순위 확정(API 스펙 vs 프론트 계약 vs CDK).
- 샘플 데이터 형태(프로젝트/그룹/사용자) 제공.
- CloudTrail Lake의 Phase 1 포함 여부 결정.
- DCoE 스코프 필터 규칙(계열사 키/메타) 확정.

## 진행 현황(요약)
- 완료: 권한 모델/권한 매트릭스 정리, 사이트맵 확정, 프론트 프로토타입(다국어 포함), API 스텁/환경 전환 레이어, CDK 스캐폴딩(스택 분리), Data/Auth/Compute/Api/Observability/Frontend 배포 완료, 그룹/프로젝트 매핑 규칙 문서화, Catalog 동기화 시 그룹 파싱/프로젝트 파생 생성 보강, Catalog 스냅샷/검증 체크리스트 문서화, 로딩/에러 UX 보강, reader Lambda Catalog/Audit 조회 + IdentityStore 폴백 적용, Catalog 캐시 적재 실데이터 검증 완료(동기화/샘플 조회), /viewer 기본/필터/드릴다운 검증 완료, admin Lambda 구현/검증 완료(그룹 생성/수정/삭제, 멤버 추가/삭제, Audit 기록 확인), admin Lambda 권한 보강(ListGroupMemberships) 적용.
- 진행 중: Audit 집계 보강, Cognito Hosted UI 설정 보완.
- 보류: Cognito UserPoolClient 교체(generateSecret=false) 이슈로 토큰 교환(코드→토큰) 적용 보류.
- 보류: Membership Center, Admin Center 세부 기능, bulk/매핑 기능.

## 다음 단계(추천)
1) admin Lambda 구현 + Audit 기록(성공/실패) 표준화.
2) /viewer/users|groups|projects 실데이터 기반 검색/필터 튜닝.
3) UserPoolClient 교체 전략 결정(FrontendStack 의존성 해제 후 재배포 등).
4) /admin/* 권한/에러 처리 UI 확장.
