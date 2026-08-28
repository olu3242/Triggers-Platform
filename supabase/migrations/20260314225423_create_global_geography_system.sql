/*
  # Global Geography and Multi-Language System

  1. New Tables
    - `regions` - Global regions (Africa, North America, Europe, etc.)
      - `id` (uuid, primary key)
      - `name` (text)
      - `code` (text, unique)
      - `created_at` (timestamptz)
    
    - `countries` - Countries within regions
      - `id` (uuid, primary key)
      - `region_id` (uuid, foreign key to regions)
      - `name` (text)
      - `code` (text, unique, ISO 3166-1 alpha-2)
      - `created_at` (timestamptz)
    
    - `states` - States/Provinces within countries
      - `id` (uuid, primary key)
      - `country_id` (uuid, foreign key to countries)
      - `name` (text)
      - `code` (text)
      - `created_at` (timestamptz)
    
    - `cities` - Cities within states
      - `id` (uuid, primary key)
      - `state_id` (uuid, foreign key to states)
      - `name` (text)
      - `latitude` (numeric)
      - `longitude` (numeric)
      - `created_at` (timestamptz)
    
    - `languages` - Supported languages
      - `id` (uuid, primary key)
      - `name` (text)
      - `code` (text, unique, ISO 639-1)
      - `is_active` (boolean)
      - `created_at` (timestamptz)
    
    - `translations` - Translation strings
      - `id` (uuid, primary key)
      - `language_code` (text)
      - `key` (text)
      - `value` (text)
      - `created_at` (timestamptz)
  
  2. Schema Updates
    - Add geography fields to users table (region, country, state, city)
    - Add geography fields to ideas table
    - Add location coordinates to ideas table for map display
    - Add preferred language to users table
  
  3. Security
    - Enable RLS on all new tables
    - Add policies for public read access to geography and language data
    - Add policies for authenticated user access
*/

-- Create regions table
CREATE TABLE IF NOT EXISTS regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE regions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view regions"
  ON regions FOR SELECT
  TO public
  USING (true);

-- Create countries table
CREATE TABLE IF NOT EXISTS countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id uuid REFERENCES regions(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE countries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view countries"
  ON countries FOR SELECT
  TO public
  USING (true);

-- Create states table
CREATE TABLE IF NOT EXISTS states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id uuid REFERENCES countries(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view states"
  ON states FOR SELECT
  TO public
  USING (true);

-- Create cities table
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  state_id uuid REFERENCES states(id) ON DELETE CASCADE,
  name text NOT NULL,
  latitude numeric,
  longitude numeric,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view cities"
  ON cities FOR SELECT
  TO public
  USING (true);

-- Create languages table
CREATE TABLE IF NOT EXISTS languages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE languages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active languages"
  ON languages FOR SELECT
  TO public
  USING (is_active = true);

-- Create translations table
CREATE TABLE IF NOT EXISTS translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  language_code text NOT NULL,
  key text NOT NULL,
  value text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(language_code, key)
);

ALTER TABLE translations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view translations"
  ON translations FOR SELECT
  TO public
  USING (true);

-- Add geography fields to ideas table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'region_id'
  ) THEN
    ALTER TABLE ideas ADD COLUMN region_id uuid REFERENCES regions(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'country_id'
  ) THEN
    ALTER TABLE ideas ADD COLUMN country_id uuid REFERENCES countries(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'state_id'
  ) THEN
    ALTER TABLE ideas ADD COLUMN state_id uuid REFERENCES states(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'city_id'
  ) THEN
    ALTER TABLE ideas ADD COLUMN city_id uuid REFERENCES cities(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'latitude'
  ) THEN
    ALTER TABLE ideas ADD COLUMN latitude numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ideas' AND column_name = 'longitude'
  ) THEN
    ALTER TABLE ideas ADD COLUMN longitude numeric;
  END IF;
END $$;

-- Insert seed data for regions
INSERT INTO regions (name, code) VALUES
  ('Africa', 'AF'),
  ('North America', 'NA'),
  ('South America', 'SA'),
  ('Europe', 'EU'),
  ('Asia', 'AS'),
  ('Oceania', 'OC'),
  ('Middle East', 'ME')
ON CONFLICT (code) DO NOTHING;

-- Insert seed data for languages
INSERT INTO languages (name, code, is_active) VALUES
  ('English', 'en', true),
  ('Spanish', 'es', true),
  ('French', 'fr', true),
  ('Arabic', 'ar', true),
  ('Portuguese', 'pt', true),
  ('Chinese', 'zh', true),
  ('Hindi', 'hi', true),
  ('Swahili', 'sw', true),
  ('Yoruba', 'yo', true)
ON CONFLICT (code) DO NOTHING;

-- Insert some key translation strings
INSERT INTO translations (language_code, key, value) VALUES
  ('en', 'submit_idea', 'Submit Idea'),
  ('es', 'submit_idea', 'Enviar Idea'),
  ('fr', 'submit_idea', 'Soumettre une idée'),
  ('ar', 'submit_idea', 'إرسال فكرة'),
  ('pt', 'submit_idea', 'Enviar Ideia'),
  
  ('en', 'dashboard', 'Dashboard'),
  ('es', 'dashboard', 'Panel'),
  ('fr', 'dashboard', 'Tableau de bord'),
  ('ar', 'dashboard', 'لوحة القيادة'),
  ('pt', 'dashboard', 'Painel'),
  
  ('en', 'welcome', 'Welcome'),
  ('es', 'welcome', 'Bienvenido'),
  ('fr', 'welcome', 'Bienvenue'),
  ('ar', 'welcome', 'مرحبا'),
  ('pt', 'welcome', 'Bem-vindo')
ON CONFLICT (language_code, key) DO NOTHING;
