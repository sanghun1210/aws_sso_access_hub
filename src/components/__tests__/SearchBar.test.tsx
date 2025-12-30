import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { vi } from "vitest";
import SearchBar from "../SearchBar";

describe("SearchBar", () => {
  it("기본 placeholder 렌더링", () => {
    const onChange = vi.fn();
    render(<SearchBar value="" onChange={onChange} />);

    const input = screen.getByPlaceholderText("검색어를 입력하세요");
    expect(input).toBeInTheDocument();
  });

  it("커스텀 placeholder 렌더링", () => {
    const onChange = vi.fn();
    render(<SearchBar value="" placeholder="사용자 검색" onChange={onChange} />);

    const input = screen.getByPlaceholderText("사용자 검색");
    expect(input).toBeInTheDocument();
  });

  it("초기 value 표시", () => {
    const onChange = vi.fn();
    render(<SearchBar value="테스트 검색어" onChange={onChange} />);

    const input = screen.getByDisplayValue("테스트 검색어");
    expect(input).toBeInTheDocument();
  });

  it("입력 시 onChange 호출", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchBar value="" onChange={onChange} />);

    const input = screen.getByPlaceholderText("검색어를 입력하세요");
    await user.type(input, "test");

    expect(onChange).toHaveBeenCalled();
    // 마지막 호출이 입력한 문자를 포함하는지 확인
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(lastCall).toContain("t");
  });

  it("value 변경 시 입력 필드 업데이트", () => {
    const onChange = vi.fn();
    const { rerender } = render(<SearchBar value="초기값" onChange={onChange} />);

    expect(screen.getByDisplayValue("초기값")).toBeInTheDocument();

    rerender(<SearchBar value="변경된값" onChange={onChange} />);
    expect(screen.getByDisplayValue("변경된값")).toBeInTheDocument();
  });

  it("검색 아이콘 렌더링", () => {
    const onChange = vi.fn();
    const { container } = render(<SearchBar value="" onChange={onChange} />);

    // lucide-react의 Search 아이콘은 svg로 렌더링됨
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
  });

  it("filters prop 렌더링", () => {
    const onChange = vi.fn();
    const filters = <button>필터</button>;
    render(<SearchBar value="" onChange={onChange} filters={filters} />);

    expect(screen.getByText("필터")).toBeInTheDocument();
  });

  it("filters 없이 렌더링", () => {
    const onChange = vi.fn();
    render(<SearchBar value="" onChange={onChange} />);

    // filters가 없어도 정상 렌더링
    expect(screen.getByPlaceholderText("검색어를 입력하세요")).toBeInTheDocument();
  });

  it("빈 문자열 입력 시 onChange 호출", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchBar value="test" onChange={onChange} />);

    const input = screen.getByDisplayValue("test");
    await user.clear(input);

    expect(onChange).toHaveBeenCalledWith("");
  });
});
