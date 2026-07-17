const ICONS_BY_CATEGORY = {
  Comida: 'mdi-food-outline',
  Transporte: 'mdi-car-outline',
  Servicios: 'mdi-flash-outline',
  Entretenimiento: 'mdi-movie-open-outline',
  Salud: 'mdi-medical-bag',
  Casa: 'mdi-home-outline',
  Trabajo: 'mdi-briefcase-outline',
  Suscripciones: 'mdi-calendar-sync-outline',
  Otros: 'mdi-shape-outline',
}

export function categoryIcon(category) {
  return ICONS_BY_CATEGORY[category] || 'mdi-tag-outline'
}
