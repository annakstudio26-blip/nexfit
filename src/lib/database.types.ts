
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "body_measurements": {
                  Row: {
                    "arm_cm": number | null,"chest_cm": number | null,"recorded_on": string,"thigh_cm": number | null,"user_id": string,"waist_cm": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arm_cm"?: number | null,"chest_cm"?: number | null,"recorded_on"?: string,"thigh_cm"?: number | null,"user_id": string,"waist_cm"?: number | null
                  }
                  Update: {
                    "arm_cm"?: number | null,"chest_cm"?: number | null,"recorded_on"?: string,"thigh_cm"?: number | null,"user_id"?: string,"waist_cm"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "body_measurements_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"challenge_participants": {
                  Row: {
                    "challenge_id": string,"joined_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge_id": string,"joined_at"?: string,"user_id": string
                  }
                  Update: {
                    "challenge_id"?: string,"joined_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_participants_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: false
      referencedRelation: "challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_participants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"challenges": {
                  Row: {
                    "created_at": string,"description": string,"ends_on": string,"id": string,"image_path": string | null,"is_weekly": boolean,"metric": Database["public"]['Enums']["challenge_metric"],"starts_on": string,"target": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"ends_on": string,"id"?: string,"image_path"?: string | null,"is_weekly"?: boolean,"metric": Database["public"]['Enums']["challenge_metric"],"starts_on": string,"target": number,"title": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"ends_on"?: string,"id"?: string,"image_path"?: string | null,"is_weekly"?: boolean,"metric"?: Database["public"]['Enums']["challenge_metric"],"starts_on"?: string,"target"?: number,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"coach_messages": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"id"?: string,"role": string,"user_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coach_messages_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"coach_usage": {
                  Row: {
                    "count": number,"used_on": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"used_on"?: string,"user_id": string
                  }
                  Update: {
                    "count"?: number,"used_on"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coach_usage_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"id"?: string,"post_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "community_posts"
      referencedColumns: ["id"]
    }
                  ]
                },"community_posts": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"is_hidden": boolean,"kind": string,"media_path": string | null,"media_type": string | null,"visibility": Database["public"]['Enums']["visibility"],"workout_summary": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body"?: string,"created_at"?: string,"id"?: string,"is_hidden"?: boolean,"kind"?: string,"media_path"?: string | null,"media_type"?: string | null,"visibility"?: Database["public"]['Enums']["visibility"],"workout_summary"?: Json | null
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"is_hidden"?: boolean,"kind"?: string,"media_path"?: string | null,"media_type"?: string | null,"visibility"?: Database["public"]['Enums']["visibility"],"workout_summary"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "community_posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"exercise_categories": {
                  Row: {
                    "image_path": string | null,"name": string,"slug": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "image_path"?: string | null,"name": string,"slug": string,"sort"?: number
                  }
                  Update: {
                    "image_path"?: string | null,"name"?: string,"slug"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"exercise_media": {
                  Row: {
                    "created_at": string,"exercise_id": string,"id": string,"kind": Database["public"]['Enums']["media_kind"],"label": string,"mime_type": string,"path": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise_id": string,"id"?: string,"kind": Database["public"]['Enums']["media_kind"],"label"?: string,"mime_type": string,"path": string,"sort"?: number
                  }
                  Update: {
                    "created_at"?: string,"exercise_id"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["media_kind"],"label"?: string,"mime_type"?: string,"path"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_media_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    }
                  ]
                },"exercises": {
                  Row: {
                    "category_slug": string,"common_mistakes": (string)[],"created_at": string,"default_sets": number,"difficulty": Database["public"]['Enums']["fitness_level"],"equipment": (string)[],"hold_seconds": number | null,"id": string,"instructions": (string)[],"is_published": boolean,"met": number,"name": string,"reps_max": number | null,"reps_min": number | null,"rest_seconds": number,"safety_tips": (string)[],"secondary_muscles": (string)[],"slug": string,"target_muscle": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_slug": string,"common_mistakes"?: (string)[],"created_at"?: string,"default_sets"?: number,"difficulty"?: Database["public"]['Enums']["fitness_level"],"equipment"?: (string)[],"hold_seconds"?: number | null,"id"?: string,"instructions"?: (string)[],"is_published"?: boolean,"met"?: number,"name": string,"reps_max"?: number | null,"reps_min"?: number | null,"rest_seconds"?: number,"safety_tips"?: (string)[],"secondary_muscles"?: (string)[],"slug": string,"target_muscle": string,"updated_at"?: string
                  }
                  Update: {
                    "category_slug"?: string,"common_mistakes"?: (string)[],"created_at"?: string,"default_sets"?: number,"difficulty"?: Database["public"]['Enums']["fitness_level"],"equipment"?: (string)[],"hold_seconds"?: number | null,"id"?: string,"instructions"?: (string)[],"is_published"?: boolean,"met"?: number,"name"?: string,"reps_max"?: number | null,"reps_min"?: number | null,"rest_seconds"?: number,"safety_tips"?: (string)[],"secondary_muscles"?: (string)[],"slug"?: string,"target_muscle"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercises_category_slug_fkey"
      columns: ["category_slug"]
isOneToOne: false
      referencedRelation: "exercise_categories"
      referencedColumns: ["slug"]
    }
                  ]
                },"favorite_exercises": {
                  Row: {
                    "created_at": string,"exercise_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"exercise_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorite_exercises_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorite_exercises_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"fitness_goals": {
                  Row: {
                    "activity_level": string,"created_at": string,"days_per_week": number,"diet": string,"equipment": (string)[],"experience_months": number,"food_restrictions": (string)[],"goal": Database["public"]['Enums']["goal_type"],"kcal_target_override": number | null,"level": Database["public"]['Enums']["fitness_level"],"location": Database["public"]['Enums']["training_location"],"session_minutes": number,"start_weight_kg": number,"target_weight_kg": number,"updated_at": string,"user_id": string,"water_goal_ml": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_level"?: string,"created_at"?: string,"days_per_week": number,"diet"?: string,"equipment"?: (string)[],"experience_months"?: number,"food_restrictions"?: (string)[],"goal": Database["public"]['Enums']["goal_type"],"kcal_target_override"?: number | null,"level": Database["public"]['Enums']["fitness_level"],"location": Database["public"]['Enums']["training_location"],"session_minutes": number,"start_weight_kg": number,"target_weight_kg": number,"updated_at"?: string,"user_id": string,"water_goal_ml"?: number
                  }
                  Update: {
                    "activity_level"?: string,"created_at"?: string,"days_per_week"?: number,"diet"?: string,"equipment"?: (string)[],"experience_months"?: number,"food_restrictions"?: (string)[],"goal"?: Database["public"]['Enums']["goal_type"],"kcal_target_override"?: number | null,"level"?: Database["public"]['Enums']["fitness_level"],"location"?: Database["public"]['Enums']["training_location"],"session_minutes"?: number,"start_weight_kg"?: number,"target_weight_kg"?: number,"updated_at"?: string,"user_id"?: string,"water_goal_ml"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fitness_goals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"followers": {
                  Row: {
                    "created_at": string,"follower_id": string,"following_id": string,"status": Database["public"]['Enums']["follow_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"follower_id": string,"following_id": string,"status"?: Database["public"]['Enums']["follow_status"]
                  }
                  Update: {
                    "created_at"?: string,"follower_id"?: string,"following_id"?: string,"status"?: Database["public"]['Enums']["follow_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "followers_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "followers_following_id_fkey"
      columns: ["following_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"foods": {
                  Row: {
                    "carbs_g": number,"fat_g": number,"id": string,"kcal": number,"name": string,"protein_g": number,"serving": string
                  }
                  ComputedFields: never
                  Insert: {
                    "carbs_g": number,"fat_g": number,"id"?: string,"kcal": number,"name": string,"protein_g": number,"serving": string
                  }
                  Update: {
                    "carbs_g"?: number,"fat_g"?: number,"id"?: string,"kcal"?: number,"name"?: string,"protein_g"?: number,"serving"?: string
                  }
                  Relationships: [
                    
                  ]
                },"likes": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "community_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"nutrition_records": {
                  Row: {
                    "carbs_g": number,"created_at": string,"fat_g": number,"food_name": string,"id": string,"kcal": number,"logged_on": string,"meal": Database["public"]['Enums']["meal_type"],"protein_g": number,"servings": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "carbs_g"?: number,"created_at"?: string,"fat_g"?: number,"food_name": string,"id"?: string,"kcal": number,"logged_on"?: string,"meal": Database["public"]['Enums']["meal_type"],"protein_g"?: number,"servings"?: number,"user_id": string
                  }
                  Update: {
                    "carbs_g"?: number,"created_at"?: string,"fat_g"?: number,"food_name"?: string,"id"?: string,"kcal"?: number,"logged_on"?: string,"meal"?: Database["public"]['Enums']["meal_type"],"protein_g"?: number,"servings"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "nutrition_records_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"post_reports": {
                  Row: {
                    "created_at": string,"id": string,"post_id": string,"reason": string,"reporter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"post_id": string,"reason": string,"reporter_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"post_id"?: string,"reason"?: string,"reporter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_reports_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "community_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"bio": string,"created_at": string,"full_name": string,"id": string,"onboarded_at": string | null,"stats_visibility": Database["public"]['Enums']["visibility"],"updated_at": string,"username": string,"visibility": Database["public"]['Enums']["visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"bio"?: string,"created_at"?: string,"full_name"?: string,"id": string,"onboarded_at"?: string | null,"stats_visibility"?: Database["public"]['Enums']["visibility"],"updated_at"?: string,"username": string,"visibility"?: Database["public"]['Enums']["visibility"]
                  }
                  Update: {
                    "avatar_path"?: string | null,"bio"?: string,"created_at"?: string,"full_name"?: string,"id"?: string,"onboarded_at"?: string | null,"stats_visibility"?: Database["public"]['Enums']["visibility"],"updated_at"?: string,"username"?: string,"visibility"?: Database["public"]['Enums']["visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"program_days": {
                  Row: {
                    "day_index": number,"id": string,"name": string,"program_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day_index": number,"id"?: string,"name": string,"program_id": string
                  }
                  Update: {
                    "day_index"?: number,"id"?: string,"name"?: string,"program_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "program_days_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "workout_programs"
      referencedColumns: ["id"]
    }
                  ]
                },"program_enrollments": {
                  Row: {
                    "program_id": string,"sessions_completed": number,"started_at": string,"status": Database["public"]['Enums']["enrollment_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "program_id": string,"sessions_completed"?: number,"started_at"?: string,"status"?: Database["public"]['Enums']["enrollment_status"],"user_id": string
                  }
                  Update: {
                    "program_id"?: string,"sessions_completed"?: number,"started_at"?: string,"status"?: Database["public"]['Enums']["enrollment_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "program_enrollments_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "workout_programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "program_enrollments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"program_exercises": {
                  Row: {
                    "day_id": string,"exercise_id": string,"hold_seconds": number | null,"id": string,"reps_max": number | null,"reps_min": number | null,"rest_seconds": number,"sets": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day_id": string,"exercise_id": string,"hold_seconds"?: number | null,"id"?: string,"reps_max"?: number | null,"reps_min"?: number | null,"rest_seconds"?: number,"sets"?: number,"sort"?: number
                  }
                  Update: {
                    "day_id"?: string,"exercise_id"?: string,"hold_seconds"?: number | null,"id"?: string,"reps_max"?: number | null,"reps_min"?: number | null,"rest_seconds"?: number,"sets"?: number,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "program_exercises_day_id_fkey"
      columns: ["day_id"]
isOneToOne: false
      referencedRelation: "program_days"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "program_exercises_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    }
                  ]
                },"progress_photos": {
                  Row: {
                    "created_at": string,"id": string,"path": string,"pose": string,"taken_on": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"path": string,"pose"?: string,"taken_on"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"path"?: string,"pose"?: string,"taken_on"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "progress_photos_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"site_images": {
                  Row: {
                    "alt": string,"description": string,"key": string,"path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"description"?: string,"key": string,"path"?: string | null
                  }
                  Update: {
                    "alt"?: string,"description"?: string,"key"?: string,"path"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"users": {
                  Row: {
                    "created_at": string,"date_of_birth": string | null,"email": string,"gender": string | null,"height_cm": number | null,"id": string,"role": Database["public"]['Enums']["member_role"],"status": Database["public"]['Enums']["account_status"],"unit_system": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_of_birth"?: string | null,"email": string,"gender"?: string | null,"height_cm"?: number | null,"id": string,"role"?: Database["public"]['Enums']["member_role"],"status"?: Database["public"]['Enums']["account_status"],"unit_system"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"date_of_birth"?: string | null,"email"?: string,"gender"?: string | null,"height_cm"?: number | null,"id"?: string,"role"?: Database["public"]['Enums']["member_role"],"status"?: Database["public"]['Enums']["account_status"],"unit_system"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"water_records": {
                  Row: {
                    "logged_on": string,"ml": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "logged_on"?: string,"ml"?: number,"user_id": string
                  }
                  Update: {
                    "logged_on"?: string,"ml"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "water_records_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"weight_records": {
                  Row: {
                    "recorded_on": string,"user_id": string,"weight_kg": number
                  }
                  ComputedFields: never
                  Insert: {
                    "recorded_on"?: string,"user_id": string,"weight_kg": number
                  }
                  Update: {
                    "recorded_on"?: string,"user_id"?: string,"weight_kg"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "weight_records_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_programs": {
                  Row: {
                    "created_at": string,"days_per_week": number,"description": string,"difficulty": Database["public"]['Enums']["fitness_level"],"duration_weeks": number,"equipment": (string)[],"goals": (Database["public"]['Enums']["goal_type"])[],"id": string,"image_path": string | null,"is_published": boolean,"location": Database["public"]['Enums']["training_location"],"name": string,"objective": string,"owner_id": string | null,"slug": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"days_per_week"?: number,"description"?: string,"difficulty"?: Database["public"]['Enums']["fitness_level"],"duration_weeks"?: number,"equipment"?: (string)[],"goals"?: (Database["public"]['Enums']["goal_type"])[],"id"?: string,"image_path"?: string | null,"is_published"?: boolean,"location"?: Database["public"]['Enums']["training_location"],"name": string,"objective"?: string,"owner_id"?: string | null,"slug"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"days_per_week"?: number,"description"?: string,"difficulty"?: Database["public"]['Enums']["fitness_level"],"duration_weeks"?: number,"equipment"?: (string)[],"goals"?: (Database["public"]['Enums']["goal_type"])[],"id"?: string,"image_path"?: string | null,"is_published"?: boolean,"location"?: Database["public"]['Enums']["training_location"],"name"?: string,"objective"?: string,"owner_id"?: string | null,"slug"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_programs_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_sessions": {
                  Row: {
                    "calories_estimate": number | null,"completed_at": string | null,"day_id": string | null,"duration_seconds": number | null,"id": string,"name": string,"paused_at": string | null,"paused_seconds": number,"program_id": string | null,"started_at": string,"status": Database["public"]['Enums']["session_status"],"user_id": string,"volume_kg": number
                  }
                  ComputedFields: never
                  Insert: {
                    "calories_estimate"?: number | null,"completed_at"?: string | null,"day_id"?: string | null,"duration_seconds"?: number | null,"id"?: string,"name": string,"paused_at"?: string | null,"paused_seconds"?: number,"program_id"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["session_status"],"user_id": string,"volume_kg"?: number
                  }
                  Update: {
                    "calories_estimate"?: number | null,"completed_at"?: string | null,"day_id"?: string | null,"duration_seconds"?: number | null,"id"?: string,"name"?: string,"paused_at"?: string | null,"paused_seconds"?: number,"program_id"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["session_status"],"user_id"?: string,"volume_kg"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_sessions_day_id_fkey"
      columns: ["day_id"]
isOneToOne: false
      referencedRelation: "program_days"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_sessions_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "workout_programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_sets": {
                  Row: {
                    "completed_at": string | null,"exercise_id": string,"exercise_order": number,"id": string,"reps": number | null,"rest_seconds": number,"seconds": number | null,"session_id": string,"set_number": number,"target_reps_max": number | null,"target_reps_min": number | null,"target_seconds": number | null,"user_id": string,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"exercise_id": string,"exercise_order": number,"id"?: string,"reps"?: number | null,"rest_seconds"?: number,"seconds"?: number | null,"session_id": string,"set_number": number,"target_reps_max"?: number | null,"target_reps_min"?: number | null,"target_seconds"?: number | null,"user_id": string,"weight_kg"?: number | null
                  }
                  Update: {
                    "completed_at"?: string | null,"exercise_id"?: string,"exercise_order"?: number,"id"?: string,"reps"?: number | null,"rest_seconds"?: number,"seconds"?: number | null,"session_id"?: string,"set_number"?: number,"target_reps_max"?: number | null,"target_reps_min"?: number | null,"target_seconds"?: number | null,"user_id"?: string,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_sets_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_sets_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_sets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_water":
{ Args: { "p_date": string,"p_ml": number }; Returns: number
                           },
"admin_analytics":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_list_members":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string }; Returns: {
              "avatar_path": string,"created_at": string,"email": string,"full_name": string,"id": string,"role": Database["public"]['Enums']["member_role"],"status": Database["public"]['Enums']["account_status"],"total": number,"username": string,"workouts": number
            }[]
                           },
"admin_moderate_post":
{ Args: { "p_hidden": boolean,"p_post": string }; Returns: undefined
                           },
"admin_set_member":
{ Args: { "p_member": string,"p_role": Database["public"]['Enums']["member_role"],"p_status": Database["public"]['Enums']["account_status"] }; Returns: undefined
                           },
"challenge_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "challenge_id": string,"participants": number
            }[]
                           },
"challenge_leaderboard":
{ Args: { "p_challenge_id": string }; Returns: {
              "avatar_path": string,"full_name": string,"place": number,"score": number,"user_id": string,"username": string
            }[]
                           },
"consume_coach_message":
{ Args: { "p_limit": number }; Returns: boolean
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"enroll_program":
{ Args: { "p_program_id": string }; Returns: undefined
                           },
"ensure_weekly_challenge":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"finish_workout":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"member_stats":
{ Args: { "p_member": string }; Returns: {
              "active_weeks": number,"followers": number,"following": number,"minutes": number,"volume_kg": number,"workouts": number
            }[]
                           },
"pause_workout":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"resume_workout":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"start_workout":
{ Args: { "p_day_id": string }; Returns: string
                           }
          }
          Enums: {
            "account_status": "active"|"suspended","challenge_metric": "workouts"|"minutes"|"volume"|"active_days","enrollment_status": "active"|"paused"|"completed","fitness_level": "beginner"|"intermediate"|"advanced","follow_status": "pending"|"accepted","goal_type": "lose_weight"|"gain_weight"|"build_muscle"|"endurance"|"general_fitness"|"recomposition","meal_type": "breakfast"|"lunch"|"dinner"|"snack","media_kind": "thumbnail"|"video"|"gif"|"image","member_role": "member"|"admin","session_status": "in_progress"|"paused"|"completed","training_location": "gym"|"home"|"outdoor","visibility": "public"|"followers"|"private"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "account_status": ["active", "suspended"],"challenge_metric": ["workouts", "minutes", "volume", "active_days"],"enrollment_status": ["active", "paused", "completed"],"fitness_level": ["beginner", "intermediate", "advanced"],"follow_status": ["pending", "accepted"],"goal_type": ["lose_weight", "gain_weight", "build_muscle", "endurance", "general_fitness", "recomposition"],"meal_type": ["breakfast", "lunch", "dinner", "snack"],"media_kind": ["thumbnail", "video", "gif", "image"],"member_role": ["member", "admin"],"session_status": ["in_progress", "paused", "completed"],"training_location": ["gym", "home", "outdoor"],"visibility": ["public", "followers", "private"]
          }
        }
} as const
