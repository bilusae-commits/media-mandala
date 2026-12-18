-- Homepage settings are an administrator-only management surface.
DROP POLICY IF EXISTS "Staff can manage homepage settings" ON public.homepage_settings;
CREATE POLICY "Admins can manage homepage settings"
ON public.homepage_settings
FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());
