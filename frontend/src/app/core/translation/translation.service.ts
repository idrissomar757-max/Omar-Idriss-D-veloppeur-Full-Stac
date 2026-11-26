import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { Language, TranslationSet } from './translation.models';
import { INTERFACE_COPY } from './interface-copy';
import { PORTFOLIO_COPY, contentKey } from './portfolio-copy';

@Injectable({
  providedIn: 'root',
})
export class TranslationService {
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = 'portfolio-language';
  private readonly currentLang = signal<Language>('fr');

  public readonly translations: Record<string, TranslationSet> = {
    fr: {
      ...INTERFACE_COPY.fr,
      eyebrow: 'Portfolio personnel',
      greeting: 'Bonjour,',
      introduction: 'je suis Omar.',
      bio: 'Étudiant en ingénierie informatique, développeur web autodidacte et passionné par les interfaces élégantes, sobres et utiles.',
      relocationBadge: "Ouvert à l'international / Remote",
      signature: 'Omar Idriss',
      downloadCV: 'Télécharger le CV',
      contactMe: 'Me contacter',
      viewProjects: 'Voir mes projets',
      about: 'À propos',
      aboutTitle: 'Concevoir des expériences web claires, rapides et soignées.',
      aboutText:
        "Je construis des interfaces avec une attention particulière au détail, à la lisibilité et à l'expérience utilisateur. Mon objectif est de transformer des idées en produits web simples à comprendre et agréables à utiliser.",
      location: 'Localisation',
      availability: 'Disponibilité',
      focus: 'Focus',
      education: 'Formation',
      services: 'Services',
      servicesTitle: 'Ce que je peux construire.',
      servicesText:
        'Des prestations pensées pour aller vite sans sacrifier la qualité visuelle ni la solidité technique.',
      projects: 'Projets',
      projectsTitle: 'Sélection récente.',
      projectsText:
        "Une base de réalisations pour montrer le niveau d'exécution attendu sur le portfolio.",
      skills: 'Compétences',
      skillsTitle: 'Stack & expertise.',
      skillsText: 'Une base technique orientée produit, interface et exécution propre.',
      timeline: 'Parcours',
      timelineTitle: 'Formation & expérience.',
      testimonials: 'Témoignages',
      testimonialsTitle: 'Retours clients.',
      contact: 'Contact',
      contactTitle: 'Construisons quelque chose de propre.',
      contactText:
        'Une idée, un besoin frontend ou une collaboration à lancer ? Envoie un message, je garde la discussion simple et directe.',
      name: 'Nom',
      email: 'Email',
      subject: 'Sujet',
      message: 'Message',
      sendMessage: 'Envoyer le message',
      sending: 'Envoi en cours…',
      successMessage: '✓ Message envoyé avec succès — je vous réponds rapidement.',
      fallbackMessage: "L'API n'est pas accessible. Contactez directement via l'email à gauche.",
      errorMessage: "Envoi impossible pour le moment. Réessayez ou utilisez l'email direct.",
      home: 'Accueil',
      servicesNav: 'Services',
      projectsNav: 'Projets',
      skillsNav: 'Compétences',
      contactNav: 'Contact',
      login: 'Connexion',
      openToProjects: 'Ouvert aux projets',
      availableOnRequest: 'Disponible sur demande',
      frontendUI: 'Développement logiciel',
      computerEngineering: 'Ingénierie informatique',
      france: 'Sfax, Tunisie',
      featured: 'À la une',
      project: 'Projet',
      published: 'Publié',
      draft: 'Brouillon',
      yes: 'Oui',
      no: 'Non',
      total: 'au total',
      published_female: 'publiée',
      unread: 'non lu(s)',
      allRead: 'tous lus',
      clients: 'clients',
      referenced: 'référencées',
      recentMessages: 'Messages récents',
      viewAll: 'Voir tout →',
      noProjects: 'Aucun projet trouvé. Ajoutez-en depuis le backend.',
      noSkills: 'Aucune compétence trouvée. Ajoutez-en depuis le backend.',
      noMessages: 'Aucun message reçu pour le moment.',
      noTestimonials: 'Aucun témoignage pour le moment.',
      overview: "Vue d'ensemble",
      dashboard: 'Tableau de bord',
      messages: 'Messages',
      requests: 'Demandes',
      hello: 'Bonjour',
      overviewText: "Vue d'ensemble de votre portfolio",
      seeWebsite: 'Voir le site →',
      logout: 'Déconnexion',
      exploreCaseStudy: "Explorer l'étude de cas",
      allRightsReserved: 'Tous droits réservés.',
      letsWorkTogether: 'Travaillons ensemble.',
    },
    en: {
      ...INTERFACE_COPY.en,
      eyebrow: 'Personal Portfolio',
      greeting: 'Hello,',
      introduction: "I'm Omar.",
      bio: 'Computer engineering student, self-taught web developer and passionate about elegant, clean and useful interfaces.',
      relocationBadge: 'Open to worldwide remote & relocation',
      signature: 'Omar Idriss',
      downloadCV: 'Download CV',
      contactMe: 'Contact Me',
      viewProjects: 'View Projects',
      about: 'About',
      aboutTitle: 'Designing clear, fast and polished web experiences.',
      aboutText:
        'I build interfaces with particular attention to detail, readability and user experience. My goal is to transform ideas into web products that are simple to understand and pleasant to use.',
      location: 'Location',
      availability: 'Availability',
      focus: 'Focus',
      education: 'Education',
      services: 'Services',
      servicesTitle: 'What I can build.',
      servicesText:
        'Services designed to go fast without sacrificing visual quality or technical robustness.',
      projects: 'Projects',
      projectsTitle: 'Recent selection.',
      projectsText:
        'A showcase of work to demonstrate the expected execution level on the portfolio.',
      skills: 'Skills',
      skillsTitle: 'Stack & expertise.',
      skillsText: 'A technical foundation oriented towards product, interface and clean execution.',
      timeline: 'Journey',
      timelineTitle: 'Training & experience.',
      testimonials: 'Testimonials',
      testimonialsTitle: 'Client feedback.',
      contact: 'Contact',
      contactTitle: "Let's build something clean.",
      contactText:
        'An idea, a frontend need or a collaboration to launch? Send me a message, I keep the discussion simple and direct.',
      name: 'Name',
      email: 'Email',
      subject: 'Subject',
      message: 'Message',
      sendMessage: 'Send message',
      sending: 'Sending…',
      successMessage: "✓ Message sent successfully — I'll get back to you quickly.",
      fallbackMessage: 'The API is not accessible. Contact directly via the email on the left.',
      errorMessage: 'Sending impossible for now. Try again or use direct email.',
      home: 'Home',
      servicesNav: 'Services',
      projectsNav: 'Projects',
      skillsNav: 'Skills',
      contactNav: 'Contact',
      login: 'Login',
      openToProjects: 'Open to projects',
      availableOnRequest: 'Available on request',
      frontendUI: 'Software Development',
      computerEngineering: 'Computer Engineering',
      france: 'Sfax, Tunisia',
      featured: 'Featured',
      project: 'Project',
      published: 'Published',
      draft: 'Draft',
      yes: 'Yes',
      no: 'No',
      total: 'total',
      published_female: 'published',
      unread: 'unread',
      allRead: 'all read',
      clients: 'clients',
      referenced: 'referenced',
      recentMessages: 'Recent messages',
      viewAll: 'View all →',
      noProjects: 'No projects found. Add some from the backend.',
      noSkills: 'No skills found. Add some from the backend.',
      noMessages: 'No messages received yet.',
      noTestimonials: 'No testimonials yet.',
      overview: 'Overview',
      dashboard: 'Dashboard',
      messages: 'Messages',
      requests: 'Requests',
      hello: 'Hello',
      overviewText: 'Overview of your portfolio',
      seeWebsite: 'See website →',
      logout: 'Logout',
      exploreCaseStudy: 'Explore Case Study',
      allRightsReserved: 'All rights reserved.',
      letsWorkTogether: "Let's work together.",
    },
    ar: {
      ...INTERFACE_COPY.ar,
      eyebrow: 'معرض أعمال شخصي',
      greeting: 'مرحباً،',
      introduction: 'أنا عمر.',
      bio: 'طالب هندسة حاسوبية، مطور ويب متعلم ذاتياً وشغوف بالواجهات الأنيقة والنظيفة والمفيدة.',
      relocationBadge: 'متاح للعمل عن بعد والانتقال دولياً',
      signature: 'عمر إدريس',
      downloadCV: 'تحميل السيرة الذاتية',
      contactMe: 'تواصل معي',
      viewProjects: 'عرض مشاريعي',
      about: 'عني',
      aboutTitle: 'تصميم تجارب ويب واضحة وسريعة ومصقولة.',
      aboutText:
        'أقوم ببناء واجهات مع اهتمام خاص بالتفاصيل والقابلية للقراءة وتجربة المستخدم. هدفي هو تحويل الأفكار إلى منتجات ويب بسيطة الفهم وممتعة الاستخدام.',
      location: 'الموقع',
      availability: 'التوفر',
      focus: 'التخصص',
      education: 'التعليم',
      services: 'الخدمات',
      servicesTitle: 'ما يمكنني بناؤه.',
      servicesText: 'خدمات مصممة للسرعة دون التضحية بالجودة البصرية أو المتانة التقنية.',
      projects: 'المشاريع',
      projectsTitle: 'اختيار حديث.',
      projectsText: 'مجموعة من الأعمال لإظهار مستوى التنفيذ المتوقع في المعرض.',
      skills: 'المهارات',
      skillsTitle: 'المكدس والخبرة.',
      skillsText: 'أساس تقني موجه نحو المنتج والواجهة والتنفيذ النظيف.',
      timeline: 'المسار',
      timelineTitle: 'التدريب والخبرة.',
      testimonials: 'آراء العملاء',
      testimonialsTitle: 'ملاحظات العملاء.',
      contact: 'اتصل',
      contactTitle: 'لنبني شيئاً نظيفاً.',
      contactText:
        'فكرة أو حاجة للواجهة الأمامية أو تعاون للبدء؟ أرسل رسالة، أحافظ على النقاش بسيط ومباشر.',
      name: 'الاسم',
      email: 'البريد الإلكتروني',
      subject: 'الموضوع',
      message: 'الرسالة',
      sendMessage: 'إرسال الرسالة',
      sending: 'جاري الإرسال…',
      successMessage: '✓ تم إرسال الرسالة بنجاح — سأرد عليك بسرعة.',
      fallbackMessage:
        'واجهة برمجة التطبيقات غير متاحة. اتصل مباشرة عبر البريد الإلكتروني على اليسار.',
      errorMessage: 'الإرسال مستحيل حالياً. أعد المحاولة أو استخدم البريد الإلكتروني المباشر.',
      home: 'الرئيسية',
      servicesNav: 'الخدمات',
      projectsNav: 'المشاريع',
      skillsNav: 'المهارات',
      contactNav: 'اتصل',
      login: 'تسجيل الدخول',
      openToProjects: 'منفتح للمشاريع',
      availableOnRequest: 'متاح عند الطلب',
      frontendUI: 'تطوير البرمجيات',
      computerEngineering: 'هندسة الحاسوب',
      france: 'صفاقس، تونس',
      featured: 'مميز',
      project: 'مشروع',
      published: 'منشور',
      draft: 'مسودة',
      yes: 'نعم',
      no: 'لا',
      total: 'الإجمالي',
      published_female: 'منشورة',
      unread: 'غير مقروء',
      allRead: 'جميعها مقروءة',
      clients: 'العملاء',
      referenced: 'مرجعية',
      recentMessages: 'الرسائل الأخيرة',
      viewAll: 'عرض الكل →',
      noProjects: 'لم يتم العثور على مشاريع. أضف بعضها من الواجهة الخلفية.',
      noSkills: 'لم يتم العثور على مهارات. أضف بعضها من الواجهة الخلفية.',
      noMessages: 'لم يتم استلام أي رسائل حتى الآن.',
      noTestimonials: 'لا توجد آراء حتى الآن.',
      overview: 'نظرة عامة',
      dashboard: 'لوحة التحكم',
      messages: 'الرسائل',
      requests: 'الطلبات',
      hello: 'مرحباً',
      overviewText: 'نظرة عامة على معرض أعمالك',
      seeWebsite: 'عرض الموقع →',
      logout: 'تسجيل الخروج',
      exploreCaseStudy: 'استكشاف دراسة الحالة',
      allRightsReserved: 'جميع الحقوق محفوظة.',
      letsWorkTogether: 'دعنا نعمل معاً.',
    },
    de: {
      ...INTERFACE_COPY.de,
      eyebrow: 'Persönliches Portfolio',
      greeting: 'Hallo,',
      introduction: 'ich bin Omar.',
      bio: 'Student der Informatik, autodidaktischer Webentwickler und leidenschaftlich für elegante, saubere und nützliche Oberflächen.',
      relocationBadge: 'Offen für weltweite Remote-Arbeit & Umzug',
      signature: 'Omar Idriss',
      downloadCV: 'Lebenslauf herunterladen',
      contactMe: 'Kontaktiere mich',
      viewProjects: 'Meine Projekte ansehen',
      about: 'Über mich',
      aboutTitle: 'Klare, schnelle und gepflegte Web-Erlebnisse gestalten.',
      aboutText:
        'Ich baue Oberflächen mit besonderem Augenmerk auf Details, Lesbarkeit und Benutzererfahrung. Mein Ziel ist es, Ideen in Web-Produkte zu verwandeln, die einfach zu verstehen und angenehm zu nutzen sind.',
      location: 'Standort',
      availability: 'Verfügbarkeit',
      focus: 'Fokus',
      education: 'Ausbildung',
      services: 'Dienstleistungen',
      servicesTitle: 'Was ich bauen kann.',
      servicesText:
        'Dienstleistungen, die darauf ausgelegt sind, schnell zu sein, ohne visuelle Qualität oder technische Robustheit zu opfern.',
      projects: 'Projekte',
      projectsTitle: 'Aktuelle Auswahl.',
      projectsText:
        'Eine Auswahl von Arbeiten, um das erwartete Ausführungsniveau im Portfolio zu zeigen.',
      skills: 'Fähigkeiten',
      skillsTitle: 'Stack & Expertise.',
      skillsText:
        'Ein technisches Fundament, das auf Produkt, Oberfläche und saubere Ausführung ausgerichtet ist.',
      timeline: 'Werdegang',
      timelineTitle: 'Ausbildung & Erfahrung.',
      testimonials: 'Referenzen',
      testimonialsTitle: 'Kundenfeedback.',
      contact: 'Kontakt',
      contactTitle: 'Lassen Sie uns etwas Sauberes bauen.',
      contactText:
        'Eine Idee, ein Frontend-Bedarf oder eine Zusammenarbeit? Senden Sie mir eine Nachricht, ich halte die Diskussion einfach und direkt.',
      name: 'Name',
      email: 'E-Mail',
      subject: 'Betreff',
      message: 'Nachricht',
      sendMessage: 'Nachricht senden',
      sending: 'Senden…',
      successMessage: '✓ Nachricht erfolgreich gesendet — Ich werde Ihnen schnell antworten.',
      fallbackMessage:
        'Die API ist nicht zugänglich. Kontaktieren Sie mich direkt per E-Mail links.',
      errorMessage:
        'Senden momentan nicht möglich. Versuchen Sie es erneut oder verwenden Sie die direkte E-Mail.',
      home: 'Startseite',
      servicesNav: 'Dienstleistungen',
      projectsNav: 'Projekte',
      skillsNav: 'Fähigkeiten',
      contactNav: 'Kontakt',
      login: 'Anmelden',
      openToProjects: 'Offen für Projekte',
      availableOnRequest: 'Auf Anfrage verfügbar',
      frontendUI: 'Softwareentwicklung',
      computerEngineering: 'Informatik',
      france: 'Sfax, Tunesien',
      featured: 'Empfohlen',
      project: 'Projekt',
      published: 'Veröffentlicht',
      draft: 'Entwurf',
      yes: 'Ja',
      no: 'Nein',
      total: 'gesamt',
      published_female: 'veröffentlicht',
      unread: 'ungelesen',
      allRead: 'alle gelesen',
      clients: 'Kunden',
      referenced: 'referenziert',
      recentMessages: 'Letzte Nachrichten',
      viewAll: 'Alle ansehen →',
      noProjects: 'Keine Projekte gefunden. Fügen Sie welche aus dem Backend hinzu.',
      noSkills: 'Keine Fähigkeiten gefunden. Fügen Sie welche aus dem Backend hinzu.',
      noMessages: 'Noch keine Nachrichten erhalten.',
      noTestimonials: 'Noch keine Referenzen.',
      overview: 'Übersicht',
      dashboard: 'Dashboard',
      messages: 'Nachrichten',
      requests: 'Anfragen',
      hello: 'Hallo',
      overviewText: 'Übersicht Ihres Portfolios',
      seeWebsite: 'Website ansehen →',
      logout: 'Abmelden',
      exploreCaseStudy: 'Fallstudie erkunden',
      allRightsReserved: 'Alle Rechte vorbehalten.',
      letsWorkTogether: 'Lass uns zusammenarbeiten.',
    },
  };

