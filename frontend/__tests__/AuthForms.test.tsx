import { fireEvent, render, screen } from "@testing-library/react";

import { LoginForm } from "@/components/auth/LoginForm";
import { SignupForm } from "@/components/auth/SignupForm";

const login = jest.fn().mockResolvedValue(undefined);
const register = jest.fn().mockResolvedValue(undefined);

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => ({ get: () => null })
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    login,
    register,
    loginWithGoogle: jest.fn(),
    logout: jest.fn(),
    refreshProfile: jest.fn(),
    user: null,
    isLoading: false
  })
}));

jest.mock("@/components/auth/GoogleOAuthButton", () => ({
  GoogleOAuthButton: () => <button type="button">Google</button>
}));

describe("Auth forms", () => {
  it("submits login credentials", () => {
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.submit(screen.getByRole("button", { name: /sign in/i }).closest("form")!);
    expect(login).toHaveBeenCalled();
  });

  it("submits signup data", () => {
    render(<SignupForm />);
    fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Test User" } });
    fireEvent.change(screen.getByLabelText(/^Email$/), { target: { value: "test@example.com" } });
    fireEvent.change(screen.getByLabelText(/^Password$/), { target: { value: "Password!123" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "Password!123" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.submit(screen.getByRole("button", { name: /create account/i }).closest("form")!);
    expect(register).toHaveBeenCalled();
  });
});
