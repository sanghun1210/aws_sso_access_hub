import { useEffect, useState } from "react";

const THEME_KEY = "dap-theme";

export type ThemeMode = "light" | "dark";

/**
 * 테마 모드 관리 커스텀 훅
 *
 * @returns 현재 테마, 테마 전환 함수
 *
 * @example
 * const { theme, toggleTheme } = useTheme();
 */
export function useTheme() {
  // localStorage에서 초기값 읽기 (lazy initialization)
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    return stored || "dark";
  });

  // 테마 적용
  useEffect(() => {
    const root = document.documentElement;

    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  return {
    theme,
    toggleTheme,
  };
}
