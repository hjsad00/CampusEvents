import { Component } from '@angular/core';

interface StepItem {
  num: string;
  icon: string;
  watermarkIcon: string;
  title: string;
  description: string;
  highlighted?: boolean;
}

@Component({
  selector: 'app-how-it-works-section',
  standalone: true,
  template: `
    <section id="how-it-works" class="info-section">
      <div class="section-head">
        <div>
          <span class="sec-kicker"><i class="fa-solid fa-list-check"></i> COMMENT ÇA MARCHE</span>
          <h2>4 étapes simples</h2>
        </div>
      </div>

      <div class="circuit-board">
        <svg class="circuit-svg" viewBox="0 0 1200 340" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="ceFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#a855f7" />
              <stop offset="50%" stop-color="#60a5fa" />
              <stop offset="100%" stop-color="#c084fc" />
            </linearGradient>
          </defs>

          <!-- Connector 01 bottom -> 02 top -->
          <path
            d="M 155 304 C 155 332, 265 332, 265 270 L 265 65 C 265 18, 430 18, 430 46"
            fill="none"
            stroke="url(#ceFlowGrad)"
            stroke-width="1.8"
            stroke-dasharray="5 5"
            opacity="0.72"
          />
          <polygon points="430,50 425,39 435,39" fill="#818cf8" opacity="0.9" />
          <rect x="200" y="315" width="46" height="14" rx="7" fill="#171e35" stroke="rgba(168,85,247,0.45)" />
          <circle cx="213" cy="322" r="2.2" fill="#c084fc" />
          <circle cx="223" cy="322" r="2.2" fill="#93c5fd" />
          <circle cx="233" cy="322" r="2.2" fill="#64748b" />

          <rect x="315" y="16" width="46" height="14" rx="7" fill="#171e35" stroke="rgba(96,165,250,0.45)" />
          <circle cx="328" cy="23" r="2.2" fill="#93c5fd" />
          <circle cx="338" cy="23" r="2.2" fill="#c084fc" />
          <circle cx="348" cy="23" r="2.2" fill="#64748b" />

          <!-- Connector 02 middle -> 03 middle -->
          <line
            x1="572"
            y1="172"
            x2="626"
            y2="172"
            stroke="url(#ceFlowGrad)"
            stroke-width="1.8"
            stroke-dasharray="4 4"
            opacity="0.75"
          />
          <circle cx="598" cy="172" r="3" fill="#a855f7" />
          <polygon points="626,172 616,167 616,177" fill="#a855f7" opacity="0.9" />

          <!-- Connector 03 bottom -> 04 top -->
          <path
            d="M 760 304 C 760 332, 875 332, 875 270 L 875 65 C 875 18, 1035 18, 1035 46"
            fill="none"
            stroke="url(#ceFlowGrad)"
            stroke-width="1.8"
            stroke-dasharray="5 5"
            opacity="0.78"
          />
          <polygon points="1035,50 1030,39 1040,39" fill="#c084fc" opacity="0.95" />
          <rect x="802" y="315" width="46" height="14" rx="7" fill="#171e35" stroke="rgba(96,165,250,0.45)" />
          <circle cx="815" cy="322" r="2.2" fill="#93c5fd" />
          <circle cx="825" cy="322" r="2.2" fill="#c084fc" />
          <circle cx="835" cy="322" r="2.2" fill="#64748b" />

          <rect x="920" y="16" width="46" height="14" rx="7" fill="#171e35" stroke="rgba(168,85,247,0.5)" />
          <circle cx="933" cy="23" r="2.2" fill="#f472b6" />
          <circle cx="943" cy="23" r="2.2" fill="#c084fc" />
          <circle cx="953" cy="23" r="2.2" fill="#93c5fd" />
        </svg>

        <div class="steps-grid">
          @for (step of steps; track step.num) {
            <article class="circuit-card" [class.is-highlighted]="step.highlighted">
              <div class="card-head">
                <span class="step-badge">{{ step.num }}</span>
                <span class="wm-icon" aria-hidden="true"><i [class]="step.watermarkIcon"></i></span>
              </div>

              <div class="neon-icon-frame">
                <div class="neon-icon-inner">
                  <i [class]="step.icon"></i>
                </div>
              </div>

              <h3>{{ step.title }}</h3>
              <p>{{ step.description }}</p>
            </article>
          }
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .info-section { margin-top: 36px; scroll-margin-top: 96px; }
      .section-head { margin-bottom: 18px; }
      .sec-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.08em; color: #c084fc; }
      .section-head h2 { margin: 4px 0 0; font-size: 1.55rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
      .circuit-board {
        position: relative; padding: 34px 24px; border-radius: 22px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background-color: rgba(11, 15, 29, 0.85);
        background-image: linear-gradient(rgba(148, 163, 184, 0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(148, 163, 184, 0.05) 1px, transparent 1px);
        background-size: 28px 28px; overflow: hidden;
      }
      .circuit-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
      .steps-grid { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 22px; }
      .circuit-card {
        display: flex; flex-direction: column; padding: 20px; border-radius: 18px;
        background: linear-gradient(180deg, rgba(25, 31, 52, 0.88) 0%, rgba(17, 22, 39, 0.94) 100%);
        border: 1px solid rgba(255, 255, 255, 0.14); backdrop-filter: blur(16px);
        box-shadow: 0 18px 36px rgba(2, 6, 23, 0.55); transition: transform 0.2s ease, border-color 0.2s ease;
      }
      .circuit-card:hover { transform: translateY(-4px); border-color: rgba(168, 85, 247, 0.65); }
      .circuit-card.is-highlighted {
        border-color: rgba(168, 85, 247, 0.72);
        box-shadow: 0 18px 42px rgba(2, 6, 23, 0.6), 0 0 32px rgba(168, 85, 247, 0.28), inset 0 0 24px rgba(168, 85, 247, 0.08);
      }
      .card-head { display: flex; justify-content: space-between; align-items: center; }
      .step-badge {
        display: inline-flex; align-items: center; justify-content: center; min-width: 34px; height: 26px; padding: 0 9px;
        border-radius: 8px; font-size: 0.8rem; font-weight: 700; color: #f3e8ff;
        background: rgba(168, 85, 247, 0.22); border: 1px solid rgba(192, 132, 252, 0.55);
        box-shadow: 0 0 14px rgba(168, 85, 247, 0.42);
      }
      .wm-icon { color: rgba(148, 163, 184, 0.34); font-size: 0.95rem; }
      .neon-icon-frame {
        margin: 16px auto 18px; width: 68px; height: 68px; padding: 4px; border-radius: 18px;
        background: linear-gradient(135deg, rgba(192, 132, 252, 0.48), rgba(96, 165, 250, 0.32));
        box-shadow: 0 0 24px rgba(168, 85, 247, 0.3);
      }
      .neon-icon-inner {
        width: 100%; height: 100%; border-radius: 14px; background: rgba(15, 20, 38, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.16); display: flex; align-items: center; justify-content: center;
        font-size: 1.4rem; color: #e9d5ff; text-shadow: 0 0 14px rgba(168, 85, 247, 0.75);
      }
      .circuit-card h3 { margin: 0 0 6px; font-size: 1.04rem; font-weight: 700; color: #ffffff; }
      .circuit-card p { margin: 0; color: #94a3b8; font-size: 0.85rem; line-height: 1.5; }
      @media (max-width: 1080px) {
        .circuit-svg { display: none; }
        .circuit-board { padding: 20px; }
        .steps-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 640px) { .steps-grid { grid-template-columns: 1fr; } }
    `,
  ],
})
export class HowItWorksSectionComponent {
  readonly steps: StepItem[] = [
    {
      num: '01',
      icon: 'fa-solid fa-user-shield',
      watermarkIcon: 'fa-solid fa-bars-staggered',
      title: 'Connectez-vous',
      description: 'Accédez à votre espace membre en quelques secondes.',
    },
    {
      num: '02',
      icon: 'fa-regular fa-compass',
      watermarkIcon: 'fa-solid fa-diagram-project',
      title: 'Explorez le campus',
      description: 'Parcourez activités, clubs et places en direct.',
    },
    {
      num: '03',
      icon: 'fa-solid fa-bolt',
      watermarkIcon: 'fa-solid fa-bolt',
      title: 'Réservez en 1 clic',
      description: 'Confirmez votre place ou la file d’attente auto.',
    },
    {
      num: '04',
      icon: 'fa-solid fa-qrcode',
      watermarkIcon: 'fa-solid fa-qrcode',
      title: 'Scannez votre QR',
      description: 'Présentez votre billet à l’entrée et notez la séance.',
      highlighted: true,
    },
  ];
}
