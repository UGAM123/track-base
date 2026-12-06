export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          bio: string;
          timezone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          avatar_url?: string | null;
          bio?: string;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_url?: string | null;
          bio?: string;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tracker_definitions: {
        Row: {
          id: string;
          name: string;
          description: string;
          category: string;
          icon: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          description?: string;
          category?: string;
          icon?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          category?: string;
          icon?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_trackers: {
        Row: {
          id: string;
          user_id: string;
          tracker_id: string;
          display_name: string | null;
          is_archived: boolean;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          tracker_id: string;
          display_name?: string | null;
          is_archived?: boolean;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          tracker_id?: string;
          display_name?: string | null;
          is_archived?: boolean;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          user_id: string;
          theme: Database['public']['Enums']['app_theme'];
          week_starts_on: number;
          daily_goal_minutes: number;
          email_notifications: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: Database['public']['Enums']['app_theme'];
          week_starts_on?: number;
          daily_goal_minutes?: number;
          email_notifications?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          theme?: Database['public']['Enums']['app_theme'];
          week_starts_on?: number;
          daily_goal_minutes?: number;
          email_notifications?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsa_phases: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          description?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsa_topics: {
        Row: {
          id: string;
          phase_id: string;
          slug: string;
          title: string;
          description: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          phase_id: string;
          slug: string;
          title: string;
          description?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          phase_id?: string;
          slug?: string;
          title?: string;
          description?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsa_problems: {
        Row: {
          id: string;
          slug: string;
          title: string;
          platform: string;
          problem_number: string | null;
          url: string | null;
          difficulty: Database['public']['Enums']['dsa_difficulty'];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          platform?: string;
          problem_number?: string | null;
          url?: string | null;
          difficulty?: Database['public']['Enums']['dsa_difficulty'];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          platform?: string;
          problem_number?: string | null;
          url?: string | null;
          difficulty?: Database['public']['Enums']['dsa_difficulty'];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsa_topic_problems: {
        Row: {
          topic_id: string;
          problem_id: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          topic_id: string;
          problem_id: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          topic_id?: string;
          problem_id?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      dsa_topic_prerequisites: {
        Row: {
          topic_id: string;
          prerequisite_topic_id: string;
          created_at: string;
        };
        Insert: {
          topic_id: string;
          prerequisite_topic_id: string;
          created_at?: string;
        };
        Update: {
          topic_id?: string;
          prerequisite_topic_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      dsa_settings: {
        Row: {
          user_tracker_id: string;
          revision_intervals: number[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_tracker_id: string;
          revision_intervals?: number[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_tracker_id?: string;
          revision_intervals?: number[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsa_user_progress: {
        Row: {
          id: string;
          user_tracker_id: string;
          problem_id: string;
          status: Database['public']['Enums']['dsa_problem_status'];
          notes: string;
          approach: string;
          time_complexity: string;
          space_complexity: string;
          last_attempted_at: string | null;
          solved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          problem_id: string;
          status?: Database['public']['Enums']['dsa_problem_status'];
          notes?: string;
          approach?: string;
          time_complexity?: string;
          space_complexity?: string;
          last_attempted_at?: string | null;
          solved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          problem_id?: string;
          status?: Database['public']['Enums']['dsa_problem_status'];
          notes?: string;
          approach?: string;
          time_complexity?: string;
          space_complexity?: string;
          last_attempted_at?: string | null;
          solved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsa_attempts: {
        Row: {
          id: string;
          user_tracker_id: string;
          problem_id: string;
          outcome: Database['public']['Enums']['dsa_attempt_outcome'];
          notes: string;
          attempted_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          problem_id: string;
          outcome: Database['public']['Enums']['dsa_attempt_outcome'];
          notes?: string;
          attempted_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          problem_id?: string;
          outcome?: Database['public']['Enums']['dsa_attempt_outcome'];
          notes?: string;
          attempted_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      dsa_revisions: {
        Row: {
          id: string;
          user_tracker_id: string;
          problem_id: string;
          due_at: string;
          interval_days: number;
          interval_index: number;
          status: Database['public']['Enums']['dsa_revision_status'];
          outcome: Database['public']['Enums']['dsa_revision_outcome'] | null;
          notes: string;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          problem_id: string;
          due_at: string;
          interval_days: number;
          interval_index?: number;
          status?: Database['public']['Enums']['dsa_revision_status'];
          outcome?: Database['public']['Enums']['dsa_revision_outcome'] | null;
          notes?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          problem_id?: string;
          due_at?: string;
          interval_days?: number;
          interval_index?: number;
          status?: Database['public']['Enums']['dsa_revision_status'];
          outcome?: Database['public']['Enums']['dsa_revision_outcome'] | null;
          notes?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_user_tracker_owner: {
        Args: { p_user_tracker_id: string };
        Returns: boolean;
      };
      is_dsa_tracker_owner: {
        Args: { p_user_tracker_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      app_theme: 'dark' | 'light' | 'system';
      dsa_difficulty: 'easy' | 'medium' | 'hard';
      dsa_problem_status: 'not_started' | 'attempted' | 'solved' | 'needs_revision';
      dsa_attempt_outcome: 'attempted' | 'solved' | 'needs_revision';
      dsa_revision_status: 'scheduled' | 'completed' | 'skipped';
      dsa_revision_outcome: 'again' | 'hard' | 'good' | 'easy';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
