import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { GlobalService } from '../../services/global.service';

interface RevenueMonth {
  month: string;
  value: number;
  deltaVsPrev: number;
}

interface DashboardStat {
  label: string;
  value: string;
  change: string;
  trend: 'up' | 'down';
  color: string;
  icon: string;
  sublabel?: string;
  /** Drill-down to /tenants with optional ?status= */
  tenantDrillFilter?: 'all' | 'active' | 'inactive';
}

interface RecentActivity {
  title: string;
  time: string;
  color: string;
  actorName: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  statistics: DashboardStat[] = [];
  revenueData: RevenueMonth[] = [];
  maxRevenue = 1;
  recentActivities: RecentActivity[] = [];
  loading = true;
  loadError: string | null = null;

  quickActions: {
    label: string;
    icon: string;
    color: string;
    route: string;
  }[] = [
    { label: 'Add Client', icon: 'user-add', color: 'indigo', route: '/client' },
    { label: 'Add Company', icon: 'building-add', color: 'blue', route: '/company' },
    { label: 'Generate Report', icon: 'document', color: 'green', route: '/email-logs' },
    { label: 'View Analytics', icon: 'chart', color: 'purple', route: '/plan' }
  ];

  recentClients: any[] = [];

  private global = inject(GlobalService);
  private router = inject(Router);

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loading = true;
    this.loadError = null;
    this.global.get<any>('/api/v1/dashboard/statistics').subscribe({
      next: (response) => {
        if (response.success) {
          const data = response.data;
          this.statistics = data.statistics || [];
          this.recentActivities = data.recentActivities || [];
          this.recentClients = data.recentTenants || [];
          this.revenueData = data.revenueByMonth || [];
          const vals = this.revenueData.map((d) => d.value);
          this.maxRevenue = Math.max(1, ...vals, 0);
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading dashboard data:', err);
        this.loadError = 'Could not load dashboard data.';
        this.loading = false;
      }
    });
  }

  /** Tooltip text for bar chart (plan currency totals, typically INR) */
  formatRevenueTooltip(v: number): string {
    if (v >= 100000) {
      return `₹${(v / 100000).toFixed(2)}L`;
    }
    if (v >= 1000) {
      return `₹${(v / 1000).toFixed(1)}K`;
    }
    return `₹${v.toFixed(0)}`;
  }

  statIconWrapClass(color: string): string {
    const map: Record<string, string> = {
      indigo: 'stat-icon-wrap stat-icon-wrap-indigo',
      blue: 'stat-icon-wrap stat-icon-wrap-blue',
      green: 'stat-icon-wrap stat-icon-wrap-green',
      purple: 'stat-icon-wrap stat-icon-wrap-purple',
      slate: 'stat-icon-wrap stat-icon-wrap-slate',
      amber: 'stat-icon-wrap stat-icon-wrap-amber'
    };
    return map[color] || 'stat-icon-wrap stat-icon-wrap-gray';
  }

  statIconSvgClass(color: string): string {
    const map: Record<string, string> = {
      indigo: 'stat-icon-svg stat-icon-svg-indigo',
      blue: 'stat-icon-svg stat-icon-svg-blue',
      green: 'stat-icon-svg stat-icon-svg-green',
      purple: 'stat-icon-svg stat-icon-svg-purple',
      slate: 'stat-icon-svg stat-icon-svg-slate',
      amber: 'stat-icon-svg stat-icon-svg-amber'
    };
    return map[color] || 'stat-icon-svg stat-icon-svg-gray';
  }

  activityDotOuterClass(color: string): string {
    if (color === 'green') {
      return 'activity-dot-outer activity-dot-outer-green';
    }
    return 'activity-dot-outer activity-dot-outer-blue';
  }

  activityDotInnerClass(color: string): string {
    if (color === 'green') {
      return 'activity-dot-inner activity-dot-inner-green';
    }
    return 'activity-dot-inner activity-dot-inner-blue';
  }

  quickActionWrapClass(color: string): string {
    const map: Record<string, string> = {
      indigo: 'qa-icon-wrap qa-indigo',
      blue: 'qa-icon-wrap qa-blue',
      green: 'qa-icon-wrap qa-green',
      purple: 'qa-icon-wrap qa-purple'
    };
    return map[color] || 'qa-icon-wrap qa-gray';
  }

  quickActionSvgClass(color: string): string {
    const map: Record<string, string> = {
      indigo: 'qa-icon-svg qa-svg-indigo',
      blue: 'qa-icon-svg qa-svg-blue',
      green: 'qa-icon-svg qa-svg-green',
      purple: 'qa-icon-svg qa-svg-purple'
    };
    return map[color] || 'qa-icon-svg qa-svg-gray';
  }

  goQuickAction(route: string): void {
    void this.router.navigateByUrl(route);
  }

  drillToTenants(stat: DashboardStat): void {
    const f = stat.tenantDrillFilter;
    if (!f) {
      return;
    }
    if (f === 'all') {
      void this.router.navigate(['/tenants']);
      return;
    }
    void this.router.navigate(['/tenants'], { queryParams: { status: f } });
  }

  openRecentClient(client: { id?: string }): void {
    if (client?.id) {
      void this.router.navigate(['/tenants'], { queryParams: { open: client.id } });
    } else {
      void this.router.navigateByUrl('/tenants');
    }
  }
}
