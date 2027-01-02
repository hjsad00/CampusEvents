import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';
import { AboutSectionComponent } from '../sections/about-section.component';
import { BenefitsSectionComponent } from '../sections/benefits-section.component';
import { ContactSectionComponent } from '../sections/contact-section.component';
import { FaqSectionComponent } from '../sections/faq-section.component';
import { HowItWorksSectionComponent } from '../sections/how-it-works-section.component';

export type InfoSectionKey = 'about' | 'how-it-works' | 'benefits' | 'faq' | 'contact';

const LABELS: Record<InfoSectionKey, string> = {
  about: 'À propos',
  'how-it-works': 'Fonctionnement',
  benefits: 'Avantages',
  faq: 'FAQ',
  contact: 'Contact',
};

@Component({
  selector: 'app-info-page',
  standalone: true,
  imports: [
    RouterLink,
    AboutSectionComponent,
    HowItWorksSectionComponent,
    BenefitsSectionComponent,
    FaqSectionComponent,
    ContactSectionComponent,
  ],
  template: `
    <div class="page-container info-page">
      <div class="breadcrumb">
        <a routerLink="/">Accueil</a>
        <span>›</span>
        <strong>{{ label() }}</strong>
      </div>

      @switch (section()) {
        @case ('about') {
          <app-about-section [detailed]="true" />
        }
        @case ('how-it-works') {
          <app-how-it-works-section />
        }
        @case ('benefits') {
          <app-benefits-section />
        }
        @case ('faq') {
          <app-faq-section />
        }
        @case ('contact') {
          <app-contact-section />
        }
      }
    </div>
  `,
  styles: [
    `
      .info-page { padding-top: 20px; }
      .breadcrumb { display: flex; align-items: center; gap: 8px; font-size: 0.86rem; color: var(--ce-muted); margin-bottom: 6px; }
      .breadcrumb a { color: #c084fc; text-decoration: none; }
      :host ::ng-deep .info-section { margin-top: 14px; }
    `,
  ],
})
export class InfoPageComponent {
  private readonly route = inject(ActivatedRoute);

  readonly section = toSignal(
    this.route.data.pipe(map((d) => (d['section'] as InfoSectionKey) ?? 'about')),
    { initialValue: 'about' as InfoSectionKey }
  );

  readonly label = computed(() => LABELS[this.section()] ?? 'À propos');
}
