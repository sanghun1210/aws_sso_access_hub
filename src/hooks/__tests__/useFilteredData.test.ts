import { renderHook } from "@testing-library/react";
import { useFilteredData } from "../useFilteredData";

describe("useFilteredData", () => {
  const mockData = [
    { id: 1, name: "Alice", email: "alice@example.com", age: 30 },
    { id: 2, name: "Bob", email: "bob@example.com", age: 25 },
    { id: 3, name: "Charlie", email: "charlie@test.com", age: 35 },
  ];

  it("빈 쿼리일 때 모든 데이터 반환", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "", ["name", "email"])
    );
    expect(result.current).toHaveLength(3);
    expect(result.current).toEqual(mockData);
  });

  it("공백만 있는 쿼리일 때 모든 데이터 반환", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "   ", ["name", "email"])
    );
    expect(result.current).toHaveLength(3);
  });

  it("단일 필드로 필터링", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "alice", ["name"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe("Alice");
  });

  it("여러 필드에서 검색", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "bob", ["name", "email"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].email).toBe("bob@example.com");
  });

  it("대소문자 구분 없이 검색", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "ALICE", ["name"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe("Alice");
  });

  it("부분 문자열 매칭", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "test", ["email"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].email).toBe("charlie@test.com");
  });

  it("매칭되는 항목이 없을 때 빈 배열 반환", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "xyz", ["name", "email"])
    );
    expect(result.current).toHaveLength(0);
  });

  it("null 값을 가진 필드 처리", () => {
    const dataWithNull = [
      { id: 1, name: "Alice", description: null },
      { id: 2, name: "Bob", description: "Developer" },
    ];
    const { result } = renderHook(() =>
      useFilteredData(dataWithNull, "dev", ["name", "description"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe("Bob");
  });

  it("undefined 값을 가진 필드 처리", () => {
    const dataWithUndefined = [
      { id: 1, name: "Alice", title: undefined },
      { id: 2, name: "Bob", title: "Engineer" },
    ];
    const { result } = renderHook(() =>
      useFilteredData(dataWithUndefined, "eng", ["name", "title"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].name).toBe("Bob");
  });

  it("숫자 필드도 문자열로 변환하여 검색", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "30", ["age"])
    );
    expect(result.current).toHaveLength(1);
    expect(result.current[0].age).toBe(30);
  });

  it("여러 항목 매칭", () => {
    const { result } = renderHook(() =>
      useFilteredData(mockData, "example", ["email"])
    );
    expect(result.current).toHaveLength(2);
    expect(result.current.map((item) => item.name)).toEqual(["Alice", "Bob"]);
  });
});