  public t(key: keyof TranslationSet): string {
    return this.translations[this.currentLang()]?.[key] ?? this.translations['en'][key] ?? key;
  }

  constructor() {
    let saved: string | null = null;
    try {
      saved = this.document.defaultView?.localStorage.getItem(this.storageKey) ?? null;
    } catch {
      // Language switching also works when browser storage is unavailable.
    }
    this.applyLanguage(this.isLanguage(saved) ? saved : 'fr');
  }

  public content(value: string | null | undefined): string {
    const lang = this.currentLang();
    return value ? (PORTFOLIO_COPY.get(contentKey(value))?.[lang] ?? value) : '';
  }

  public projectType(type: string | null | undefined): string {
    switch (type) {
      case 'DESKTOP':
        return this.t('projectDesktop');
      case 'WEB':
        return this.t('projectWeb');
      case 'CAMPUS':
        return this.t('projectCampus');
      case 'GAME':
        return this.t('projectGame');
      default:
        return type ?? '';
    }
  }

  public setLanguage(lang: Language): void {
    if (!this.isLanguage(lang)) return;
    this.applyLanguage(lang);
    try {
      this.document.defaultView?.localStorage.setItem(this.storageKey, lang);
    } catch {
      // Storage is optional; the active page remains translated.
    }
  }

  private applyLanguage(lang: Language): void {
    this.currentLang.set(lang);
    this.document.documentElement.lang = lang;
    this.document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }

  private isLanguage(value: unknown): value is Language {
    return value === 'fr' || value === 'en' || value === 'ar' || value === 'de';
  }

  public get currentLanguage(): string {
    return this.currentLang();
  }

  public readonly lang = this.currentLang.asReadonly();
}
