import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SignInForm } from "./sign-in-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

describe("SignInForm", () => {
  it("renders without JavaScript having to resolve anything first", () => {
    // It used to read useSearchParams, which kept the whole form out of the
    // server HTML until the bundle loaded. On a sign in page that is a poor
    // thing to do to someone on a slow connection.
    render(<SignInForm next="/dashboard" />);
    expect(screen.getByLabelText(/email/i)).toBeRequired();
    expect(screen.getByLabelText(/password/i)).toBeRequired();
  });

  it("never says whether the account can reach anything", () => {
    // If it did, the form would be a way to find out who is staff.
    const { container } = render(<SignInForm next="/staff" />);
    expect(container.textContent).not.toMatch(/staff|admin|not authorised/i);
  });
});
