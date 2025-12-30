import { renderHook, act } from "@testing-library/react";
import { useTheme } from "../useTheme";

describe("useTheme", () => {
  beforeEach(() => {
    // 각 테스트 전에 localStorage와 DOM 클래스 초기화
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("localStorage에 값이 없으면 dark 테마로 초기화", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");
  });

  it("localStorage에 저장된 테마 로드", () => {
    localStorage.setItem("dap-theme", "light");
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");
  });

  it("dark 테마일 때 HTML에 dark 클래스 추가", () => {
    localStorage.setItem("dap-theme", "dark");
    renderHook(() => useTheme());
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("light 테마일 때 HTML에서 dark 클래스 제거", () => {
    localStorage.setItem("dap-theme", "light");
    document.documentElement.classList.add("dark"); // 초기 상태 설정
    renderHook(() => useTheme());
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("toggleTheme으로 light에서 dark로 전환", () => {
    localStorage.setItem("dap-theme", "light");
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("light");

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe("dark");
    expect(localStorage.getItem("dap-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("toggleTheme으로 dark에서 light로 전환", () => {
    localStorage.setItem("dap-theme", "dark");
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("dark");

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe("light");
    expect(localStorage.getItem("dap-theme")).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("여러 번 토글 시 정상 동작", () => {
    const { result } = renderHook(() => useTheme());

    // dark (기본값)
    expect(result.current.theme).toBe("dark");

    // dark -> light
    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("light");

    // light -> dark
    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("dark");

    // dark -> light
    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe("light");
  });

  it("테마 변경 시 localStorage 자동 저장", () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });

    const stored = localStorage.getItem("dap-theme");
    expect(stored).toBe("light");
  });
});
