export interface AuthLabels {
  email: string; password: string; confirmPassword: string; showConfirmPassword: string; hideConfirmPassword: string; cancelRequest: string;
  requiredEmail: string; invalidEmail: string; requiredLoginPassword: string; requiredPassword: string; requiredConfirmation: string; passwordMismatch: string; requestFailed: string; cancelled: string;
  loginTitle: string; loginDescription: string; loginForm: string; loginSubmit: string; loginSuccess: string;
  signupTitle: string; signupDescription: string; signupForm: string; signupSubmit: string;
  resetTitle: string; resetDescription: string; resetForm: string; resetSubmit: string; resetSuccess: string;
  newPasswordTitle: string; newPasswordDescription: string; newPasswordForm: string; newPasswordSubmit: string; newPasswordSuccess: string; expiredRecovery: string; invalidRecovery: string;
}
declare module "./localization.js" { interface KitMessageCatalog { auth: AuthLabels } }
export const defaultAuthLabels: AuthLabels = {
  email: "Email", password: "Password", confirmPassword: "Confirm password", showConfirmPassword: "Show confirm password", hideConfirmPassword: "Hide confirm password", cancelRequest: "Cancel request",
  requiredEmail: "Enter your email address.", invalidEmail: "Enter a valid email address.", requiredLoginPassword: "Enter your password.", requiredPassword: "Enter a password.", requiredConfirmation: "Confirm your password.", passwordMismatch: "Passwords must match.", requestFailed: "We couldn’t complete your request. Please try again.", cancelled: "Request canceled. You can try again.",
  loginTitle: "Sign in", loginDescription: "Enter your email and password to continue.", loginForm: "Sign in", loginSubmit: "Sign in", loginSuccess: "Sign-in completed.",
  signupTitle: "Create an account", signupDescription: "Use your email address and choose a password.", signupForm: "Create an account", signupSubmit: "Create account",
  resetTitle: "Reset your password", resetDescription: "Enter your email address to request reset instructions.", resetForm: "Reset your password", resetSubmit: "Send reset instructions", resetSuccess: "If an account matches that email, you’ll receive reset instructions.",
  newPasswordTitle: "Choose a new password", newPasswordDescription: "Choose a password for your account.", newPasswordForm: "Choose a new password", newPasswordSubmit: "Update password", newPasswordSuccess: "Your password has been updated.", expiredRecovery: "This reset link has expired. Request a new link to continue.", invalidRecovery: "This reset link is invalid. Request a new link to continue.",
};
export type AuthValidationKey = "requiredEmail" | "invalidEmail" | "requiredLoginPassword" | "requiredPassword" | "requiredConfirmation" | "passwordMismatch";
export type AuthFeedback = string | { kind: "builtin"; key: AuthValidationKey | "requestFailed" | "cancelled" };
