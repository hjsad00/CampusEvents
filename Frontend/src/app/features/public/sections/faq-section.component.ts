import { Component, signal } from '@angular/core';

interface FaqItem {
  question: string;
  answer: string;
  icon: string;
}

@Component({
  selector: 'app-faq-section',
  standalone: true,
  template: `
    <section id="faq" class="info-section">
      <div class="section-head">
        <div>
          <span class="sec-kicker"><i class="fa-solid fa-circle-question"></i> FAQ</span>
          <h2>Questions fréquentes</h2>
        </div>
      </div>

      <div class="faq-list">
        @for (item of faqItems; track item.question; let idx = $index) {
          <article class="ce-card faq-item" [class.faq-open]="openFaq() === idx">
            <button
              type="button"
              class="faq-trigger"
              [attr.aria-expanded]="openFaq() === idx"
              (click)="toggleFaq(idx)"
            >
              <span class="faq-q">
                <i [class]="item.icon"></i>
                <span>{{ item.question }}</span>
              </span>
              <i
                class="fa-solid faq-chevron"
                [class.fa-minus]="openFaq() === idx"
                [class.fa-plus]="openFaq() !== idx"
              ></i>
            </button>
            @if (openFaq() === idx) {
              <div class="faq-answer">{{ item.answer }}</div>
            }
          </article>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .info-section { margin-top: 36px; scroll-margin-top: 96px; }
      .section-head { margin-bottom: 18px; }
      .sec-kicker { display: inline-flex; align-items: center; gap: 6px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.08em; color: #c084fc; }
      .section-head h2 { margin: 4px 0 0; font-size: 1.55rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
      .faq-list { display: flex; flex-direction: column; gap: 10px; }
      .faq-item { overflow: hidden; transition: border-color 0.18s ease; }
      .faq-open { border-color: rgba(168, 85, 247, 0.55); box-shadow: 0 12px 32px rgba(168, 85, 247, 0.16); }
      .faq-trigger { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 16px 20px; background: transparent; border: none; color: #ffffff; font-family: inherit; font-size: 0.96rem; font-weight: 600; text-align: left; cursor: pointer; }
      .faq-q { display: inline-flex; align-items: center; gap: 12px; }
      .faq-q i { color: #c084fc; width: 18px; text-align: center; }
      .faq-chevron { color: #fb923c; font-size: 0.9rem; }
      .faq-answer { padding: 0 20px 16px 50px; color: #cbd5e1; font-size: 0.88rem; line-height: 1.55; }
    `,
  ],
})
export class FaqSectionComponent {
  readonly openFaq = signal<number | null>(0);

  readonly faqItems: FaqItem[] = [
    {
      question: 'Pourquoi se connecter pour consulter les données en direct ?',
      answer: 'Les données du campus sont protégées et réservées aux membres authentifiés.',
      icon: 'fa-solid fa-lock',
    },
    {
      question: 'Comment créer un compte étudiant ?',
      answer: 'Cliquez sur « Rejoindre » dans la barre supérieure pour activer votre accès en 1 minute.',
      icon: 'fa-solid fa-user-plus',
    },
    {
      question: 'L’inscription aux événements est-elle payante ?',
      answer: 'Non, la majorité des activités étudiantes et billets QR sont gratuits pour les étudiants inscrits.',
      icon: 'fa-solid fa-ticket',
    },
    {
      question: 'Comment obtenir et utiliser mon billet QR ?',
      answer: "Dès confirmation, votre billet apparaît dans « Billets » et se scanne simplement à l'entrée.",
      icon: 'fa-solid fa-qrcode',
    },
    {
      question: 'Que se passe-t-il si une séance affiche complet ?',
      answer: "Vous rejoignez la file d'attente et êtes promu automatiquement dès qu'une place se libère.",
      icon: 'fa-solid fa-hourglass-half',
    },
    {
      question: 'Puis-je annuler ma participation si j’ai un empêchement ?',
      answer: 'Oui, annulez à tout moment depuis « Inscriptions » pour libérer votre place automatiquement.',
      icon: 'fa-solid fa-calendar-xmark',
    },
    {
      question: 'Comment adhérer à un club ou en gérer un ?',
      answer: 'Depuis l’espace Clubs après connexion, adhérez en 1 clic ou utilisez l’Espace Club si vous êtes responsable.',
      icon: 'fa-solid fa-people-group',
    },
    {
      question: 'Puis-je laisser un avis après un événement ?',
      answer: 'Oui, attribuez une note sur 5 et publiez un commentaire vérifié sur la page de la séance.',
      icon: 'fa-solid fa-star',
    },
  ];

  toggleFaq(index: number): void {
    this.openFaq.update((current) => (current === index ? null : index));
  }
}
