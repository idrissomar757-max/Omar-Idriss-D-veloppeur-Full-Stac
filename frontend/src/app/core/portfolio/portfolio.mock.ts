import { Project } from './portfolio.models';

export const FALLBACK_PROJECTS: Project[] = [
    {
      id: 1,
      title: 'Scolaria',
      slug: 'scolaria',
      description: 'A high-performance JavaFX desktop application backed by SQL that aggregates academic records, reducing administrative processing time by 40% and supporting 1,000+ student profiles.',
      technologies: ["Java", "JavaFX", "MySQL", "JDBC"],
      is_featured: true,
      is_published: true,
      sort_order: 1,
      type: 'DESKTOP',
      cover_image: '/assets/projects/scolaria-main.png',
      problem: 'Educational institutions often face administrative bottlenecks when tracking student grades, staff assignments, tuition status, and attendance using separate spreadsheets.',
      solution: 'A high-performance JavaFX desktop application backed by SQL that aggregates academic records, grade distribution, scheduling, and administrative operations into a single tool.',
      key_features: [
        "Student and teacher profile directories",
        "Academic performance and grade reporting charts",
        "Attendance and tuition payment tracker",
        "Secure role-based database access control"
      ],
      impact: {
        title: 'Impact & Results',
        points: ['Reduced administrative data entry time by 40%', 'Unified records for over 1,000 students in a single academic year']
      },
      screenshots: [
        "/assets/projects/scolaria-screenshot-1.png",
        "/assets/projects/scolaria-screenshot-2.png",
        "/assets/projects/scolaria-screenshot-3.png",
        "/assets/projects/scolaria-screenshot-4.png"
      ]
    },
    {
      id: 2,
      title: 'MatchUp',
      slug: 'matchup',
      description: 'A centralized C#/.NET scheduling platform with SQL Server, increasing booking efficiency by 35% and eliminating double-bookings through real-time synchronization.',
      technologies: ["C#", ".NET", "SQL Server", "Entity Framework"],
      is_featured: true,
      is_published: true,
      sort_order: 2,
      type: 'WEB',
      cover_image: '/assets/projects/matchup-main.png',
      github_url: 'https://github.com/idrissomar757-max/MatchUp',
      problem: 'Managing booking schedules and client reservations manually leads to scheduling conflicts, missed appointments, and high administrative overhead.',
      solution: 'A centralized scheduling platform leveraging C# and .NET with SQL Server database connectivity to allow clients and admins to register, browse, and book slots in real time.',
      key_features: [
        "Real-time slot availability checking",
        "Admin control panel for reservation management",
        "Automatic email/notification alert updates",
        "Comprehensive customer reservation logging"
      ],
      impact: {
        title: 'Key Outcomes',
        points: ['Increased client booking throughput by 35%', 'Eliminated double-bookings', 'Reduced no-shows by 20% using automated alerts']
      },
      screenshots: [
        "/assets/projects/matchup-screenshot-1.png",
        "/assets/projects/matchup-screenshot-2.png",
        "/assets/projects/matchup-screenshot-3.png",
        "/assets/projects/matchup-screenshot-4.png",
        "/assets/projects/matchup-screenshot-5.png",
        "/assets/projects/matchup-screenshot-6.png",
        "/assets/projects/matchup-screenshot-7.png",
        "/assets/projects/matchup-screenshot-8.png",
        "/assets/projects/matchup-screenshot-9.png",
        "/assets/projects/matchup-screenshot-10.png",
        "/assets/projects/matchup-screenshot-11.png",
        "/assets/projects/matchup-screenshot-12.png",
        "/assets/projects/matchup-screenshot-13.png",
        "/assets/projects/matchup-screenshot-14.png",
        "/assets/projects/matchup-screenshot-15.png",
        "/assets/projects/matchup-screenshot-16.png",
        "/assets/projects/matchup-screenshot-17.png",
        "/assets/projects/matchup-screenshot-18.png",
        "/assets/projects/matchup-screenshot-19.png",
        "/assets/projects/matchup-screenshot-20.png",
        "/assets/projects/matchup-screenshot-21.png"
      ]
    },
    {
      id: 3,
      title: 'Clubify',
      slug: 'clubify',
      description: 'A platform designed to help university students discover clubs, join events, and manage campus communities.',
      technologies: ["PHP", "MySQL", "JavaScript", "Bootstrap", "HTML", "CSS"],
      is_featured: false,
      is_published: true,
      sort_order: 3,
      type: 'CAMPUS',
      cover_image: '/assets/projects/clubify-main.png',
      problem: 'Student clubs need a shared digital space to publish activities, attract members, organize events, and keep campus communities connected.',
      solution: 'A PHP and MySQL platform that brings club discovery, event management, admin controls, and student community interaction into one campus-focused web application.',
      key_features: [
        "Student club directory with community profiles",
        "Event publishing and participation management",
        "Admin dashboard for clubs, users, and campus activity moderation",
        "Social networking features for university communities"
      ],
      impact: undefined,
      screenshots: [
        "/assets/projects/clubify-screenshot-1.png",
        "/assets/projects/clubify-screenshot-2.png",
        "/assets/projects/clubify-screenshot-3.png",
        "/assets/projects/clubify-screenshot-4.png",
        "/assets/projects/clubify-screenshot-5.png",
        "/assets/projects/clubify-screenshot-6.png",
        "/assets/projects/clubify-screenshot-7.png",
        "/assets/projects/clubify-screenshot-8.png",
        "/assets/projects/clubify-screenshot-9.png",
        "/assets/projects/clubify-screenshot-10.png",
        "/assets/projects/clubify-screenshot-11.png",
        "/assets/projects/clubify-screenshot-12.png",
        "/assets/projects/clubify-screenshot-13.png",
        "/assets/projects/clubify-screenshot-14.png",
        "/assets/projects/clubify-screenshot-15.png",
        "/assets/projects/clubify-screenshot-16.png",
        "/assets/projects/clubify-screenshot-17.png",
        "/assets/projects/clubify-screenshot-18.png",
        "/assets/projects/clubify-screenshot-19.png",
        "/assets/projects/clubify-screenshot-20.png",
        "/assets/projects/clubify-screenshot-21.png",
        "/assets/projects/clubify-screenshot-22.png",
        "/assets/projects/clubify-screenshot-23.png"
      ]
    },
    {
      id: 4,
      title: 'Cafe Nord',
      slug: 'cafe-nord',
      description: 'Site web de réservation de tables avec espace client et back-office admin.',
      is_featured: true,
      is_published: true,
      sort_order: 4,
      type: 'WEB',
      cover_image: '/assets/projects/cafe-nord-main.png',
      problem: 'Besoin d\'un système complet pour gérer les réservations de tables et le suivi de la clientèle pour un café.',
      solution: 'Création d\'un site web full-stack avec espace client pour réserver, et un back-office pour la gestion des utilisateurs et statistiques.',
      key_features: [
        "Réservation de tables",
        "Espace client dédié",
        "Back-office administrateur avec statistiques",
        "Gestion des utilisateurs et messages"
      ],
      screenshots: []
    },
    {
      id: 5,
      title: 'Platform Adventure',
      slug: 'platform-adventure',
      description: 'Jeu de plateforme 2D avec niveaux, score, ennemis et objets bonus.',
      is_featured: false,
      is_published: true,
      sort_order: 5,
      type: 'GAME',
      cover_image: '/assets/projects/platform-adventure-main.png',
      problem: 'Projet académique nécessitant la création d\'un jeu complet.',
      solution: 'Développement sous Unity en C# d\'un jeu avec des mécaniques de saut, collisions, timer, et conditions de victoire.',
      key_features: [
        "Mécaniques de saut et collisions",
        "Gestion du timer, vies et score",
        "Ennemis et objets bonus",
        "Conditions de victoire et Game Over"
      ],
      screenshots: []
    }
];
