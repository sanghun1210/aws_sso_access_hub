import { renderHook, act, waitFor } from "@testing-library/react";
import { useAuth } from "../useAuth";
import * as auth from "../../auth";
import { vi } from "vitest";

// react-router-dom 모킹
vi.mock("react-router-dom", () => ({
  useLocation: vi.fn(() => ({ pathname: "/" })),
}));

// auth 모듈의 함수들 모킹
vi.mock("../../auth", () => ({
  isAuthenticated: vi.fn(),
  getUserProfile: vi.fn(),
}));

// access 모듈의 함수 모킹
vi.mock("../../access", () => ({
  getRoleFromProfile: vi.fn((profile) => {
    if (!profile) return "user";
    if (profile.groups?.includes("ct-admin")) return "ct-admin";
    if (profile.groups?.includes("coe-admin")) return "coe-admin";
    return "user";
  }),
}));

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("인증되지 않은 상태 반환", () => {
    vi.mocked(auth.isAuthenticated).mockReturnValue(false);
    vi.mocked(auth.getUserProfile).mockReturnValue(null);

    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.profile).toBeNull();
    expect(result.current.role).toBe("user");
  });

  it("인증된 사용자 프로필 반환", () => {
    const mockProfile = {
      email: "user@example.com",
      username: "testuser",
      groups: [],
      groupsStatus: "empty" as const,
    };

    vi.mocked(auth.isAuthenticated).mockReturnValue(true);
    vi.mocked(auth.getUserProfile).mockReturnValue(mockProfile);

    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.profile).toEqual(mockProfile);
    expect(result.current.role).toBe("user");
  });

  it("CT Admin 역할 반환", () => {
    const mockProfile = {
      email: "admin@example.com",
      username: "ctadmin",
      groups: ["ct-admin"],
      groupsStatus: "loaded" as const,
    };

    vi.mocked(auth.isAuthenticated).mockReturnValue(true);
    vi.mocked(auth.getUserProfile).mockReturnValue(mockProfile);

    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.role).toBe("ct-admin");
  });

  it("CoE Admin 역할 반환", () => {
    const mockProfile = {
      email: "coe@example.com",
      username: "coeadmin",
      groups: ["coe-admin"],
      groupsStatus: "loaded" as const,
    };

    vi.mocked(auth.isAuthenticated).mockReturnValue(true);
    vi.mocked(auth.getUserProfile).mockReturnValue(mockProfile);

    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.role).toBe("coe-admin");
  });

  it("storage 이벤트로 인증 상태 동기화", async () => {
    const mockProfile = {
      email: "user@example.com",
      username: "testuser",
      groups: [],
      groupsStatus: "empty" as const,
    };

    // 초기에는 인증되지 않음
    vi.mocked(auth.isAuthenticated).mockReturnValue(false);
    vi.mocked(auth.getUserProfile).mockReturnValue(null);

    const { result } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(false);

    // 다른 탭에서 로그인 시뮬레이션
    vi.mocked(auth.isAuthenticated).mockReturnValue(true);
    vi.mocked(auth.getUserProfile).mockReturnValue(mockProfile);

    act(() => {
      window.dispatchEvent(new Event("storage"));
    });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.profile).toEqual(mockProfile);
    });
  });

  it("라우트 변경 시 인증 상태 업데이트", async () => {
    const { useLocation } = await import("react-router-dom");
    const mockUseLocation = vi.mocked(useLocation);

    const mockProfile = {
      email: "user@example.com",
      username: "testuser",
      groups: [],
      groupsStatus: "empty" as const,
    };

    vi.mocked(auth.isAuthenticated).mockReturnValue(true);
    vi.mocked(auth.getUserProfile).mockReturnValue(mockProfile);

    mockUseLocation.mockReturnValue({ pathname: "/" } as any);

    const { result, rerender } = renderHook(() => useAuth());

    expect(result.current.isAuthenticated).toBe(true);

    // 라우트 변경
    mockUseLocation.mockReturnValue({ pathname: "/dashboard" } as any);
    rerender();

    // 인증 함수가 다시 호출되었는지 확인
    expect(auth.isAuthenticated).toHaveBeenCalled();
    expect(auth.getUserProfile).toHaveBeenCalled();
  });
});
