import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { vi } from "vitest";
import ErrorState from "../ErrorState";

describe("ErrorState", () => {
  it("title과 description 렌더링", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="오류 발생"
        description="데이터를 불러오는 중 오류가 발생했습니다."
        onRetry={onRetry}
        retryLabel="다시 시도"
        loginLabel="로그인"
      />
    );

    expect(screen.getByText("오류 발생")).toBeInTheDocument();
    expect(screen.getByText("데이터를 불러오는 중 오류가 발생했습니다.")).toBeInTheDocument();
  });

  it("retry 버튼 렌더링 및 클릭", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="오류"
        description="오류 설명"
        onRetry={onRetry}
        retryLabel="다시 시도"
        loginLabel="로그인"
      />
    );

    const retryButton = screen.getByText("다시 시도");
    expect(retryButton).toBeInTheDocument();

    await user.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("showLogin false일 때 로그인 버튼 숨김", () => {
    const onRetry = vi.fn();
    const onLogin = vi.fn();
    render(
      <ErrorState
        title="오류"
        description="오류 설명"
        onRetry={onRetry}
        onLogin={onLogin}
        showLogin={false}
        retryLabel="다시 시도"
        loginLabel="로그인"
      />
    );

    expect(screen.queryByText("로그인")).not.toBeInTheDocument();
    expect(screen.getByText("다시 시도")).toBeInTheDocument();
  });

  it("showLogin true일 때 로그인 버튼 표시", () => {
    const onRetry = vi.fn();
    const onLogin = vi.fn();
    render(
      <ErrorState
        title="오류"
        description="오류 설명"
        onRetry={onRetry}
        onLogin={onLogin}
        showLogin={true}
        retryLabel="다시 시도"
        loginLabel="로그인"
      />
    );

    expect(screen.getByText("로그인")).toBeInTheDocument();
    expect(screen.getByText("다시 시도")).toBeInTheDocument();
  });

  it("로그인 버튼 클릭", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onLogin = vi.fn();
    render(
      <ErrorState
        title="인증 오류"
        description="로그인이 필요합니다."
        onRetry={onRetry}
        onLogin={onLogin}
        showLogin={true}
        retryLabel="다시 시도"
        loginLabel="로그인"
      />
    );

    const loginButton = screen.getByText("로그인");
    await user.click(loginButton);

    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("onLogin 없을 때 로그인 버튼 숨김", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="오류"
        description="오류 설명"
        onRetry={onRetry}
        showLogin={true}
        retryLabel="다시 시도"
        loginLabel="로그인"
      />
    );

    expect(screen.queryByText("로그인")).not.toBeInTheDocument();
  });

  it("커스텀 버튼 레이블 사용", () => {
    const onRetry = vi.fn();
    const onLogin = vi.fn();
    render(
      <ErrorState
        title="오류"
        description="오류 설명"
        onRetry={onRetry}
        onLogin={onLogin}
        showLogin={true}
        retryLabel="재시도"
        loginLabel="다시 로그인"
      />
    );

    expect(screen.getByText("재시도")).toBeInTheDocument();
    expect(screen.getByText("다시 로그인")).toBeInTheDocument();
  });

  it("여러 번 클릭 가능", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="오류"
        description="오류 설명"
        onRetry={onRetry}
        retryLabel="다시 시도"
        loginLabel="로그인"
      />
    );

    const retryButton = screen.getByText("다시 시도");
    await user.click(retryButton);
    await user.click(retryButton);
    await user.click(retryButton);

    expect(onRetry).toHaveBeenCalledTimes(3);
  });
});
