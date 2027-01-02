import { Injectable, computed, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { environment } from '../../../environments/environment';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  numericStudentId: number;
  roles: string[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private keycloak: Keycloak | null = null;

  readonly isReady = signal(false);
  readonly isAuthenticated = signal(false);
  readonly keycloakAvailable = signal(true);
  readonly keycloakError = signal<string | null>(null);
  readonly currentUser = signal<AuthUser | null>(null);

  readonly isAdmin = computed(() => this.hasRole('admin'));
  readonly isClubManager = computed(() => this.hasAnyRole(['club_manager', 'manager', 'admin']));
  readonly displayName = computed(() => {
    const user = this.currentUser();
    return user?.fullName || user?.username || 'Invité';
  });

  async init(): Promise<void> {
    try {
      this.keycloak = new Keycloak({
        url: environment.keycloak.url,
        realm: environment.keycloak.realm,
        clientId: environment.keycloak.clientId,
      });

      this.keycloak.onTokenExpired = () => {
        void this.refreshToken();
      };

      const authenticated = await this.keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        checkLoginIframe: false,
      });

      this.isAuthenticated.set(authenticated);
      this.keycloakAvailable.set(true);
      this.keycloakError.set(null);

      if (authenticated) {
        this.syncUserFromToken();
      }
    } catch (err) {
      this.keycloakAvailable.set(false);
      this.keycloakError.set(
        err instanceof Error
          ? err.message
          : 'Impossible d’initialiser Keycloak (vérifiez le client public dans Keycloak).'
      );
      this.isAuthenticated.set(false);
      this.currentUser.set(null);
    } finally {
      this.isReady.set(true);
    }
  }

  async login(redirectPath?: string): Promise<void> {
    if (!this.keycloak) {
      await this.init();
    }
    if (!this.keycloak) {
      return;
    }
    const redirectUri = redirectPath
      ? `${window.location.origin}${redirectPath.startsWith('/') ? '' : '/'}${redirectPath}`
      : window.location.origin;

    await this.keycloak.login({ redirectUri });
  }

  async register(redirectPath?: string): Promise<void> {
    if (!this.keycloak) {
      await this.init();
    }
    if (!this.keycloak) {
      return;
    }
    const redirectUri = redirectPath
      ? `${window.location.origin}${redirectPath.startsWith('/') ? '' : '/'}${redirectPath}`
      : window.location.origin;

    await this.keycloak.register({ redirectUri });
  }

  async logout(): Promise<void> {
    this.isAuthenticated.set(false);
    this.currentUser.set(null);
    if (this.keycloak) {
      await this.keycloak.logout({ redirectUri: window.location.origin });
    }
  }

  async getValidToken(): Promise<string | null> {
    if (!this.keycloak || !this.keycloak.authenticated) {
      return null;
    }
    try {
      await this.keycloak.updateToken(30);
      this.syncUserFromToken();
      return this.keycloak.token ?? null;
    } catch {
      this.isAuthenticated.set(false);
      this.currentUser.set(null);
      return null;
    }
  }

  private async refreshToken(): Promise<void> {
    await this.getValidToken();
  }

  hasRole(role: string): boolean {
    const target = role.toLowerCase();
    const user = this.currentUser();
    return !!user?.roles.some((r) => r.toLowerCase() === target);
  }

  hasAnyRole(roles: string[]): boolean {
    return roles.some((r) => this.hasRole(r));
  }

  private syncUserFromToken(): void {
    const parsed = this.keycloak?.tokenParsed as Record<string, unknown> | undefined;
    if (!parsed) {
      this.currentUser.set(null);
      return;
    }

    const realmAccess = parsed['realm_access'] as { roles?: string[] } | undefined;
    const resourceAccess = parsed['resource_access'] as Record<string, { roles?: string[] }> | undefined;

    const rolesSet = new Set<string>(realmAccess?.roles ?? []);
    if (resourceAccess) {
      for (const clientEntry of Object.values(resourceAccess)) {
        for (const r of clientEntry?.roles ?? []) {
          rolesSet.add(r);
        }
      }
    }

    const username = String(parsed['preferred_username'] ?? parsed['sub'] ?? 'etudiant');
    const firstName = String(parsed['given_name'] ?? '');
    const lastName = String(parsed['family_name'] ?? '');
    const fullName =
      String(parsed['name'] ?? '').trim() ||
      `${firstName} ${lastName}`.trim() ||
      username;
    const email = String(parsed['email'] ?? '');
    const id = String(parsed['preferred_username'] ?? parsed['sub'] ?? username);

    this.currentUser.set({
      id,
      username,
      fullName,
      email,
      numericStudentId: this.computeNumericId(username),
      roles: Array.from(rolesSet),
    });
  }

  /**
   * feedback-service attend un Long (@NotNull Long studentId).
   * On dérive un entier positif stable depuis l'identifiant utilisateur Keycloak.
   */
  private computeNumericId(seed: string): number {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 1000000;
    }
    return Math.abs(hash) + 1;
  }
}
