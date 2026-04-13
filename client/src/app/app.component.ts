import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';
import { GlobalService } from './services/global.service';
import { SettingsService } from './services/settings.service';
import { ToastComponent } from './components/toast/toast.component';
import { ConfirmComponent } from './components/confirm/confirm.component';
import { distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, ToastComponent, ConfirmComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'backend-crm';
  private global = inject(GlobalService);
  private settingsService = inject(SettingsService);
  dynamicMenus: any[] = [];
  private isDataLoaded = false;
  private isMenusLoading = false;

  constructor(private authService: AuthService, private router: Router) {
    this.global.setBaseUrl('http://localhost:3000');

    // React to auth changes (only when state strictly transitions)
    this.authService.auth$.pipe(
      distinctUntilChanged()
    ).subscribe(isAuth => {
      console.log('Auth state changed:', isAuth);
      if (isAuth) {
        if (this.isDataLoaded) return;
        this.isDataLoaded = true;

        // Initialize settings (Profile/Tenant API) only when authenticated
        this.settingsService.init();
        // Load menus (Hierarchy API)
        this.loadDynamicMenus();
      } else {
        this.isDataLoaded = false;
        this.dynamicMenus = [];
      }
    });
  }

  loadDynamicMenus() {
    if (this.isMenusLoading) return;
    if (this.isAuthenticated()) {
      this.isMenusLoading = true;
      this.global.get<any>('/api/v1/menus/hierarchy').subscribe({
        next: (response) => {
          this.isMenusLoading = false;
          if (response.success) {
            this.dynamicMenus = this.filterMenus(response.data);
          }
        },
        error: (err) => {
          this.isMenusLoading = false;
          console.error('Load dynamic menus error:', err);
        }
      });
    }
  }

  private filterMenus(menus: any[]): any[] {
    return menus
      .filter((m: any) => m.isActive)
      .map((m: any) => {
        const resource = this.getResourceFromRoute(m.route);
        // If it's a parent menu with children
        if (m.children && m.children.length > 0) {
          const filteredChildren = this.filterMenus(m.children);
          return { ...m, children: filteredChildren };
        }

        // If it's a leaf node, check permission
        if (resource && !this.authService.hasAnyPermission(resource)) {
          return null;
        }
        return m;
      })
      .filter((m: any) => {
        if (!m) return false;
        // If it's a parent and now has no visible children, hide it (optional, but good)
        if (m.children && m.children.length === 0 && !m.route) return false;
        return true;
      });
  }

  private getResourceFromRoute(route: string): string | null {
    if (!route) return null;
    const cleanRoute = route.replace(/^\//, '');
    if (cleanRoute.startsWith('dashboard')) return 'dashboard';
    if (cleanRoute.startsWith('tenants')) return 'tenants';
    if (cleanRoute.startsWith('users')) return 'users';
    if (cleanRoute.startsWith('backend-roles')) return 'backend_roles';
    if (cleanRoute.startsWith('roles')) return 'roles';
    if (cleanRoute.startsWith('plan')) return 'plans';
    if (cleanRoute.startsWith('llm')) return 'llm';
    if (cleanRoute.startsWith('menu')) return 'menu';
    if (cleanRoute.startsWith('client-menu')) return 'client_menu';
    if (cleanRoute.startsWith('company')) return 'company';
    if (cleanRoute.startsWith('client')) return 'client';
    if (cleanRoute.startsWith('payment-gateway')) return 'payment_gateway';
    if (cleanRoute.startsWith('email-templates')) return 'email_templates';
    if (cleanRoute.startsWith('email-logs')) return 'email_logs';
    if (cleanRoute.startsWith('user-settings')) return 'user_settings';
    if (cleanRoute.startsWith('change-password')) return 'change_password';
    if (cleanRoute.startsWith('integrations')) return 'integrations';
    return null;
  }

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  isLoginPage(): boolean {
    return this.router.url === '/login';
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
