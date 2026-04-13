import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
}

@Injectable({
    providedIn: 'root'
})
export class ConfirmService {
    private stateSignal = signal<{ options: ConfirmOptions; resolve: (value: boolean) => void } | null>(null);
    state = this.stateSignal.asReadonly();

    confirm(options: ConfirmOptions): Promise<boolean> {
        return new Promise((resolve) => {
            this.stateSignal.set({ options, resolve });
        });
    }

    close(result: boolean) {
        const currentState = this.stateSignal();
        if (currentState) {
            currentState.resolve(result);
            this.stateSignal.set(null);
        }
    }
}
