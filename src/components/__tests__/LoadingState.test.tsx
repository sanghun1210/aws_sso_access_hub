import { render, screen } from "@testing-library/react";
import LoadingState from "../LoadingState";

describe("LoadingState", () => {
  it("title 렌더링", () => {
    render(<LoadingState title="로딩 중..." />);
    expect(screen.getByText("로딩 중...")).toBeInTheDocument();
  });

  it("description 렌더링", () => {
    render(<LoadingState title="로딩 중..." description="데이터를 불러오는 중입니다." />);
    expect(screen.getByText("로딩 중...")).toBeInTheDocument();
    expect(screen.getByText("데이터를 불러오는 중입니다.")).toBeInTheDocument();
  });

  it("description 없이 렌더링", () => {
    render(<LoadingState title="로딩 중..." />);
    expect(screen.getByText("로딩 중...")).toBeInTheDocument();
    expect(screen.queryByText("데이터를 불러오는 중입니다.")).not.toBeInTheDocument();
  });

  it("기본 variant는 list", () => {
    const { container } = render(<LoadingState title="로딩 중..." />);

    // list variant는 lg:grid-cols-[1.3fr,1fr] 클래스를 가짐
    const gridElement = container.querySelector(".lg\\:grid-cols-\\[1\\.3fr\\,1fr\\]");
    expect(gridElement).toBeInTheDocument();
  });

  it("dashboard variant 렌더링", () => {
    const { container } = render(<LoadingState title="로딩 중..." variant="dashboard" />);

    // dashboard variant는 lg:grid-cols-3 클래스를 가진 요소가 있음
    const gridElement = container.querySelector(".lg\\:grid-cols-3");
    expect(gridElement).toBeInTheDocument();
  });

  it("table variant 렌더링", () => {
    const { container } = render(<LoadingState title="로딩 중..." variant="table" />);

    // table variant는 space-y-3 클래스를 가진 요소가 있음
    const spaceElement = container.querySelector(".space-y-3");
    expect(spaceElement).toBeInTheDocument();
  });

  it("list variant 렌더링", () => {
    const { container } = render(<LoadingState title="로딩 중..." variant="list" />);

    // list variant는 lg:grid-cols-[1.3fr,1fr] 클래스를 가짐
    const gridElement = container.querySelector(".lg\\:grid-cols-\\[1\\.3fr\\,1fr\\]");
    expect(gridElement).toBeInTheDocument();
  });

  it("애니메이션 클래스 적용", () => {
    const { container } = render(<LoadingState title="로딩 중..." />);

    // animate-pulse 클래스를 가진 요소가 있는지 확인
    const pulseElement = container.querySelector(".animate-pulse");
    expect(pulseElement).toBeInTheDocument();
  });

  it("dashboard variant는 여러 Block 렌더링", () => {
    const { container } = render(<LoadingState title="로딩 중..." variant="dashboard" />);

    // dashboard는 여러 개의 Block(animate-pulse)을 렌더링
    const pulseElements = container.querySelectorAll(".animate-pulse");
    expect(pulseElements.length).toBeGreaterThan(1);
  });

  it("table variant는 2개의 Block 렌더링", () => {
    const { container } = render(<LoadingState title="로딩 중..." variant="table" />);

    // table은 2개의 Block을 렌더링
    const pulseElements = container.querySelectorAll(".animate-pulse");
    expect(pulseElements.length).toBe(2);
  });

  it("list variant는 3개의 Block 렌더링", () => {
    const { container } = render(<LoadingState title="로딩 중..." variant="list" />);

    // list는 3개의 Block을 렌더링 (SearchBar skeleton, table skeleton, detail skeleton)
    const pulseElements = container.querySelectorAll(".animate-pulse");
    expect(pulseElements.length).toBe(3);
  });
});
