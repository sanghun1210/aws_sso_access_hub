import { useEffect, useState } from "react";

const THEME_KEY = "dap-theme";

export type ThemeMode = "light" | "dark" | "system";

const resolveTheme = (mode: ThemeMode): "light" | "dark" => {
  if (mode === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode;
};

/**
 * 테마 모드 관리 커스텀 훅
 *
 * @returns 현재 테마 모드, 실제 적용된 테마, 테마 전환 함수
 *
 * @example
 * const { mode, resolvedTheme, toggleTheme } = useTheme();
 */
export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>("system");

  // localStorage에서 테마 로드
  useEffect(() => {
    const stored = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    if (stored) {
      setMode(stored);
    }
  }, []);

  // 테마 적용
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (theme: "light" | "dark") => {
      if (theme === "light") {
        root.classList.add("theme-light");
      } else {
        root.classList.remove("theme-light");
      }
    };

    const theme = resolveTheme(mode);
    applyTheme(theme);
    localStorage.setItem(THEME_KEY, mode);

    // system 모드일 때는 OS 설정 변경 감지
    if (mode === "system") {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => applyTheme(media.matches ? "dark" : "light");
      media.addEventListener("change", handler);
      return () => media.removeEventListener("change", handler);
    }

    return undefined;
  }, [mode]);

  const toggleTheme = () => {
    setMode((prev) => {
      if (prev === "system") return "light";
      if (prev === "light") return "dark";
      return "system";
    });
  };

  return {
    mode,
    resolvedTheme: resolveTheme(mode),
    toggleTheme,
  };
}
