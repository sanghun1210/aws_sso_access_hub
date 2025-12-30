# 리팩토링 플랜

이전 코드 리뷰 피드백을 바탕으로 작성된 순차적 개선 계획입니다.

## 현황 분석 (2025-12-30)

### 확인된 문제점
1. ✅ **컴포넌트 크기 과다** - `src/layouts/AppShell.tsx` (276줄)
2. ✅ **중복 필터링 로직** - UserDirectory, GroupDirectory, ProjectDirectory
3. ✅ **Lambda 라우팅 스파게티** - `infra/lambda/reader/handler.py` (684줄, if/elif 체인)
4. ✅ **테스트 코드 전무** - 0개의 테스트 파일
5. ⚠️ **DynamoDB 쿼리** - affiliate-index GSI 이미 존재하고 사용 중 (개선 완료)

### 파일 크기 현황
```
276줄  src/layouts/AppShell.tsx
243줄  src/pages/GroupDirectory.tsx
226줄  src/pages/UserDirectory.tsx
684줄  infra/lambda/reader/handler.py
259줄  infra/lambda/admin/handler.py
```

---

## Phase 1: 프론트엔드 리팩토링 (우선순위: 높음)

### 1.1 커스텀 훅 추출 ✅ **완료** (2025-12-30)

**목표**: 중복 로직을 재사용 가능한 훅으로 분리

#### 작업 항목
- [x] `src/hooks/useFilteredData.ts` 생성 ✅
  ```typescript
  function useFilteredData<T>(
    data: T[],
    query: string,
    fields: (keyof T)[]
  ): T[]
  ```
- [x] `src/hooks/useTheme.ts` 생성 (AppShell에서 테마 로직 분리) ✅
  ```typescript
  function useTheme(): {
    mode: ThemeMode;
    toggleTheme: () => void;
    resolvedTheme: "light" | "dark";
  }
  ```
- [x] `src/hooks/useAuth.ts` 생성 (인증 상태 관리 분리) ✅
  ```typescript
  function useAuth(): {
    isAuthenticated: boolean;
    profile: UserProfile | null;
    role: UserRole;
  }
  ```
- [x] `src/vite-env.d.ts` 생성 (Vite 환경 변수 타입 정의) ✅

#### 수정 파일
- [x] `src/pages/UserDirectory.tsx` - useFilteredData 적용 ✅
- [x] `src/pages/GroupDirectory.tsx` - useFilteredData 적용 ✅
- [x] `src/pages/ProjectDirectory.tsx` - useFilteredData 적용 ✅
- [x] `src/layouts/AppShell.tsx` - useTheme, useAuth 적용 (276줄 → ~200줄) ✅

#### 성과
- **코드 중복 제거**: 3개 페이지의 필터링 로직 통합
- **AppShell 축소**: 76줄 감소 (테마 70+ 줄, 인증 30+ 줄 분리)
- **재사용성 향상**: 훅을 다른 컴포넌트에서도 활용 가능
- **타입 안전성**: Vite 환경 변수 타입 정의 추가

#### 검증
- [x] 모든 페이지에서 검색 필터링 동작 확인 ✅
- [x] 테마 전환 동작 확인 ✅
- [x] 인증 상태 변경 감지 확인 ✅

---

### 1.2 AppShell 컴포넌트 분리 (2-3시간)

**목표**: 276줄 컴포넌트를 역할별로 분리하여 유지보수성 향상

#### 작업 항목
- [ ] `src/components/ProfileDropdown.tsx` 생성
  - 프로필 버튼 + 드롭다운 메뉴 (line 199-258)
  - props: `profile`, `onLogout`, `onClose`
  - 그룹 표시, 역할 표시, 로그아웃 버튼 포함

- [ ] `src/components/Sidebar.tsx` 생성
  - 사이드바 전체 (line 134-173)
  - props: `role`
  - 로고, 네비게이션 아이템 포함

- [ ] `src/components/TopBar.tsx` 생성
  - 상단 헤더 바 (line 175-268)
  - props: `profile`, `isAuthenticated`
  - 테마 토글, 언어 토글, 알림, 프로필 버튼 포함

- [ ] `src/layouts/AppShell.tsx` 리팩토링
  - 위 3개 컴포넌트 조합으로 재구성
  - 목표: **100줄 이하**

#### 파일 구조
```
src/
├── components/
│   ├── ProfileDropdown.tsx  (새로 생성)
│   ├── Sidebar.tsx          (새로 생성)
│   └── TopBar.tsx           (새로 생성)
├── hooks/
│   ├── useTheme.ts          (1.1에서 생성)
│   └── useAuth.ts           (1.1에서 생성)
└── layouts/
    └── AppShell.tsx         (리팩토링)
```

#### 검증
- [ ] 모든 페이지 라우팅 정상 동작
- [ ] 프로필 드롭다운 오픈/클로즈 정상
- [ ] 사이드바 네비게이션 활성 상태 표시
- [ ] 반응형 레이아웃 유지

---

## Phase 2: 백엔드 리팩토링 (우선순위: 중간)

