update public.homepage_settings set
  hero_image_main='https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=90',
  hero_image_secondary='https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=800&q=85',
  hero_image_tertiary='https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=700&q=85',
  hero_overlay_image=null,
  hero_overlay_opacity=0.18,
  hero_background_color='#f7f9fb',
  updated_at=now()
where id=1;
