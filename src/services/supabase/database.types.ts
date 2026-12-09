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
      dsa_integration_accounts: {
        Row: {
          id: string;
          user_tracker_id: string;
          provider_id: string;
          external_username: string;
          display_name: string;
          profile_url: string | null;
          auto_sync: boolean;
          last_profile_sync_at: string | null;
          last_synced_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          provider_id: string;
          external_username: string;
          display_name?: string;
          profile_url?: string | null;
          auto_sync?: boolean;
          last_profile_sync_at?: string | null;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          provider_id?: string;
          external_username?: string;
          display_name?: string;
          profile_url?: string | null;
          auto_sync?: boolean;
          last_profile_sync_at?: string | null;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dsa_integration_sync_runs: {
        Row: {
          id: string;
          user_tracker_id: string;
          provider_id: string;
          kind: string;
          status: Database['public']['Enums']['dsa_integration_sync_status'];
          message: string;
          error_code: string | null;
          imported_count: number;
          matched_count: number;
          started_at: string;
          finished_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          provider_id: string;
          kind?: string;
          status?: Database['public']['Enums']['dsa_integration_sync_status'];
          message?: string;
          error_code?: string | null;
          imported_count?: number;
          matched_count?: number;
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          provider_id?: string;
          kind?: string;
          status?: Database['public']['Enums']['dsa_integration_sync_status'];
          message?: string;
          error_code?: string | null;
          imported_count?: number;
          matched_count?: number;
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      dsa_integration_imports: {
        Row: {
          id: string;
          user_tracker_id: string;
          sync_run_id: string | null;
          provider_id: string;
          external_id: string;
          problem_slug: string;
          problem_title: string;
          problem_number: string | null;
          difficulty: string | null;
          status: string;
          language: string | null;
          submitted_at: string;
          matched_problem_id: string | null;
          match_confidence: Database['public']['Enums']['dsa_integration_match_confidence'];
          import_status: Database['public']['Enums']['dsa_integration_import_status'];
          raw: Json;
          applied_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          sync_run_id?: string | null;
          provider_id: string;
          external_id: string;
          problem_slug: string;
          problem_title?: string;
          problem_number?: string | null;
          difficulty?: string | null;
          status?: string;
          language?: string | null;
          submitted_at?: string;
          matched_problem_id?: string | null;
          match_confidence?: Database['public']['Enums']['dsa_integration_match_confidence'];
          import_status?: Database['public']['Enums']['dsa_integration_import_status'];
          raw?: Json;
          applied_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          sync_run_id?: string | null;
          provider_id?: string;
          external_id?: string;
          problem_slug?: string;
          problem_title?: string;
          problem_number?: string | null;
          difficulty?: string | null;
          status?: string;
          language?: string | null;
          submitted_at?: string;
          matched_problem_id?: string | null;
          match_confidence?: Database['public']['Enums']['dsa_integration_match_confidence'];
          import_status?: Database['public']['Enums']['dsa_integration_import_status'];
          raw?: Json;
          applied_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      advanced_phases: {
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
      advanced_problem_categories: {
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
      advanced_problems: {
        Row: {
          id: string;
          phase_id: string;
          slug: string;
          title: string;
          platform: string;
          external_id: string;
          url: string | null;
          platform_difficulty: string | null;
          internal_difficulty: Database['public']['Enums']['advanced_difficulty'];
          description: string;
          techniques: string[];
          prerequisites: string[];
          estimated_minutes: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          phase_id: string;
          slug: string;
          title: string;
          platform: string;
          external_id: string;
          url?: string | null;
          platform_difficulty?: string | null;
          internal_difficulty: Database['public']['Enums']['advanced_difficulty'];
          description?: string;
          techniques?: string[];
          prerequisites?: string[];
          estimated_minutes?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          phase_id?: string;
          slug?: string;
          title?: string;
          platform?: string;
          external_id?: string;
          url?: string | null;
          platform_difficulty?: string | null;
          internal_difficulty?: Database['public']['Enums']['advanced_difficulty'];
          description?: string;
          techniques?: string[];
          prerequisites?: string[];
          estimated_minutes?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      advanced_problem_category_mapping: {
        Row: {
          problem_id: string;
          category_id: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          problem_id: string;
          category_id: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          problem_id?: string;
          category_id?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      advanced_problem_sources: {
        Row: {
          id: string;
          problem_id: string;
          provider_id: string;
          external_id: string;
          url: string | null;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          problem_id: string;
          provider_id: string;
          external_id: string;
          url?: string | null;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          problem_id?: string;
          provider_id?: string;
          external_id?: string;
          url?: string | null;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      advanced_settings: {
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
      advanced_problem_progress: {
        Row: {
          id: string;
          user_tracker_id: string;
          problem_id: string;
          status: Database['public']['Enums']['advanced_problem_status'];
          approach: string;
          solution: string;
          notes: string;
          time_complexity: string;
          space_complexity: string;
          time_spent_minutes: number | null;
          hints_used: number;
          solved_independently: boolean;
          last_attempted_at: string | null;
          solved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          problem_id: string;
          status?: Database['public']['Enums']['advanced_problem_status'];
          approach?: string;
          solution?: string;
          notes?: string;
          time_complexity?: string;
          space_complexity?: string;
          time_spent_minutes?: number | null;
          hints_used?: number;
          solved_independently?: boolean;
          last_attempted_at?: string | null;
          solved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          problem_id?: string;
          status?: Database['public']['Enums']['advanced_problem_status'];
          approach?: string;
          solution?: string;
          notes?: string;
          time_complexity?: string;
          space_complexity?: string;
          time_spent_minutes?: number | null;
          hints_used?: number;
          solved_independently?: boolean;
          last_attempted_at?: string | null;
          solved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      advanced_problem_attempts: {
        Row: {
          id: string;
          user_tracker_id: string;
          problem_id: string;
          outcome: Database['public']['Enums']['advanced_attempt_outcome'];
          approach: string;
          solution: string;
          notes: string;
          time_complexity: string;
          space_complexity: string;
          time_spent_minutes: number | null;
          hints_used: number;
          solved_independently: boolean;
          attempted_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          problem_id: string;
          outcome: Database['public']['Enums']['advanced_attempt_outcome'];
          approach?: string;
          solution?: string;
          notes?: string;
          time_complexity?: string;
          space_complexity?: string;
          time_spent_minutes?: number | null;
          hints_used?: number;
          solved_independently?: boolean;
          attempted_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          problem_id?: string;
          outcome?: Database['public']['Enums']['advanced_attempt_outcome'];
          approach?: string;
          solution?: string;
          notes?: string;
          time_complexity?: string;
          space_complexity?: string;
          time_spent_minutes?: number | null;
          hints_used?: number;
          solved_independently?: boolean;
          attempted_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      advanced_problem_revisions: {
        Row: {
          id: string;
          user_tracker_id: string;
          problem_id: string;
          due_at: string;
          interval_days: number;
          interval_index: number;
          status: Database['public']['Enums']['advanced_revision_status'];
          outcome: Database['public']['Enums']['advanced_revision_outcome'] | null;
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
          status?: Database['public']['Enums']['advanced_revision_status'];
          outcome?: Database['public']['Enums']['advanced_revision_outcome'] | null;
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
          status?: Database['public']['Enums']['advanced_revision_status'];
          outcome?: Database['public']['Enums']['advanced_revision_outcome'] | null;
          notes?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      advanced_integration_accounts: {
        Row: {
          id: string;
          user_tracker_id: string;
          provider_id: string;
          external_username: string;
          display_name: string;
          profile_url: string | null;
          auto_sync: boolean;
          last_profile_sync_at: string | null;
          last_synced_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          provider_id: string;
          external_username: string;
          display_name?: string;
          profile_url?: string | null;
          auto_sync?: boolean;
          last_profile_sync_at?: string | null;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          provider_id?: string;
          external_username?: string;
          display_name?: string;
          profile_url?: string | null;
          auto_sync?: boolean;
          last_profile_sync_at?: string | null;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      advanced_integration_sync_runs: {
        Row: {
          id: string;
          user_tracker_id: string;
          provider_id: string;
          kind: string;
          status: Database['public']['Enums']['advanced_integration_sync_status'];
          message: string;
          error_code: string | null;
          imported_count: number;
          matched_count: number;
          started_at: string;
          finished_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          provider_id: string;
          kind?: string;
          status?: Database['public']['Enums']['advanced_integration_sync_status'];
          message?: string;
          error_code?: string | null;
          imported_count?: number;
          matched_count?: number;
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          provider_id?: string;
          kind?: string;
          status?: Database['public']['Enums']['advanced_integration_sync_status'];
          message?: string;
          error_code?: string | null;
          imported_count?: number;
          matched_count?: number;
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      advanced_integration_imports: {
        Row: {
          id: string;
          user_tracker_id: string;
          sync_run_id: string | null;
          provider_id: string;
          external_id: string;
          problem_slug: string;
          problem_title: string;
          problem_number: string | null;
          difficulty: string | null;
          status: string;
          language: string | null;
          submitted_at: string;
          matched_problem_id: string | null;
          match_confidence: Database['public']['Enums']['advanced_integration_match_confidence'];
          import_status: Database['public']['Enums']['advanced_integration_import_status'];
          raw: Json;
          applied_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          sync_run_id?: string | null;
          provider_id: string;
          external_id: string;
          problem_slug: string;
          problem_title?: string;
          problem_number?: string | null;
          difficulty?: string | null;
          status?: string;
          language?: string | null;
          submitted_at?: string;
          matched_problem_id?: string | null;
          match_confidence?: Database['public']['Enums']['advanced_integration_match_confidence'];
          import_status?: Database['public']['Enums']['advanced_integration_import_status'];
          raw?: Json;
          applied_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          sync_run_id?: string | null;
          provider_id?: string;
          external_id?: string;
          problem_slug?: string;
          problem_title?: string;
          problem_number?: string | null;
          difficulty?: string | null;
          status?: string;
          language?: string | null;
          submitted_at?: string;
          matched_problem_id?: string | null;
          match_confidence?: Database['public']['Enums']['advanced_integration_match_confidence'];
          import_status?: Database['public']['Enums']['advanced_integration_import_status'];
          raw?: Json;
          applied_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      logic_puzzle_categories: {
        Row: {
          id: string;
          user_tracker_id: string | null;
          slug: string;
          title: string;
          description: string;
          example_topics: string[];
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id?: string | null;
          slug: string;
          title: string;
          description?: string;
          example_topics?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string | null;
          slug?: string;
          title?: string;
          description?: string;
          example_topics?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      logic_puzzles: {
        Row: {
          id: string;
          user_tracker_id: string | null;
          primary_category_id: string;
          slug: string;
          title: string;
          summary: string;
          statement: string;
          difficulty: Database['public']['Enums']['logic_puzzle_difficulty'];
          puzzle_type: string;
          provenance: Database['public']['Enums']['logic_puzzle_provenance'];
          source_platform: string;
          source_url: string | null;
          constraints_assumptions: string[];
          expected_answer_format: string;
          canonical_answer: string;
          accepted_answers: string[];
          hints: string[];
          solution_explanation: string;
          estimated_minutes: number | null;
          related_puzzle_slugs: string[];
          tags: string[];
          workspace_type: Database['public']['Enums']['logic_puzzle_workspace_type'];
          visual_prompt: string | null;
          workspace_config: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id?: string | null;
          primary_category_id: string;
          slug: string;
          title: string;
          summary?: string;
          statement: string;
          difficulty: Database['public']['Enums']['logic_puzzle_difficulty'];
          puzzle_type: string;
          provenance?: Database['public']['Enums']['logic_puzzle_provenance'];
          source_platform?: string;
          source_url?: string | null;
          constraints_assumptions?: string[];
          expected_answer_format?: string;
          canonical_answer?: string;
          accepted_answers?: string[];
          hints?: string[];
          solution_explanation?: string;
          estimated_minutes?: number | null;
          related_puzzle_slugs?: string[];
          tags?: string[];
          workspace_type?: Database['public']['Enums']['logic_puzzle_workspace_type'];
          visual_prompt?: string | null;
          workspace_config?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string | null;
          primary_category_id?: string;
          slug?: string;
          title?: string;
          summary?: string;
          statement?: string;
          difficulty?: Database['public']['Enums']['logic_puzzle_difficulty'];
          puzzle_type?: string;
          provenance?: Database['public']['Enums']['logic_puzzle_provenance'];
          source_platform?: string;
          source_url?: string | null;
          constraints_assumptions?: string[];
          expected_answer_format?: string;
          canonical_answer?: string;
          accepted_answers?: string[];
          hints?: string[];
          solution_explanation?: string;
          estimated_minutes?: number | null;
          related_puzzle_slugs?: string[];
          tags?: string[];
          workspace_type?: Database['public']['Enums']['logic_puzzle_workspace_type'];
          visual_prompt?: string | null;
          workspace_config?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      logic_puzzle_category_mapping: {
        Row: {
          puzzle_id: string;
          category_id: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          puzzle_id: string;
          category_id: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          puzzle_id?: string;
          category_id?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      logic_puzzle_sources: {
        Row: {
          id: string;
          puzzle_id: string;
          source_id: string;
          source_label: string;
          provenance: Database['public']['Enums']['logic_puzzle_provenance'];
          url: string | null;
          attribution_note: string;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          puzzle_id: string;
          source_id: string;
          source_label: string;
          provenance?: Database['public']['Enums']['logic_puzzle_provenance'];
          url?: string | null;
          attribution_note?: string;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          puzzle_id?: string;
          source_id?: string;
          source_label?: string;
          provenance?: Database['public']['Enums']['logic_puzzle_provenance'];
          url?: string | null;
          attribution_note?: string;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      logic_puzzle_settings: {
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
      logic_puzzle_progress: {
        Row: {
          id: string;
          user_tracker_id: string;
          puzzle_id: string;
          status: Database['public']['Enums']['logic_puzzle_status'];
          reasoning_draft: string;
          workspace_state: Json;
          submitted_answer: string;
          is_correct: boolean | null;
          hints_revealed: number;
          hints_used: number;
          time_spent_minutes: number | null;
          solved_independently: boolean;
          solution_revealed: boolean;
          notes: string;
          last_attempted_at: string | null;
          solved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          puzzle_id: string;
          status?: Database['public']['Enums']['logic_puzzle_status'];
          reasoning_draft?: string;
          workspace_state?: Json;
          submitted_answer?: string;
          is_correct?: boolean | null;
          hints_revealed?: number;
          hints_used?: number;
          time_spent_minutes?: number | null;
          solved_independently?: boolean;
          solution_revealed?: boolean;
          notes?: string;
          last_attempted_at?: string | null;
          solved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          puzzle_id?: string;
          status?: Database['public']['Enums']['logic_puzzle_status'];
          reasoning_draft?: string;
          workspace_state?: Json;
          submitted_answer?: string;
          is_correct?: boolean | null;
          hints_revealed?: number;
          hints_used?: number;
          time_spent_minutes?: number | null;
          solved_independently?: boolean;
          solution_revealed?: boolean;
          notes?: string;
          last_attempted_at?: string | null;
          solved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      logic_puzzle_attempts: {
        Row: {
          id: string;
          user_tracker_id: string;
          puzzle_id: string;
          outcome: Database['public']['Enums']['logic_puzzle_attempt_outcome'];
          reasoning: string;
          submitted_answer: string;
          is_correct: boolean | null;
          hints_used: number;
          time_spent_minutes: number | null;
          solved_independently: boolean;
          notes: string;
          attempted_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          puzzle_id: string;
          outcome: Database['public']['Enums']['logic_puzzle_attempt_outcome'];
          reasoning?: string;
          submitted_answer?: string;
          is_correct?: boolean | null;
          hints_used?: number;
          time_spent_minutes?: number | null;
          solved_independently?: boolean;
          notes?: string;
          attempted_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          puzzle_id?: string;
          outcome?: Database['public']['Enums']['logic_puzzle_attempt_outcome'];
          reasoning?: string;
          submitted_answer?: string;
          is_correct?: boolean | null;
          hints_used?: number;
          time_spent_minutes?: number | null;
          solved_independently?: boolean;
          notes?: string;
          attempted_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      logic_puzzle_revisions: {
        Row: {
          id: string;
          user_tracker_id: string;
          puzzle_id: string;
          due_at: string;
          interval_days: number;
          interval_index: number;
          status: Database['public']['Enums']['logic_puzzle_revision_status'];
          outcome: Database['public']['Enums']['logic_puzzle_revision_outcome'] | null;
          notes: string;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_tracker_id: string;
          puzzle_id: string;
          due_at: string;
          interval_days: number;
          interval_index?: number;
          status?: Database['public']['Enums']['logic_puzzle_revision_status'];
          outcome?: Database['public']['Enums']['logic_puzzle_revision_outcome'] | null;
          notes?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_tracker_id?: string;
          puzzle_id?: string;
          due_at?: string;
          interval_days?: number;
          interval_index?: number;
          status?: Database['public']['Enums']['logic_puzzle_revision_status'];
          outcome?: Database['public']['Enums']['logic_puzzle_revision_outcome'] | null;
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
      is_advanced_dsa_tracker_owner: {
        Args: { p_user_tracker_id: string };
        Returns: boolean;
      };
      is_logic_puzzle_tracker_owner: {
        Args: { p_user_tracker_id: string };
        Returns: boolean;
      };
      can_read_logic_puzzle: {
        Args: { p_puzzle_id: string };
        Returns: boolean;
      };
      can_write_logic_puzzle: {
        Args: { p_puzzle_id: string };
        Returns: boolean;
      };
      can_use_logic_puzzle_category: {
        Args: { p_category_id: string; p_user_tracker_id: string };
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
      dsa_integration_sync_status: 'success' | 'partial' | 'error';
      dsa_integration_import_status: 'pending' | 'applied' | 'ignored';
      dsa_integration_match_confidence: 'exact' | 'slug' | 'title' | 'manual' | 'none';
      advanced_difficulty: 'advanced' | 'very_advanced' | 'expert';
      advanced_problem_status: 'not_started' | 'attempted' | 'solved' | 'needs_revision';
      advanced_attempt_outcome: 'attempted' | 'solved' | 'needs_revision';
      advanced_revision_status: 'scheduled' | 'completed' | 'skipped';
      advanced_revision_outcome: 'again' | 'hard' | 'good' | 'easy';
      advanced_integration_sync_status: 'success' | 'partial' | 'error';
      advanced_integration_import_status: 'pending' | 'applied' | 'ignored';
      advanced_integration_match_confidence: 'exact' | 'slug' | 'title' | 'manual' | 'none';
      logic_puzzle_difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
      logic_puzzle_status: 'not_started' | 'attempted' | 'solved' | 'needs_revision';
      logic_puzzle_attempt_outcome: 'attempted' | 'solved' | 'needs_revision';
      logic_puzzle_revision_status: 'scheduled' | 'completed' | 'skipped';
      logic_puzzle_revision_outcome: 'again' | 'hard' | 'good' | 'easy';
      logic_puzzle_provenance:
        'original' | 'adapted_classic' | 'independently_authored' | 'external_reference';
      logic_puzzle_workspace_type:
        | 'none'
        | 'truth_table'
        | 'deduction_grid'
        | 'weighing_scale'
        | 'water_jugs'
        | 'crossing_tracker';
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
