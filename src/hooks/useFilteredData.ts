import { useMemo } from "react";

/**
 * 데이터 배열을 검색 쿼리로 필터링하는 커스텀 훅
 *
 * @template T - 필터링할 데이터 타입
 * @param data - 필터링할 데이터 배열
 * @param query - 검색 쿼리 문자열
 * @param fields - 검색할 필드 키 배열
 * @returns 필터링된 데이터 배열
 *
 * @example
 * const filtered = useFilteredData(
 *   users,
 *   "alice",
 *   ["userName", "email", "displayName"]
 * );
 */
export function useFilteredData<T extends Record<string, unknown>>(
  data: T[],
  query: string,
  fields: (keyof T)[]
): T[] {
  return useMemo(() => {
    const queryTerm = query.trim().toLowerCase();

    if (!queryTerm) {
      return data;
    }

    return data.filter((item) =>
      fields.some((field) => {
        const value = item[field];
        if (value == null) return false;
        return String(value).toLowerCase().includes(queryTerm);
      })
    );
  }, [data, query, fields]);
}
