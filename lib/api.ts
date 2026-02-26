import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import {
  TokenResponse,
  User,
  IGAccount,
  MediaFile,
  Post,
  PostListResponse,
  CreatePostRequest,
  GenerateCaptionRequest,
  GenerateCaptionResponse,
  PlanInfo,
  PlanName,
  SubscriptionResponse,
  UsageResponse,
  PaymentVerifyResponse,
} from "@/types";
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from "@/lib/auth";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

// refresh 중 들어온 요청들을 처리하는 큐
type QueueItem = {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
};

let isRefreshing = false;
let failedQueue: QueueItem[] = [];

function processQueue(err: unknown, token: string | null) {
  failedQueue.forEach((item) => {
    if (err) {
      item.reject(err);
    } else {
      item.resolve(token!);
    }
  });
  failedQueue = [];
}

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// Request interceptor: attach Bearer token
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: 401 → refresh → retry / redirect
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // refresh, login, register 경로는 재시도 없이 바로 reject
    const isAuthRoute = originalRequest.url?.includes("/auth/");
    if (error.response?.status !== 401 || isAuthRoute || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // 이미 refresh 중이면 큐에 추가해서 대기
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          originalRequest.headers = {
            ...originalRequest.headers,
            Authorization: `Bearer ${token}`,
          };
          return api(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      clearTokens();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post<TokenResponse>(`${BASE_URL}/auth/refresh`, {
        refresh_token: refreshToken,
      });

      setTokens(data.access_token, data.refresh_token);
      api.defaults.headers.common.Authorization = `Bearer ${data.access_token}`;
      processQueue(null, data.access_token);

      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${data.access_token}`,
      };
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      clearTokens();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// ─── Auth ──────────────────────────────────────────────────────────────────

export async function register(email: string, password: string): Promise<TokenResponse> {
  const res = await api.post<TokenResponse>("/auth/register", { email, password });
  return res.data;
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  const res = await api.post<TokenResponse>("/auth/login", { email, password });
  return res.data;
}

export async function getMe(): Promise<User> {
  const res = await api.get<User>("/auth/me");
  return res.data;
}

// ─── Accounts ──────────────────────────────────────────────────────────────

export async function listAccounts(): Promise<IGAccount[]> {
  const res = await api.get<IGAccount[]>("/accounts");
  return res.data;
}

export async function linkAccount(username: string, password: string): Promise<IGAccount> {
  const res = await api.post<IGAccount>("/accounts/link", { username, password });
  return res.data;
}

export async function deleteAccount(accountId: number): Promise<void> {
  await api.delete(`/accounts/${accountId}`);
}

// ─── Uploads ───────────────────────────────────────────────────────────────

export async function uploadMedia(file: File): Promise<MediaFile> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post<MediaFile>("/uploads", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

// ─── Posts ─────────────────────────────────────────────────────────────────

export async function listPosts(page = 1, size = 20): Promise<PostListResponse> {
  const res = await api.get<PostListResponse>("/posts", { params: { page, size } });
  return res.data;
}

export async function getPost(postId: number): Promise<Post> {
  const res = await api.get<Post>(`/posts/${postId}`);
  return res.data;
}

export async function createPost(req: CreatePostRequest): Promise<Post> {
  const res = await api.post<Post>("/posts", req);
  return res.data;
}

export async function deletePost(postId: number): Promise<void> {
  await api.delete(`/posts/${postId}`);
}

// ─── Captions ──────────────────────────────────────────────────────────────

export async function generateCaption(
  req: GenerateCaptionRequest
): Promise<GenerateCaptionResponse> {
  const res = await api.post<GenerateCaptionResponse>("/captions/generate", req);
  return res.data;
}

// ─── Subscription ──────────────────────────────────────────────────────────

export async function listPlans(): Promise<PlanInfo[]> {
  const res = await api.get<PlanInfo[]>("/plans");
  return res.data;
}

export async function getMySubscription(): Promise<SubscriptionResponse> {
  const res = await api.get<SubscriptionResponse>("/me/subscription");
  return res.data;
}

export async function getMyUsage(): Promise<UsageResponse> {
  const res = await api.get<UsageResponse>("/me/usage");
  return res.data;
}

export async function upgradePlan(plan: PlanName): Promise<SubscriptionResponse> {
  const res = await api.post<SubscriptionResponse>("/me/subscription/upgrade", { plan });
  return res.data;
}

export async function verifyPayment(
  imp_uid: string,
  merchant_uid: string,
  plan: "standard" | "pro"
): Promise<PaymentVerifyResponse> {
  const res = await api.post<PaymentVerifyResponse>("/me/payment/verify", {
    imp_uid,
    merchant_uid,
    plan,
  });
  return res.data;
}
