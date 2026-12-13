import { UnavailableError } from './client'

/**
 * Authentication adapter.
 *
 * The current JustSay backend has no authentication or multi-tenancy, so OTP
 * sending and verification are deliberately NOT implemented. When the backend
 * adds them, implement `requestOtp` and `verifyOtp` here with real requests;
 * the screens already call these functions and handle success and failure.
 */
export const AUTH_SUPPORTED = false

export const authApi = {
  supported: AUTH_SUPPORTED,
  async requestOtp() {
    throw new UnavailableError(
      "Sign-in by OTP isn't available yet — the JustSay backend doesn't support authentication. No SMS was sent.",
    )
  },
  async verifyOtp() {
    throw new UnavailableError(
      "OTP verification isn't connected yet, so this code can't be checked. Use demo mode to explore the app.",
    )
  },
}
