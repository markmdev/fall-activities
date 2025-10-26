-- Supabase Storage Bucket Configuration
-- This file documents the required storage buckets and their policies
-- Buckets should be created via Supabase dashboard or CLI

-- Bucket: profile-photos
-- Description: Private bucket for user profile photos
-- Settings:
--   - Public: false
--   - File size limit: 10MB
--   - Allowed MIME types: image/jpeg, image/png, image/webp

-- Bucket: generated-images
-- Description: Private bucket for AI-generated images
-- Settings:
--   - Public: false
--   - File size limit: 10MB
--   - Allowed MIME types: image/jpeg, image/png, image/webp

-- Row Level Security Policies

-- Policy: Users can upload their own profile photos
-- Bucket: profile-photos
CREATE POLICY "Users can upload own profile photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'profile-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can read their own profile photos
-- Bucket: profile-photos
CREATE POLICY "Users can read own profile photos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'profile-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can delete their own profile photos
-- Bucket: profile-photos
CREATE POLICY "Users can delete own profile photos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'profile-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can upload generated images
-- Bucket: generated-images
CREATE POLICY "Users can upload generated images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'generated-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can read their own generated images
-- Bucket: generated-images
CREATE POLICY "Users can read own generated images"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'generated-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can read friends' generated images
-- Bucket: generated-images
-- SECURITY: Parentheses ensure status='accepted' applies to BOTH OR branches
CREATE POLICY "Users can read friends generated images"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'generated-images' AND
  EXISTS (
    SELECT 1 FROM public.friends
    WHERE (
      (user_id = auth.uid() AND friend_id = (storage.foldername(name))[1]::uuid)
      OR
      (friend_id = auth.uid() AND user_id = (storage.foldername(name))[1]::uuid)
    )
    AND status = 'accepted'
  )
);

-- Policy: Users can delete their own generated images
-- Bucket: generated-images
CREATE POLICY "Users can delete own generated images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'generated-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);
