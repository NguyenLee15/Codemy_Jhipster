import axios from "axios";

const API_BASE_URL = typeof window !== "undefined"
  ? ""
  : process.env.BACKEND_URL || "http://localhost:8080";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

function createCorrelationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

api.interceptors.request.use((config) => {
  if (!config.headers["X-Correlation-Id"]) {
    config.headers["X-Correlation-Id"] = createCorrelationId();
  }
  return config;
});

let sessionExpiredDispatched = false;

function clearLocalSession() {
  if (typeof window !== "undefined" && !sessionExpiredDispatched) {
    sessionExpiredDispatched = true;
    window.dispatchEvent(new Event("codemy:session-expired"));
    setTimeout(() => {
      sessionExpiredDispatched = false;
    }, 1000);
  }
}

// Gateway RefreshTokenFilter tự động làm mới access token hết hạn qua HttpOnly cookie.
// Nếu request tới các endpoint cần xác thực vẫn trả về 401, thông báo cho AuthProvider xóa session cục bộ.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || "";
      if (!requestUrl.includes("/auth/login") && !requestUrl.includes("/services/uaa/api/account")) {
        clearLocalSession();
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Trích xuất trực tiếp thông điệp lỗi do Backend ném ra (RFC 7807 Problem Details).
 * Không suy đoán hoặc viết lại câu chữ nghiệp vụ ở Frontend,
 * ưu tiên 100% nội dung chính xác từ server (trường detail).
 */
const ERROR_KEY_MESSAGES: Record<string, string> = {
  "error.userexists": "Tên đăng nhập hoặc email đã tồn tại.",
  "error.emailexists": "Email này đã được sử dụng.",
  "error.idexists": "Dữ liệu đã tồn tại.",
  "error.idnull": "Thiếu mã định danh.",
  "error.validation": "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.",
  "error.concurrencyFailure": "Dữ liệu vừa được cập nhật bởi người khác. Vui lòng thử lại.",
};

export function getErrorMessage(err: any, defaultFallback = "Đã có lỗi xảy ra. Vui lòng thử lại."): string {
  if (!err) return defaultFallback;

  // Lỗi mạng hoặc server Backend (port 8080) chưa khởi động
  if (!err.response) {
    if (err.code === "ECONNABORTED" || err.message?.includes("Network Error") || err.message?.includes("timeout")) {
      return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.";
    }
    return err.message || "Không thể kết nối đến máy chủ.";
  }

  const data = err.response.data;

  // 1. Ưu tiên RFC 7807 "detail" (Backend ném thông báo nghiệp vụ rõ ràng tiếng Việt)
  if (data?.detail && typeof data.detail === "string" && data.detail.trim().length > 0) {
    return data.detail;
  }

  // 2. Mảng lỗi theo từng trường do Bean Validation (@Valid) ném ra
  if (Array.isArray(data?.fieldErrors) && data.fieldErrors.length > 0) {
    const firstField = data.fieldErrors[0];
    return firstField.message || firstField.defaultMessage || defaultFallback;
  }

  // 3. Message từ Spring Boot ResponseStatusException hoặc custom exception
  if (data?.message && typeof data.message === "string" && !data.message.startsWith("error.http.")) {
    return ERROR_KEY_MESSAGES[data.message] || data.message;
  }

  // 4. Chuẩn hóa mã trạng thái HTTP sang tiếng Việt thân thiện (thay vì lộ chữ Unauthorized, Forbidden...)
  const status = err.response.status;
  if (status === 401) {
    return "Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.";
  }
  if (status === 403) {
    return "Tài khoản của bạn không có quyền thực hiện chức năng này hoặc đã bị khóa.";
  }
  if (status === 404) {
    return "Không tìm thấy dữ liệu yêu cầu.";
  }
  if (status === 409) {
    return "Dữ liệu bị trùng lặp hoặc xung đột phiên làm việc.";
  }

  // 5. Tiêu đề lỗi Problem title nếu có (bỏ qua các từ khóa thô tiếng Anh)
  if (data?.title && typeof data.title === "string" && data.title !== "Unauthorized" && data.title !== "Bad Request") {
    return data.title;
  }

  return defaultFallback;
}

/**
 * Trích xuất map lỗi theo từng trường (field-level validation) từ Backend trả về
 */
export function getFieldErrors(err: any): Record<string, string> {
  const result: Record<string, string> = {};
  if (!err?.response?.data) return result;

  const data = err.response.data;

  if (Array.isArray(data.fieldErrors)) {
    data.fieldErrors.forEach((item: any) => {
      const field = item.field;
      const msg = item.message || item.defaultMessage;
      if (field && msg) {
        result[field] = msg;
      }
    });
  }

  return result;
}
