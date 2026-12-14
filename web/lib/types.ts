export type Role = "user" | "admin";

export interface Profile {
  id: string;
  name: string;
  role: Role;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Letter {
  id: number;
  user_id: string;
  category_id: number | null;
  title: string;
  content: string;
  attachment_path: string | null;
  unlock_date: string;
  is_public: boolean;
  created_at: string;
  opened_at: string | null;
}

export interface CommentRow {
  id: number;
  letter_id: number;
  user_id: string;
  parent_id: number | null;
  comment: string;
  created_at: string;
  profiles: { name: string } | null;
}

export type NotificationType =
  | "comment"
  | "comment_reply"
  | "like"
  | "letter_opening_soon"
  | "letter_opened";

export interface Notification {
  id: number;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ActionResult {
  error?: string;
  success?: string;
}
