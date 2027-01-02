import { Component, Input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

interface GallerySlide {
  src: string;
  alt: string;
  tag: string;
  icon: string;
  title: string;
  caption: string;
}

@Component({
  selector: 'app-about-section',
  standalone: true,
  imports: [RouterLink, MatButtonModule],
  template: `
    <section id="about" class="info-section">
      <!-- ENHANCED ABOUT CARD -->
      <div class="ce-card about-card">
        <div class="about-left">
          <div class="eyebrow-pill">
            <img src="images/campus-logo.png" alt="Logo CampusEvents" class="mini-emblem" />
            <span>À PROPOS DE CAMPUSEVENTS</span>
          </div>

          <h2>
            Toute l'énergie du campus,<br />
            <span class="ce-gradient-text">réunie au même endroit</span>
          </h2>

          <p class="about-lead">
            Un portail universitaire pensé pour connecter étudiants, clubs et campus autour
            d'expériences mémorables.
          </p>

          <div class="feat-grid">
            <div class="feat-chip">
              <span class="feat-ic"><i class="fa-solid fa-shield-halved"></i></span>
              <div>
                <strong>Espace sécurisé</strong>
                <small>Accès vérifié campus</small>
              </div>
            </div>
            <div class="feat-chip">
              <span class="feat-ic"><i class="fa-solid fa-qrcode"></i></span>
              <div>
                <strong>Billets QR</strong>
                <small>Entrée instantanée</small>
              </div>
            </div>
            <div class="feat-chip">
              <span class="feat-ic"><i class="fa-solid fa-people-group"></i></span>
              <div>
                <strong>Clubs étudiants</strong>
                <small>Vie associative active</small>
              </div>
            </div>
            <div class="feat-chip">
              <span class="feat-ic"><i class="fa-solid fa-building-columns"></i></span>
              <div>
                <strong>Salles &amp; Amphis</strong>
                <small>Capacités en direct</small>
              </div>
            </div>
          </div>

          @if (!detailed) {
            <div class="about-actions">
              <a mat-stroked-button class="ce-btn-glass" routerLink="/about">
                <i class="fa-solid fa-arrow-right"></i>
                Explorer la page À propos
              </a>
            </div>
          }
        </div>

        <div class="about-visual">
          <img src="images/about-campus.jpg" alt="Étudiants réunis sur le campus universitaire" />
          <div class="visual-scrim"></div>
          <div class="visual-badge">
            <i class="fa-solid fa-graduation-cap"></i>
            <span>Vie Campus • Expérience Unifiée</span>
          </div>
        </div>
      </div>

      <!-- SMOOTH MANUAL-SWITCHING CAMPUS GALLERY -->
      <div class="gallery-block">
        <div class="gallery-head">
          <div>
            <span class="sec-kicker"><i class="fa-solid fa-images"></i> GALERIE CAMPUS</span>
            <h3>L'ambiance en images</h3>
          </div>
          <div class="gallery-controls">
            <span class="slide-counter">0{{ activeSlide() + 1 }} / 0{{ slides.length }}</span>
            <button
              type="button"
              class="gal-nav-btn"
              aria-label="Image précédente"
              (click)="prevSlide()"
            >
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button
              type="button"
              class="gal-nav-btn"
              aria-label="Image suivante"
              (click)="nextSlide()"
            >
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        </div>

        <div class="ce-card gallery-stage">
          <div class="gallery-viewport">
            <div
              class="gallery-track"
              [style.transform]="'translateX(-' + activeSlide() * 100 + '%)'"
            >
              @for (slide of slides; track slide.src) {
                <figure class="gallery-slide">
                  <img [src]="slide.src" [alt]="slide.alt" />
                  <div class="slide-scrim"></div>
                  <figcaption class="slide-caption">
                    <span class="slide-tag"><i [class]="slide.icon"></i> {{ slide.tag }}</span>
                    <h4>{{ slide.title }}</h4>
                    <p>{{ slide.caption }}</p>
                  </figcaption>
                </figure>
              }
            </div>

            <button
              type="button"
              class="stage-arrow prev"
              aria-label="Diapositive précédente"
              (click)="prevSlide()"
            >
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button
              type="button"
              class="stage-arrow next"
              aria-label="Diapositive suivante"
              (click)="nextSlide()"
            >
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>

          <div class="thumb-strip" role="tablist" aria-label="Sélectionner une photo">
            @for (slide of slides; track slide.src; let i = $index) {
              <button
                type="button"
                class="thumb-btn"
                [class.is-active]="activeSlide() === i"
                (click)="goToSlide(i)"
              >
                <img [src]="slide.src" [alt]="slide.tag" />
                <span class="thumb-meta">
                  <i [class]="slide.icon"></i>
                  <span>{{ slide.tag }}</span>
                </span>
              </button>
            }
          </div>
        </div>
      </div>

      @if (detailed) {
        <!-- CAMPUS PILLARS (ONLY ON /about PAGE) -->
        <div class="detail-block">
          <div class="block-head">
            <span class="sec-kicker"><i class="fa-solid fa-star"></i> L'EXPÉRIENCE CAMPUS</span>
            <h3>Trois piliers essentiels</h3>
          </div>
          <div class="pillars-grid">
            <article class="ce-card info-tile featured-glow">
              <div class="role-top">
                <span class="tile-icon"><i class="fa-solid fa-bolt"></i></span>
                <span class="role-chip">Instantané</span>
              </div>
              <h4>Inscription &amp; QR</h4>
              <p>Réservez en un clic et recevez votre billet numérique.</p>
            </article>
            <article class="ce-card info-tile">
              <div class="role-top">
                <span class="tile-icon"><i class="fa-solid fa-building-columns"></i></span>
                <span class="role-chip">Logistique</span>
              </div>
              <h4>Salles &amp; Capacités</h4>
              <p>Suivi clair des amphis, labos et listes d'attente.</p>
            </article>
            <article class="ce-card info-tile">
              <div class="role-top">
                <span class="tile-icon"><i class="fa-solid fa-shield-halved"></i></span>
                <span class="role-chip">Protégé</span>
              </div>
              <h4>Données sécurisées</h4>
              <p>Accès réservé aux membres vérifiés du campus.</p>
            </article>
          </div>
        </div>

        <!-- COMPACT ROLES -->
        <div class="detail-block">
          <div class="block-head">
            <span class="sec-kicker"><i class="fa-solid fa-users-gear"></i> ESPACES DÉDIÉS</span>
            <h3>Chaque membre trouve sa place</h3>
          </div>
          <div class="pillars-grid">
            <article class="ce-card info-tile">
              <div class="role-top">
                <span class="tile-icon"><i class="fa-solid fa-user-graduate"></i></span>
                <span class="role-chip">Étudiant</span>
              </div>
              <h4>Participer</h4>
              <p>Inscription rapide, e-billets QR et avis en un clic.</p>
            </article>
            <article class="ce-card info-tile">
              <div class="role-top">
                <span class="tile-icon"><i class="fa-solid fa-user-tie"></i></span>
                <span class="role-chip">Responsable Club</span>
              </div>
              <h4>Organiser</h4>
              <p>Publication d'activités, adhésions et salles réservées.</p>
            </article>
            <article class="ce-card info-tile">
              <div class="role-top">
                <span class="tile-icon"><i class="fa-solid fa-user-shield"></i></span>
                <span class="role-chip">Administration</span>
              </div>
              <h4>Superviser</h4>
              <p>Validation des clubs, locaux et prévisions d'affluence.</p>
            </article>
          </div>
        </div>
      }
    </section>
  `,
  styles: [
    `
      .info-section { margin-top: 36px; scroll-margin-top: 96px; }
      .sec-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.08em; color: #c084fc; }
      .about-card {
        position: relative; padding: 28px; display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 26px; align-items: stretch;
        background: radial-gradient(ellipse 65% 80% at 0% 0%, rgba(168, 85, 247, 0.14), transparent 60%), var(--ce-surface);
        border-color: rgba(255, 255, 255, 0.16);
      }
      .about-left { display: flex; flex-direction: column; justify-content: center; }
      .eyebrow-pill {
        display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px 5px 7px;
        border-radius: 999px; background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(192, 132, 252, 0.32);
        font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; color: #e9d5ff;
      }
      .mini-emblem { width: 24px; height: 24px; object-fit: contain; }
      .about-left h2 { margin: 14px 0 10px; font-size: clamp(1.55rem, 2.6vw, 2.05rem); font-weight: 800; color: #ffffff; line-height: 1.15; letter-spacing: -0.02em; }
      .about-lead { margin: 0 0 18px; color: #cbd5e1; line-height: 1.55; font-size: 0.95rem; max-width: 520px; }
      .feat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .feat-chip {
        display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px;
        background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.1);
        transition: border-color 0.18s ease, transform 0.18s ease;
      }
      .feat-chip:hover { border-color: rgba(168, 85, 247, 0.5); transform: translateY(-1px); }
      .feat-ic, .tile-icon {
        width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0;
        background: var(--ce-gradient-soft); border: 1px solid rgba(168, 85, 247, 0.34);
        color: #f5d0fe; display: inline-flex; align-items: center; justify-content: center; font-size: 1rem;
      }
      .feat-chip strong { display: block; font-size: 0.86rem; color: #ffffff; }
      .feat-chip small { display: block; font-size: 0.74rem; color: var(--ce-muted); }
      .about-actions { margin-top: 16px; }
      .about-visual {
        position: relative; border-radius: 16px; overflow: hidden; min-height: 310px;
        border: 1px solid rgba(255, 255, 255, 0.16); background: #0f162a;
        box-shadow: 0 18px 40px rgba(2, 6, 23, 0.55);
      }
      .about-visual img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.4s ease; }
      .about-visual:hover img { transform: scale(1.03); }
      .visual-scrim, .slide-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(12, 16, 29, 0.04) 35%, rgba(12, 16, 29, 0.86) 100%); }
      .visual-badge, .slide-tag {
        display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border-radius: 999px;
        font-size: 0.75rem; font-weight: 700; color: #f8fafc;
        background: rgba(12, 16, 29, 0.78); border: 1px solid rgba(255, 255, 255, 0.18); backdrop-filter: blur(8px);
      }
      .visual-badge { position: absolute; left: 14px; bottom: 14px; z-index: 2; }
      .visual-badge i, .slide-tag i { color: #fb923c; }

      .gallery-block, .detail-block { margin-top: 32px; }
      .gallery-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; margin-bottom: 16px; flex-wrap: wrap; }
      .gallery-head h3, .block-head h3 { margin: 4px 0 0; font-size: 1.45rem; font-weight: 800; color: #ffffff; }
      .gallery-controls { display: flex; align-items: center; gap: 8px; }
      .slide-counter { font-size: 0.82rem; font-weight: 700; color: #cbd5e1; padding: 6px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); }
      .gal-nav-btn {
        width: 36px; height: 36px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.06); color: #f8fafc; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; transition: all 0.16s ease;
      }
      .gal-nav-btn:hover { background: var(--ce-gradient); border-color: transparent; }
      .gallery-stage { padding: 14px; border-color: rgba(255, 255, 255, 0.15); }
      .gallery-viewport { position: relative; border-radius: 16px; overflow: hidden; }
      .gallery-track { display: flex; transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1); will-change: transform; }
      .gallery-slide { position: relative; flex: 0 0 100%; margin: 0; aspect-ratio: 21 / 9; min-height: 260px; }
      .gallery-slide img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .slide-caption { position: absolute; left: 24px; right: 24px; bottom: 20px; z-index: 2; }
      .slide-caption h4 { margin: 8px 0 4px; font-size: clamp(1.2rem, 2.2vw, 1.55rem); font-weight: 800; color: #ffffff; }
      .slide-caption p { margin: 0; color: #e2e8f0; font-size: 0.9rem; }
      .stage-arrow {
        position: absolute; top: 50%; transform: translateY(-50%); z-index: 3; width: 42px; height: 42px;
        border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(12, 16, 29, 0.65); color: #ffffff; cursor: pointer; backdrop-filter: blur(10px);
        display: inline-flex; align-items: center; justify-content: center; transition: all 0.16s ease;
      }
      .stage-arrow:hover { background: var(--ce-gradient); border-color: transparent; }
      .stage-arrow.prev { left: 14px; }
      .stage-arrow.next { right: 14px; }
      .thumb-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
      .thumb-btn {
        position: relative; padding: 0; border-radius: 12px; overflow: hidden; cursor: pointer;
        border: 2px solid transparent; background: #0f162a; aspect-ratio: 16 / 9; opacity: 0.68;
        transition: all 0.2s ease;
      }
      .thumb-btn:hover { opacity: 0.95; }
      .thumb-btn.is-active { opacity: 1; border-color: #c084fc; box-shadow: 0 0 18px rgba(168, 85, 247, 0.42); }
      .thumb-btn img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .thumb-meta {
        position: absolute; inset: auto 0 0 0; padding: 6px 8px;
        background: linear-gradient(180deg, transparent, rgba(10, 14, 25, 0.9));
        display: flex; align-items: center; gap: 6px; font-size: 0.72rem; font-weight: 700; color: #f8fafc;
      }
      .thumb-meta i { color: #fb923c; }

      .block-head { margin-bottom: 16px; }
      .pillars-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
      .info-tile { padding: 22px; transition: transform 0.18s ease, border-color 0.18s ease; }
      .info-tile:hover { transform: translateY(-3px); border-color: rgba(168, 85, 247, 0.5); }
      .info-tile h4 { margin: 0 0 6px; font-size: 1.05rem; font-weight: 700; color: #ffffff; }
      .info-tile p { margin: 0; color: #94a3b8; line-height: 1.55; font-size: 0.88rem; }
      .featured-glow { border-color: rgba(236, 72, 153, 0.48) !important; box-shadow: 0 18px 44px rgba(2, 6, 23, 0.55), 0 0 26px rgba(168, 85, 247, 0.22); }
      .role-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
      .role-chip { font-size: 0.72rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14); color: #e2e8f0; }

      @media (max-width: 960px) { .about-card, .pillars-grid { grid-template-columns: 1fr; } }
      @media (max-width: 680px) { .feat-grid, .thumb-strip { grid-template-columns: 1fr 1fr; } .gallery-slide { aspect-ratio: 16 / 10; } }
    `,
  ],
})
export class AboutSectionComponent {
  @Input() detailed = false;

  readonly activeSlide = signal(0);

  readonly slides: GallerySlide[] = [
    {
      src: 'images/vibe-festival.jpg',
      alt: 'Concert étudiant en plein air sur le campus',
      tag: 'Festivals',
      icon: 'fa-solid fa-music',
      title: 'Soirées & Concerts Campus',
      caption: 'Concerts en plein air et grands rassemblements étudiants.',
    },
    {
      src: 'images/vibe-hackathon.jpg',
      alt: 'Hackathon et laboratoire technologique étudiant',
      tag: 'Hackathons',
      icon: 'fa-solid fa-laptop-code',
      title: 'Innovation & Tech Nights',
      caption: 'Défis collaboratifs, prototypage et ateliers nocturnes.',
    },
    {
      src: 'images/vibe-clubs.jpg',
      alt: 'Forum des associations et clubs étudiants',
      tag: 'Clubs',
      icon: 'fa-solid fa-people-group',
      title: 'Forums & Associations',
      caption: 'Rencontres associatives, expositions et projets créatifs.',
    },
    {
      src: 'images/vibe-sports.jpg',
      alt: 'Tournoi universitaire de basketball en salle',
      tag: 'Tournois',
      icon: 'fa-solid fa-trophy',
      title: 'Compétitions & Sport',
      caption: 'Tournois inter-campus et soirées en arène.',
    },
  ];

  goToSlide(index: number): void {
    const len = this.slides.length;
    this.activeSlide.set(((index % len) + len) % len);
  }

  prevSlide(): void {
    this.goToSlide(this.activeSlide() - 1);
  }

  nextSlide(): void {
    this.goToSlide(this.activeSlide() + 1);
  }
}
