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
  comment: string;
  created_at: string;
  profiles: { name: string } | null;
}

export interface ActionResult {
  error?: string;
  success?: string;
}
