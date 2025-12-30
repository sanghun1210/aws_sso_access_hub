import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { vi } from "vitest";
import DataTable from "../DataTable";

type TestData = {
  id: string;
  name: string;
  email: string;
  age: number;
};

describe("DataTable", () => {
  const columns = [
    { key: "name" as const, label: "Name" },
    { key: "email" as const, label: "Email" },
    { key: "age" as const, label: "Age" },
  ];

  const rows: TestData[] = [
    { id: "1", name: "Alice", email: "alice@example.com", age: 30 },
    { id: "2", name: "Bob", email: "bob@example.com", age: 25 },
  ];

  it("컬럼 헤더 렌더링", () => {
    render(<DataTable columns={columns} rows={rows} />);

    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
    expect(screen.getByText("Age")).toBeInTheDocument();
  });

  it("데이터 행 렌더링", () => {
    render(<DataTable columns={columns} rows={rows} />);

    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();

    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText("bob@example.com")).toBeInTheDocument();
    expect(screen.getByText("25")).toBeInTheDocument();
  });

  it("빈 데이터일 때 기본 메시지 표시", () => {
    render(<DataTable columns={columns} rows={[]} />);

    expect(screen.getByText("No results found.")).toBeInTheDocument();
  });

  it("빈 데이터일 때 커스텀 메시지 표시", () => {
    render(<DataTable columns={columns} rows={[]} emptyMessage="데이터가 없습니다." />);

    expect(screen.getByText("데이터가 없습니다.")).toBeInTheDocument();
  });

  it("행 클릭 시 onSelect 호출", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<DataTable columns={columns} rows={rows} onSelect={onSelect} />);

    const firstRow = screen.getByText("Alice").closest("tr");
    expect(firstRow).toBeInTheDocument();

    await user.click(firstRow!);
    expect(onSelect).toHaveBeenCalledWith(rows[0]);
  });

  it("선택된 행 스타일 적용", () => {
    render(<DataTable columns={columns} rows={rows} selectedId="1" />);

    const firstRow = screen.getByText("Alice").closest("tr");
    expect(firstRow).toHaveClass("bg-ink-700/80");
  });

  it("선택되지 않은 행 스타일", () => {
    render(<DataTable columns={columns} rows={rows} selectedId="1" />);

    const secondRow = screen.getByText("Bob").closest("tr");
    expect(secondRow).toHaveClass("hover:bg-ink-700/60");
  });

  it("null 값 처리", () => {
    const rowsWithNull: TestData[] = [
      { id: "1", name: "Alice", email: "alice@example.com", age: null as any },
    ];

    render(<DataTable columns={columns} rows={rowsWithNull} />);

    // null 값은 "-"로 표시됨
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("undefined 값 처리", () => {
    const rowsWithUndefined: TestData[] = [
      { id: "1", name: "Alice", email: undefined as any, age: 30 },
    ];

    render(<DataTable columns={columns} rows={rowsWithUndefined} />);

    // undefined 값은 "-"로 표시됨
    const cells = screen.getAllByText("-");
    expect(cells.length).toBeGreaterThan(0);
  });

  it("컬럼 너비 지정", () => {
    const columnsWithWidth = [
      { key: "name" as const, label: "Name", width: "200px" },
      { key: "email" as const, label: "Email", width: "300px" },
      { key: "age" as const, label: "Age", width: "100px" },
    ];

    const { container } = render(<DataTable columns={columnsWithWidth} rows={rows} />);

    const nameHeader = screen.getByText("Name").closest("th");
    expect(nameHeader).toHaveStyle({ width: "200px" });
  });

  it("onSelect 없이도 정상 렌더링", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} rows={rows} />);

    const firstRow = screen.getByText("Alice").closest("tr");
    // onSelect가 없어도 클릭 가능하지만 아무 일도 일어나지 않음
    await user.click(firstRow!);

    expect(screen.getByText("Alice")).toBeInTheDocument();
  });

  it("여러 행 선택 테스트", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { rerender } = render(
      <DataTable columns={columns} rows={rows} onSelect={onSelect} selectedId={null} />
    );

    // 첫 번째 행 클릭
    const firstRow = screen.getByText("Alice").closest("tr");
    await user.click(firstRow!);
    expect(onSelect).toHaveBeenCalledWith(rows[0]);

    // 선택 상태 업데이트
    rerender(<DataTable columns={columns} rows={rows} onSelect={onSelect} selectedId="1" />);

    // 두 번째 행 클릭
    const secondRow = screen.getByText("Bob").closest("tr");
    await user.click(secondRow!);
    expect(onSelect).toHaveBeenCalledWith(rows[1]);
  });

  it("빈 배열일 때 colSpan 적용", () => {
    const { container } = render(<DataTable columns={columns} rows={[]} />);

    const emptyCell = screen.getByText("No results found.").closest("td");
    expect(emptyCell).toHaveAttribute("colSpan", "3");
  });
});
