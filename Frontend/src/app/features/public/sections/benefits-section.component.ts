import { Component } from '@angular/core';

@Component({
  selector: 'app-benefits-section',
  standalone: true,
  template: `
    <section id="benefits" class="info-section">
      <div class="section-head">
        <div>
          <span class="sec-kicker"><i class="fa-solid fa-star"></i> AVANTAGES</span>
          <h2>Pensée pour la vie campus</h2>
        </div>
      </div>

      <div class="benefits-grid">
        <article class="ce-card feature-tile featured-glow">
          <div class="tile-icon"><i class="fa-solid fa-ticket"></i></div>
          <h3>Billets QR instantanés</h3>
          <p>E-billets générés automatiquement dès votre inscription.</p>
        </article>

        <article class="ce-card feature-tile">
          <div class="tile-icon"><i class="fa-solid fa-hourglass-half"></i></div>
          <h3>Liste d'attente auto</h3>
          <p>Promotion prioritaire dès qu'une place se libère.</p>
        </article>

        <article class="ce-card feature-tile">
          <div class="tile-icon"><i class="fa-solid fa-people-group"></i></div>
          <h3>Gestion des clubs</h3>
          <p>Adhésions, membres et activités au même endroit.</p>
        </article>

        <article class="ce-card feature-tile">
          <div class="tile-icon"><i class="fa-solid fa-building-columns"></i></div>
          <h3>Réservation de salles</h3>
          <p>Amphis, salles et labos sans conflit d'horaire.</p>
        </article>

        <article class="ce-card feature-tile">
          <div class="tile-icon"><i class="fa-solid fa-comments"></i></div>
          <h3>Avis vérifiés</h3>
          <p>Notes et commentaires des participants après chaque séance.</p>
        </article>

        <article class="ce-card feature-tile">
          <div class="tile-icon"><i class="fa-solid fa-brain"></i></div>
          <h3>Prédictions IA</h3>
          <p>Estimation intelligente du taux de remplissage.</p>
        </article>
      </div>
    </section>
  `,
  styles: [
    `
      .info-section { margin-top: 36px; scroll-margin-top: 96px; }
      .section-head { margin-bottom: 18px; }
      .sec-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.08em; color: #c084fc; }
      .section-head h2 { margin: 4px 0 0; font-size: 1.55rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
      .benefits-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
      .feature-tile { padding: 22px; transition: transform 0.18s ease, border-color 0.18s ease; }
      .feature-tile:hover { transform: translateY(-3px); border-color: rgba(168, 85, 247, 0.45); }
      .featured-glow { border-color: rgba(236, 72, 153, 0.48) !important; box-shadow: 0 18px 44px rgba(2, 6, 23, 0.55), 0 0 26px rgba(168, 85, 247, 0.22); }
      .tile-icon { width: 42px; height: 42px; border-radius: 12px; background: var(--ce-gradient-soft); border: 1px solid rgba(168, 85, 247, 0.32); color: #f5d0fe; display: inline-flex; align-items: center; justify-content: center; font-size: 1.1rem; margin-bottom: 12px; }
      .feature-tile h3 { margin: 0 0 6px; font-size: 1.04rem; font-weight: 700; color: #ffffff; }
      .feature-tile p { margin: 0; color: #94a3b8; line-height: 1.5; font-size: 0.88rem; }
      @media (max-width: 900px) { .benefits-grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class BenefitsSectionComponent {}
