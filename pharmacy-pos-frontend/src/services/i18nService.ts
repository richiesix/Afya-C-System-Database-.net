type Language = 'en' | 'fr';

const translations: Record<Language, Record<string, string>> = {
  en: {
    'login.title': 'Login to your account',
    'login.username': 'Username',
    'login.password': 'Password',
    'login.button': 'Login',
    'dashboard.title': 'Dashboard',
    'dashboard.welcome': 'Welcome',
    'logout': 'Logout',
    // Add more keys as needed
  },
  fr: {
    'login.title': 'Connectez-vous à votre compte',
    'login.username': "Nom d'utilisateur",
    'login.password': 'Mot de passe',
    'login.button': 'Connexion',
    'dashboard.title': 'Tableau de bord',
    'dashboard.welcome': 'Bienvenue',
    'logout': 'Déconnexion',
    // Add more keys as needed
  }
};

let currentLanguage: Language = (localStorage.getItem('lang') as Language) || 'en';

export function t(key: string): string {
  return translations[currentLanguage][key] || key;
}

export function setLanguage(lang: Language) {
  currentLanguage = lang;
  localStorage.setItem('lang', lang);
}

export function getLanguage(): Language {
  return currentLanguage;
} 