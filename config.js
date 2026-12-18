// Réglages du formulaire diagnostic.
// Projet Supabase « Studio diagnostics ». Vider l'URL pour repasser en mode démo.
window.SITE_CONFIG = {
  supabaseUrl: 'https://gtjbdrlfhbmoznhnfwhs.supabase.co',
  // Clé publique (faite pour être dans le site) : elle permet seulement d'envoyer une demande.
  supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd0amJkcmxmaGJtb3puaG5md2hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MTM3OTIsImV4cCI6MjExMzE4OTc5Mn0.EUZRRhaUdDnOk0GPycnoN_f3kbxCF7BoWq2RtxJAHP8',
  bucket: 'diagnostics',
  // Mettre true une fois les photos déposées dans assets/metiers/1.jpg … 12.jpg
  photosMetiers: false,
  // Mettre true une fois assets/lucky-demo.mp4 et assets/photo.jpg déposés
  videoLucky: false,
  photoPerso: false
};
