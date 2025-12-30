import { render, screen } from "@testing-library/react";
import { Users } from "lucide-react";
import StatCard from "../StatCard";

describe("StatCard", () => {
  it("label과 value 렌더링", () => {
    render(<StatCard label="Total Users" value="1,234" />);

    expect(screen.getByText("Total Users")).toBeInTheDocument();
    expect(screen.getByText("1,234")).toBeInTheDocument();
  });

  it("trend 정보 렌더링", () => {
    render(<StatCard label="Active Users" value="567" trend="+12% from last month" />);

    expect(screen.getByText("Active Users")).toBeInTheDocument();
    expect(screen.getByText("567")).toBeInTheDocument();
    expect(screen.getByText("+12% from last month")).toBeInTheDocument();
  });

  it("trend 없이 렌더링", () => {
    render(<StatCard label="Projects" value="42" />);

    expect(screen.getByText("Projects")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("icon 렌더링", () => {
    const { container } = render(
      <StatCard label="Users" value="100" icon={<Users data-testid="icon" />} />
    );

    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("icon 없이 렌더링", () => {
    render(<StatCard label="Total" value="999" />);

    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.getByText("999")).toBeInTheDocument();
  });

  it("모든 props와 함께 렌더링", () => {
    const { container } = render(
      <StatCard
        label="Total Members"
        value="5,678"
        trend="+5% this week"
        icon={<Users data-testid="icon" />}
      />
    );

    expect(screen.getByText("Total Members")).toBeInTheDocument();
    expect(screen.getByText("5,678")).toBeInTheDocument();
    expect(screen.getByText("+5% this week")).toBeInTheDocument();
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("label이 대문자로 변환됨", () => {
    render(<StatCard label="active projects" value="10" />);

    // CSS uppercase 적용되므로 원본 텍스트와 클래스 확인
    const label = screen.getByText("active projects");
    expect(label).toBeInTheDocument();
    expect(label).toHaveClass("uppercase");
  });

  it("숫자가 아닌 문자열 value도 렌더링", () => {
    render(<StatCard label="Status" value="Active" />);

    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("variant prop이 적용됨", () => {
    const { container } = render(
      <StatCard label="Test" value="100" variant="indigo" />
    );

    const card = container.querySelector(".border-indigo-600\\/30");
    expect(card).toBeInTheDocument();
  });

  it("기본 variant는 indigo", () => {
    const { container } = render(
      <StatCard label="Test" value="100" />
    );

    const card = container.querySelector(".border-indigo-600\\/30");
    expect(card).toBeInTheDocument();
  });
});