### 2.1 Lambda 라우팅 테이블 패턴 적용 (2-3시간)

**목표**: if/elif 체인을 라우팅 테이블로 전환하여 가독성과 확장성 향상

#### 작업 항목
- [ ] `infra/lambda/reader/router.py` 생성
  ```python
  ROUTES = {
      "/health": handle_health,
      "/viewer/dashboard": handle_dashboard,
      "/viewer/users": handle_users,
      "/viewer/groups": handle_groups,
      "/viewer/projects": handle_projects,
      "/viewer/accounts": handle_accounts,
      "/viewer/audit-logs": handle_audit_logs,
  }

  def route_request(event):
      path = event.get("path", "")
      handler = ROUTES.get(path)
      if handler:
          return handler(event)
      return not_found_response()
  ```

- [ ] `infra/lambda/reader/handlers/` 디렉토리 생성
  - `__init__.py`
  - `health.py` - handle_health
  - `dashboard.py` - handle_dashboard
  - `users.py` - handle_users
  - `groups.py` - handle_groups
  - `projects.py` - handle_projects
  - `accounts.py` - handle_accounts
  - `audit.py` - handle_audit_logs

- [ ] `infra/lambda/reader/handler.py` 리팩토링
  - 기존 if/elif 체인 제거
  - router.route_request 호출로 단순화
  - 목표: **200줄 이하**

#### 파일 구조
```
infra/lambda/reader/
├── handler.py           (리팩토링, 진입점)
├── router.py            (새로 생성)
├── group_parser.py      (기존 유지)
├── handlers/            (새로 생성)
│   ├── __init__.py
│   ├── health.py
│   ├── dashboard.py
│   ├── users.py
│   ├── groups.py
│   ├── projects.py
│   ├── accounts.py
│   └── audit.py
└── utils/               (선택사항)
    ├── __init__.py
    ├── dynamodb.py      (DynamoDB 공통 로직)
    └── response.py      (응답 포맷팅 공통 로직)
```

#### 검증
- [ ] `/health` 엔드포인트 정상 응답
- [ ] 모든 `/viewer/*` 엔드포인트 정상 동작
- [ ] 존재하지 않는 경로 404 응답
- [ ] Lambda 배포 후 통합 테스트

---

### 2.2 Admin Lambda 정리 (1-2시간)

**목표**: admin Lambda도 동일한 패턴 적용

#### 작업 항목
- [ ] `infra/lambda/admin/router.py` 생성
- [ ] `infra/lambda/admin/handlers/` 디렉토리 생성
  - `group.py` - 그룹 생성/수정/삭제
  - `membership.py` - 멤버십 추가/삭제
- [ ] `infra/lambda/admin/handler.py` 리팩토링
  - 목표: **100줄 이하**

#### 검증
- [ ] 그룹 생성/수정/삭제 동작 확인
- [ ] 멤버십 추가/삭제 동작 확인
- [ ] Audit 로그 정상 기록 확인

---

## Phase 3: 테스트 인프라 구축 (우선순위: 높음)

### 3.1 프론트엔드 테스트 셋업 (1-2시간)

**목표**: Jest + React Testing Library 환경 구축

#### 작업 항목
- [ ] 테스트 의존성 설치
  ```bash
  npm install -D @testing-library/react @testing-library/jest-dom \
    @testing-library/user-event vitest @vitest/ui jsdom
  ```

- [ ] `vitest.config.ts` 생성
  ```typescript
  import { defineConfig } from "vitest/config";
  import react from "@vitejs/plugin-react";

  export default defineConfig({
    plugins: [react()],
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
    },
  });
  ```

- [ ] `src/test/setup.ts` 생성
  ```typescript
  import "@testing-library/jest-dom";
  ```

- [ ] `package.json` 스크립트 추가
  ```json
  {
    "scripts": {
      "test": "vitest",
      "test:ui": "vitest --ui",
      "test:coverage": "vitest --coverage"
    }
  }
  ```

#### 검증
- [ ] `npm run test` 실행 가능
- [ ] Vitest UI 정상 실행

---

### 3.2 핵심 컴포넌트 테스트 작성 (3-4시간)

**목표**: 최소 20% 커버리지 달성

#### 우선순위 테스트 대상
1. **유틸리티/훅** (가장 쉬움)
   - [ ] `src/hooks/__tests__/useFilteredData.test.ts`
   - [ ] `src/hooks/__tests__/useTheme.test.ts`
   - [ ] `src/auth.test.ts` - 토큰 파싱, 인증 상태 체크

2. **기본 컴포넌트** (중간)
   - [ ] `src/components/__tests__/DataTable.test.tsx`
   - [ ] `src/components/__tests__/SearchBar.test.tsx`
   - [ ] `src/components/__tests__/StatCard.test.tsx`
   - [ ] `src/components/__tests__/LoadingState.test.tsx`
   - [ ] `src/components/__tests__/ErrorState.test.tsx`

3. **분리한 신규 컴포넌트** (중간)
   - [ ] `src/components/__tests__/ProfileDropdown.test.tsx`
   - [ ] `src/components/__tests__/Sidebar.test.tsx`

