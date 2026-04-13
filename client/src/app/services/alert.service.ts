import { Injectable, signal } from '@angular/core';

export type AlertType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
    id: number;
    type: AlertType;
    message: string;
    duration?: number;
}

@Injectable({
    providedIn: 'root'
})
export class AlertService {
    private toastsSignal = signal<Toast[]>([]);
    toasts = this.toastsSignal.asReadonly();
    private nextId = 0;

    success(message: string, duration: number = 5000) {
        this.addToast('success', message, duration);
    }

    error(message: string, duration: number = 5000) {
        this.addToast('error', message, duration);
    }

    info(message: string, duration: number = 5000) {
        this.addToast('info', message, duration);
    }

    warning(message: string, duration: number = 5000) {
        this.addToast('warning', message, duration);
    }

    private addToast(type: AlertType, message: string, duration: number) {
        const id = this.nextId++;
        const toast: Toast = { id, type, message, duration };

        this.toastsSignal.update(toasts => [...toasts, toast]);

        if (duration > 0) {
            setTimeout(() => {
                this.removeToast(id);
            }, duration);
        }
    }

    removeToast(id: number) {
        this.toastsSignal.update(toasts => toasts.filter(t => t.id !== id));
    }
}
