# /viewer 검증 체크리스트

## 목표
- /viewer 응답이 Catalog 캐시 스키마와 일치하는지 확인한다.
- 검색/필터/페이징이 기대대로 동작하는지 확인한다.
- 권한별 접근 범위를 식별할 수 있도록 로그/에러를 검증한다.

## 공통 확인
- 응답에 `requestId`, `timestamp`, `items`가 포함되어 있는가
- `nextToken`이 있을 때 다음 페이지 조회가 가능한가
- `limit` 파라미터가 기본값/최대값을 준수하는가
- `q` 검색이 부분일치로 동작하는가
- `affiliateCode`는 소문자로 저장되며 필터는 소문자로 동작하는가

## /viewer/users
- 기본 조회 시 Catalog 사용자 목록이 반환되는가
- Catalog 데이터가 없을 때 IdentityStore 폴백이 동작하는가
- `groupId` 필터가 그룹 매핑 필드(`groups`/`groupIds`)에 대해 동작하는가
- `projectId` 필터가 프로젝트 매핑 필드(`projects`/`projectIds`)에 대해 동작하는가
- `q`가 `userName/email/userId`에서 부분일치로 동작하는가

## /viewer/groups
- 기본 조회 시 Catalog 그룹 목록이 반환되는가
- Catalog 데이터가 없을 때 IdentityStore 폴백이 동작하는가
- `projectId` 필터가 `projectId`에 대해 동작하는가
- `q`가 `groupName/groupId/projectId`에서 부분일치로 동작하는가

## /viewer/projects
- 기본 조회 시 Catalog 프로젝트 목록이 반환되는가
- DZ 그룹 파생 프로젝트가 생성되어 반환되는가
- `q`가 `projectName/projectId/projectKey`에서 부분일치로 동작하는가

## /viewer/accounts
- Organizations 계정 목록이 반환되는가
- `nextToken` 기반 페이지 이동이 가능한가

## /viewer/audit-logs
- `action/status/actor` 필터가 각각 정상 동작하는가
- `startDate/endDate`가 인덱스 쿼리 시에만 적용되는지 확인
- 필터가 없는 경우 scan 동작을 인지하고 제한/경고가 있는지 확인

## /viewer/dashboard
- 사용자/그룹/프로젝트 카운트가 Catalog 기준으로 반환되는가
- 최근 7일 변경 건수/신규 그룹 수가 Audit 기준으로 계산되는가
- 실패 Audit 카운트가 status=failed/FAILED 모두 집계되는가
- 계열사별 집계가 affiliateCode 기준으로 반환되는가

## 오류/권한 시나리오
- Cognito 토큰 미제공 시 401/403 응답이 반환되는가
- 권한 부족 시 UI에서 관리 기능이 비활성화되는가
- Catalog/Audit 테이블 미설정 시 500 응답 메시지가 명확한가