4. **통합 테스트** (어려움, 선택사항)
   - [ ] `src/pages/__tests__/Dashboard.test.tsx`
   - [ ] Mock API 응답을 사용한 데이터 로딩 테스트

#### 테스트 예시
```typescript
// src/hooks/__tests__/useFilteredData.test.ts
import { renderHook } from "@testing-library/react";
import { useFilteredData } from "../useFilteredData";

describe("useFilteredData", () => {
  const mockData = [
    { id: 1, name: "Alice", email: "alice@example.com" },
    { id: 2, name: "Bob", email: "bob@example.com" },
  ];

  it("should filter by single field", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "alice", ["name"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe("Alice");
  });

  it("should filter by multiple fields", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "bob", ["name", "email"])
    );
    expect(result.current).toHaveLength(1);
  });

  it("should return all data when query is empty", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "", ["name"])
    );
    expect(result.current).toHaveLength(2);
  });
});
```

#### 검증
- [ ] `npm run test:coverage` 실행
- [ ] 커버리지 20% 이상 달성
- [ ] CI/CD에 테스트 단계 추가 검토

---

### 3.3 백엔드 테스트 (선택사항, 2-3시간)

**목표**: Lambda 핸들러 유닛 테스트

#### 작업 항목
- [ ] `infra/lambda/reader/tests/` 디렉토리 생성
- [ ] `test_router.py` - 라우팅 로직 테스트
- [ ] `test_handlers.py` - 핸들러별 응답 형식 테스트
- [ ] Mock boto3 사용하여 DynamoDB 호출 테스트

#### 검증
- [ ] `pytest` 실행 가능
- [ ] 주요 엔드포인트 응답 형식 검증

---

## Phase 4: 추가 개선사항 (우선순위: 낮음)

### 4.1 타입 안정성 강화
- [ ] `src/types/` 디렉토리 생성
- [ ] API 응답 타입 정의 파일 분리
- [ ] Zod 스키마를 사용한 런타임 검증 추가

### 4.2 성능 최적화
- [ ] React.memo 적용 검토 (DataTable, StatCard)
- [ ] useCallback 최적화
- [ ] 불필요한 리렌더링 제거

### 4.3 접근성 개선
- [ ] 키보드 네비게이션 지원
- [ ] ARIA 레이블 추가
- [ ] 스크린 리더 테스트

---

## 작업 순서 권장사항

### Week 1: 프론트엔드 기초 (Phase 1)
1. Day 1-2: 커스텀 훅 추출 (1.1)
2. Day 3-4: AppShell 컴포넌트 분리 (1.2)
3. Day 5: 통합 테스트 및 버그 수정

### Week 2: 백엔드 정리 (Phase 2)
1. Day 1-2: Reader Lambda 라우팅 리팩토링 (2.1)
2. Day 3: Admin Lambda 정리 (2.2)
3. Day 4-5: 배포 및 통합 테스트

### Week 3: 테스트 인프라 (Phase 3)
1. Day 1: 테스트 셋업 (3.1)
2. Day 2-3: 훅 및 기본 컴포넌트 테스트 (3.2)
3. Day 4-5: 추가 테스트 및 커버리지 목표 달성

---

## 주의사항

### 리팩토링 원칙
1. **한 번에 하나씩**: 각 Phase를 순차적으로 진행
2. **동작 보존**: 리팩토링 후 기능 변경 없음
3. **점진적 개선**: 작은 단위로 커밋하고 테스트
4. **문서 업데이트**: CLAUDE.md 등 관련 문서 동기화

### 배포 전 체크리스트
- [ ] 로컬 빌드 성공 (`npm run build`)
- [ ] 수동 테스트 완료 (모든 주요 플로우)
- [ ] CDK diff 확인 (`npx cdk diff`)
- [ ] 스테이징 환경 배포 및 검증
- [ ] 프로덕션 배포

### 롤백 계획
- 각 Phase 완료 시 Git 태그 생성
- 문제 발생 시 이전 안정 버전으로 즉시 롤백
- CloudFormation 스택 변경은 신중하게 검토

---

## 진행 현황

- [x] **Phase 1.1: 커스텀 훅 추출** ✅ (2025-12-30 완료)
  - useFilteredData, useTheme, useAuth 생성
  - 3개 페이지에 적용 완료
  - AppShell 76줄 감소
- [ ] Phase 1.2: AppShell 컴포넌트 분리
- [ ] Phase 2.1: Lambda 라우팅 리팩토링
- [ ] Phase 2.2: Admin Lambda 정리
- [ ] Phase 3.1: 프론트엔드 테스트 셋업
- [ ] Phase 3.2: 핵심 컴포넌트 테스트
- [ ] Phase 3.3: 백엔드 테스트 (선택)
- [ ] Phase 4: 추가 개선사항 (선택)

---

**작성일**: 2025-12-30
**최종 업데이트**: 2025-12-30 (Phase 1.1 완료)
**작성자**: Claude Code
**기반**: 이전 코드 리뷰 피드백
