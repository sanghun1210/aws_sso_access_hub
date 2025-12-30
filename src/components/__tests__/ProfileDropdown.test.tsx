import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { vi } from "vitest";
import ProfileDropdown from "../ProfileDropdown";

// i18n 모킹
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        "profile.roleCtAdmin": "CT 관리자",
        "profile.roleCoeAdmin": "CoE 관리자",
        "profile.roleUser": "사용자",
        "profile.roleLabel": "역할",
        "profile.groupsTitle": "그룹",
        "profile.groupsMissing": "그룹 정보 없음",
        "profile.groupsEmpty": "그룹이 없습니다",
        "common.signOut": "로그아웃",
      };
      return translations[key] || key;
    },
  }),
}));

// auth 모킹
vi.mock("../../auth", () => ({
  logout: vi.fn(),
}));

describe("ProfileDropdown", () => {
  const mockProfile = {
    email: "user@example.com",
    username: "testuser",
    groups: ["group1", "group2"],
    groupsStatus: "loaded" as const,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("프로필 버튼 렌더링", () => {
    render(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={false}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("user@example.com")).toBeInTheDocument();
    expect(screen.getByText("U")).toBeInTheDocument(); // 첫 글자 아바타
  });

  it("프로필이 null일 때 기본값 표시", () => {
    render(
      <ProfileDropdown
        profile={null}
        role="user"
        isOpen={false}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("사용자")).toBeInTheDocument();
    expect(screen.getByText("U")).toBeInTheDocument();
  });

  it("버튼 클릭 시 onToggle 호출", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();

    render(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={false}
        onToggle={onToggle}
        onClose={vi.fn()}
      />
    );

    const button = screen.getByRole("button", { name: /user@example.com/i });
    await user.click(button);

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("isOpen true일 때 드롭다운 표시", () => {
    render(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    // 드롭다운 내용 확인
    expect(screen.getByText("@testuser")).toBeInTheDocument();
    expect(screen.getByText("역할")).toBeInTheDocument();
    expect(screen.getByText("사용자")).toBeInTheDocument();
  });

  it("isOpen false일 때 드롭다운 숨김", () => {
    render(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={false}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByText("@testuser")).not.toBeInTheDocument();
    expect(screen.queryByText("역할")).not.toBeInTheDocument();
  });

  it("CT Admin 역할 표시", () => {
    render(
      <ProfileDropdown
        profile={mockProfile}
        role="ct-admin"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("CT 관리자")).toBeInTheDocument();
  });

  it("CoE Admin 역할 표시", () => {
    render(
      <ProfileDropdown
        profile={mockProfile}
        role="coe-admin"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("CoE 관리자")).toBeInTheDocument();
  });

  it("그룹 목록 표시 (최대 4개)", () => {
    const profileWithManyGroups = {
      ...mockProfile,
      groups: ["group1", "group2", "group3", "group4", "group5", "group6"],
    };

    render(
      <ProfileDropdown
        profile={profileWithManyGroups}
        role="user"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("group1")).toBeInTheDocument();
    expect(screen.getByText("group2")).toBeInTheDocument();
    expect(screen.getByText("group3")).toBeInTheDocument();
    expect(screen.getByText("group4")).toBeInTheDocument();
    expect(screen.queryByText("group5")).not.toBeInTheDocument();
  });

  it("그룹이 비어있을 때 메시지 표시", () => {
    const profileWithEmptyGroups = {
      ...mockProfile,
      groups: [],
      groupsStatus: "empty" as const,
    };

    render(
      <ProfileDropdown
        profile={profileWithEmptyGroups}
        role="user"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("그룹이 없습니다")).toBeInTheDocument();
  });

  it("그룹 정보가 없을 때 메시지 표시", () => {
    const profileWithMissingGroups = {
      ...mockProfile,
      groups: [],
      groupsStatus: "missing" as const,
    };

    render(
      <ProfileDropdown
        profile={profileWithMissingGroups}
        role="user"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("그룹 정보 없음")).toBeInTheDocument();
  });

  it("로그아웃 버튼 클릭", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { logout } = await import("../../auth");

    render(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={onClose}
      />
    );

    const logoutButton = screen.getByText("로그아웃");
    await user.click(logoutButton);

    expect(logout).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("외부 클릭 시 onClose 호출", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <div>
        <div data-testid="outside">Outside</div>
        <ProfileDropdown
          profile={mockProfile}
          role="user"
          isOpen={true}
          onToggle={vi.fn()}
          onClose={onClose}
        />
      </div>
    );

    const outside = screen.getByTestId("outside");
    await user.click(outside);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("username만 있고 email 없을 때", () => {
    const profileWithUsernameOnly = {
      email: "",
      username: "testuser",
      groups: [],
      groupsStatus: "empty" as const,
    };

    render(
      <ProfileDropdown
        profile={profileWithUsernameOnly}
        role="user"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    // email이 빈 문자열이면 username이 표시됨 (또는 기본값)
    // 드롭다운 내부에서 @testuser는 있어야 함
    expect(screen.getByText("@testuser")).toBeInTheDocument();
  });

  it("aria 속성 확인", () => {
    render(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={false}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-haspopup", "menu");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("aria-expanded 상태 변경", () => {
    const { rerender } = render(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={false}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-expanded", "false");

    rerender(
      <ProfileDropdown
        profile={mockProfile}
        role="user"
        isOpen={true}
        onToggle={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(button).toHaveAttribute("aria-expanded", "true");
  });
});
