import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmService } from '../../services/confirm.service';
import { animate, style, transition, trigger } from '@angular/animations';

@Component({
  selector: 'app-confirm',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-overlay" *ngIf="confirmService.state() as state" (click)="confirmService.close(false)" [@fadeIn]>
      <div class="modal-card" (click)="$event.stopPropagation()" [@scaleUp]>
        <div class="modal-header">
          <div class="icon-container" [class]="state.options.type || 'danger'">
            <svg *ngIf="(state.options.type || 'danger') === 'danger'" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
            <svg *ngIf="state.options.type === 'warning'" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 12.376zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <h3>{{ state.options.title }}</h3>
        </div>
        <div class="modal-body">
          <p>{{ state.options.message }}</p>
        </div>
        <div class="modal-footer">
          <button class="btn-cancel" (click)="confirmService.close(false)">
            {{ state.options.cancelText || 'Cancel' }}
          </button>
          <button class="btn-confirm" [class]="state.options.type || 'danger'" (click)="confirmService.close(true)">
            {{ state.options.confirmText || 'Delete' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.4);
      backdrop-filter: blur(4px);
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .modal-card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 24px;
      width: 100%;
      max-width: 400px;
      padding: 32px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }

    .modal-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 16px;
      margin-bottom: 16px;
    }

    .icon-container {
      width: 56px;
      height: 56px;
      border-radius: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .icon-container.danger { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
    .icon-container.warning { background: rgba(245, 158, 11, 0.1); color: #f59e0b; }
    .icon-container.info { background: rgba(59, 130, 246, 0.1); color: #3b82f6; }

    .modal-header h3 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .modal-body {
      text-align: center;
      margin-bottom: 32px;
    }

    .modal-body p {
      margin: 0;
      font-size: 15px;
      color: var(--text-secondary);
      line-height: 1.5;
    }

    .modal-footer {
      display: flex;
      gap: 12px;
    }

    .modal-footer button {
      flex: 1;
      padding: 12px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn-cancel {
      background: var(--bg-primary);
      border: 1px solid var(--border-color);
      color: var(--text-primary);
    }

    .btn-cancel:hover {
      background: var(--border-color);
    }

    .btn-confirm {
      border: none;
      color: white;
    }

    .btn-confirm.danger { background: #ef4444; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3); }
    .btn-confirm.danger:hover { background: #dc2626; transform: translateY(-1px); }

    .btn-confirm.warning { background: #f59e0b; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3); }
    .btn-confirm.warning:hover { background: #d97706; transform: translateY(-1px); }
  `],
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('200ms ease-out', style({ opacity: 1 }))
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ opacity: 0 }))
      ])
    ]),
    trigger('scaleUp', [
      transition(':enter', [
        style({ transform: 'scale(0.95)', opacity: 0 }),
        animate('200ms cubic-bezier(0.34, 1.56, 0.64, 1)', style({ transform: 'scale(1)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ transform: 'scale(0.95)', opacity: 0 }))
      ])
    ])
  ]
})
export class ConfirmComponent {
  confirmService = inject(ConfirmService);
}
