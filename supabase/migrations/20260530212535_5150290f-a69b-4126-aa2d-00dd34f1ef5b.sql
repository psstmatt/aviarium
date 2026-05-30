
-- Birds collection table
CREATE TABLE public.birds (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  common_name TEXT NOT NULL,
  scientific_name TEXT NOT NULL,
  species_code TEXT,
  family TEXT,
  confidence NUMERIC,
  alternates JSONB DEFAULT '[]'::jsonb,
  ebird_data JSONB,
  audio_path TEXT,
  image_path TEXT,
  notes TEXT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.birds TO authenticated;
GRANT ALL ON public.birds TO service_role;

ALTER TABLE public.birds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own birds" ON public.birds
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own birds" ON public.birds
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own birds" ON public.birds
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own birds" ON public.birds
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX birds_user_id_idx ON public.birds(user_id, captured_at DESC);

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('bird-audio', 'bird-audio', false)
  ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('bird-images', 'bird-images', true)
  ON CONFLICT (id) DO NOTHING;

-- bird-audio policies (private, per-user folder)
CREATE POLICY "Users read own audio" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'bird-audio' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users upload own audio" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'bird-audio' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own audio" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'bird-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

-- bird-images policies (public read, authenticated write)
CREATE POLICY "Anyone view bird images" ON storage.objects
  FOR SELECT USING (bucket_id = 'bird-images');
CREATE POLICY "Authenticated upload bird images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'bird-images');
