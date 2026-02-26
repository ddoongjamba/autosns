// Auth
export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface User {
  id: number;
  email: string;
  plan: string;
  is_active: boolean;
  created_at: string;
}

// Instagram Account
export interface IGAccount {
  id: number;
  username: string;
  created_at: string;
}

// Media
export interface MediaFile {
  id: number;
  filename: string;
  mimetype: string;
  size: number;
  created_at: string;
}

// Post
export interface Post {
  id: number;
  account_id: number;
  post_type: "photo" | "carousel" | "video" | "reel";
  caption: string;
  media_paths: string[];
  status: "pending" | "scheduled" | "processing" | "success" | "failed";
  error_message: string | null;
  scheduled_at: string | null;
  executed_at: string | null;
  created_at: string;
}

export interface PostListResponse {
  items: Post[];
  total: number;
  page: number;
  size: number;
}

export interface CreatePostRequest {
  account_id: number;
  post_type: string;
  caption: string;
  media_file_ids: number[];
  scheduled_at?: string | null;
}

// Caption
export interface GenerateCaptionRequest {
  topic: string;
  tone: string;
  hashtag_count: number;
  language: string;
  extra_context?: string;
}

export interface GenerateCaptionResponse {
  caption: string;
  hashtags: string[];
  full_text: string;
}

// Subscription
export interface PlanInfo {
  name: string;
  price_krw: number;
  monthly_limit: number;
  description: string;
}

export interface SubscriptionResponse {
  plan: string;
  monthly_limit: number;
  is_active: boolean;
}

export type PlanName = "free" | "standard" | "pro";

export interface PaymentVerifyResponse {
  success: boolean;
  plan: string;
  message: string;
}

export interface UsageResponse {
  plan: string;
  used: number;
  limit: number;
  remaining: number | null;
}
