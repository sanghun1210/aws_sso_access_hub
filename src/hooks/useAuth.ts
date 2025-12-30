import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getUserProfile, isAuthenticated } from "../auth";
import type { UserProfile } from "../auth";
import { getRoleFromProfile } from "../access";
import type { UserRole } from "../access";

/**
 * 인증 상태 관리 커스텀 훅
 *
 * @returns 인증 여부, 사용자 프로필, 사용자 역할
 *
 * @example
 * const { isAuthenticated, profile, role } = useAuth();
 */
export function useAuth() {
  const [authed, setAuthed] = useState(isAuthenticated());
  const [profile, setProfile] = useState<UserProfile | null>(getUserProfile());
  const location = useLocation();

  // 라우트 변경 시 인증 상태 업데이트
  useEffect(() => {
    setAuthed(isAuthenticated());
    setProfile(getUserProfile());
  }, [location.pathname]);

  // 다른 탭/창에서 로그인/로그아웃 시 동기화
  useEffect(() => {
    const onStorage = () => {
      setAuthed(isAuthenticated());
      setProfile(getUserProfile());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const role: UserRole = getRoleFromProfile(profile);

  return {
    isAuthenticated: authed,
    profile,
    role,
  };
}
