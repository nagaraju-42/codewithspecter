export type CollectionKind =
  | "dsa_sheet"
  | "company_dsa"
  | "dsa_pattern"
  | "package_dsa"
  | "sql_sheet"
  | "system_design_sheet"
  | "dsa_playlist"
  | "core_subject"
  | "sd_playlist"
  | "role_wise"
  | "interview_qa"
  | "hr_qa"
  | "cold_email";

export type Difficulty = "Easy" | "Medium" | "Hard" | "Beginner";

export interface SiteSettings {
  id: string;
  brand_name: string;
  hero_badge_text: string;
  hero_title_before: string;
  hero_title_highlight: string;
  hero_title_after: string;
  hero_subtitle: string;
  primary_cta_label: string;
  secondary_cta_label: string;
  youtube_url: string;
  community_url: string;
  community_label: string;
  show_marquee: boolean;
  marquee_heading: string;
  show_faq: boolean;
  footer_tagline: string;
  updated_at?: string;
}

export interface HomeShowcaseItem {
  id: string;
  block_type: "feature" | "marquee" | "faq";
  category: string;
  eyebrow: string;
  title: string;
  body: string;
  badge_meta: string;
  row_group: number;
  sort_order: number;
  is_published: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  kind: CollectionKind;
  sub_category: string;
  title: string;
  description: string;
  badge_text: string;
  cover_image_url: string | null;
  icon_name: string;
  metadata: Record<string, unknown>;
  sort_order: number;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CollectionSection {
  id: string;
  collection_id: string;
  parent_section_id: string | null;
  title: string;
  description: string;
  sort_order: number;
}

export interface WorkspaceItem {
  id: string;
  collection_id: string;
  section_id: string | null;
  title: string;
  episode_label: string;
  difficulty: Difficulty;
  problem_statement: string;
  answer_markdown: string;
  code_snippet: string;
  code_language: string;
  time_complexity: string;
  space_complexity: string;
  practice_url: string | null;
  practice_platform: string;
  youtube_url: string | null;
  article_url: string | null;
  whiteboard_image_url: string | null;
  tags: string[];
  company_tags: string[];
  package_tier: string;
  sort_order: number;
  is_published: boolean;
  created_at?: string;
}

export interface UserItemProgress {
  id?: string;
  user_id?: string;
  item_id: string;
  is_completed: boolean;
  is_bookmarked: boolean;
  personal_note: string;
  completed_at: string | null;
  updated_at?: string;
}

export interface StudyPlan {
  id: string;
  user_id?: string;
  title: string;
  duration_days: number;
  target_date: string | null;
  selected_collection_ids: string[];
  selected_section_ids: string[];
  status: "active" | "completed" | "archived";
  created_at: string;
}

export interface AptitudeTopic {
  id: string;
  slug: string;
  title: string;
  category: "Technical" | "Non Technical";
  description: string;
  icon_name: string;
  sort_order: number;
  is_published: boolean;
}

export interface AptitudeTest {
  id: string;
  topic_id: string;
  slug: string;
  title: string;
  duration_minutes: number;
  sort_order: number;
  is_published: boolean;
}

export interface AptitudeQuestion {
  id: string;
  test_id: string;
  question_number: number;
  difficulty: "Easy" | "Medium" | "Hard";
  marks: number;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface AptitudeAttempt {
  id: string;
  test_id: string;
  answers: Record<string, number>;
  marked_ids: string[];
  bookmarked_ids: string[];
  score: number;
  max_score: number;
  time_spent_seconds: number;
  submitted_at: string;
}

export interface CoolNote {
  id: string;
  title: string;
  topic: string;
  description: string;
  file_url: string;
  preview_url: string | null;
  published_label: string;
  sort_order: number;
  is_published: boolean;
}

export interface ResumeTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  thumbnail_url: string;
  file_url: string;
  sort_order: number;
  is_published: boolean;
}
