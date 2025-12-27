# 그룹/프로젝트 매핑 규칙 (초안)

## 목적
- SSO 그룹명은 사람이 읽기 좋은 표시용으로 유지하되, 권한/스코프 판정은 Catalog 메타를 기준으로 고정한다.
- DataZone 내부 ID와 표시용 프로젝트 키가 혼재할 수 있으므로 둘 다 저장/매핑한다.

## 정규화 원칙
- `affiliateCode`: 저장은 소문자(`hds`)로 정규화, UI/그룹명 표시는 대문자(`HDS`)로 처리.
- `projectId`:
  - 내부 ID(예: `3og5gwv5fyvbq0`)를 우선 키로 사용.
  - 표시용 키(`projectKey`)는 별도 필드로 저장.

## Catalog 메타 저장 기준
- project:
  - `projectId`(내부 ID), `projectKey`(표시용), `projectName`, `affiliateCode`(소문자)
- group:
  - `groupId`, `groupName`, `projectId`(내부 ID), `affiliateCode`(소문자), `type`, `source`

## 그룹명 규칙(권장)
- 형식 예시: `{AFF}-DZ-{projectKey|projectId}-{P|C}-{Role}`
- 예시:
  - `HDS-DZ-Public-P-Contributor`
  - `HDS-DZ-c65zp4tzsggyzc-C-Owner`
- 그룹명/description은 표시용이며, 권한 판정에는 사용하지 않는다.

## 입력 매핑 규칙(관리 API 기준)
- `affiliateCode` 입력은 대/소문자 모두 허용, 저장 시 소문자 정규화.
- `projectId` 입력은 다음 순서로 매핑:
  1) Catalog의 `projectId`(내부 ID)와 일치하는지 확인
  2) 불일치 시 `projectKey`와 매칭 시도
  3) 둘 다 불일치면 오류 처리
- `projectKey`가 여러 항목과 매칭되면 오류 처리(명확한 선택 유도).

## 권한 스코프 판정
- 계열사 스코프, 프로젝트 소속 판정은 Catalog 메타(`affiliateCode`, `projectId`) 기준으로 수행.
- 그룹명/description은 권한 판정에 사용하지 않는다.
