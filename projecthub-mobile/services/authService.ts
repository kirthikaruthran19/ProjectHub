import apiRequest from './api';


export interface ApiResponse {
  success: boolean;
  message: string;
}


export interface VerifyResetOTPResponse extends ApiResponse {
  reset_token: string;
  token_expires_in_minutes: number;
}


// ==========================================================
// FORGOT PASSWORD
// ==========================================================

export const forgotPassword = async (
  identifier: string
): Promise<ApiResponse> => {

  return apiRequest<ApiResponse>(
    '/api/auth/forgot-password/',
    'POST',
    {
      identifier: identifier.trim(),
    }
  );
};


// ==========================================================
// VERIFY PASSWORD RESET OTP
// ==========================================================

export const verifyResetOTP = async (
  identifier: string,
  otp: string
): Promise<VerifyResetOTPResponse> => {

  return apiRequest<VerifyResetOTPResponse>(
    '/api/auth/verify-reset-otp/',
    'POST',
    {
      identifier: identifier.trim(),
      otp: otp.trim(),
    }
  );
};


// ==========================================================
// RESET PASSWORD
// ==========================================================

export const resetPassword = async (
  identifier: string,
  resetToken: string,
  newPassword: string,
  confirmPassword: string
): Promise<ApiResponse> => {

  return apiRequest<ApiResponse>(
    '/api/auth/reset-password/',
    'POST',
    {
      identifier: identifier.trim(),
      reset_token: resetToken,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }
  );
};