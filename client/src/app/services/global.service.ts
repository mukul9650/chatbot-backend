import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { AlertService } from './alert.service';
import { ConfirmService } from './confirm.service';

@Injectable({
    providedIn: 'root'
})
export class GlobalService {
    private baseUrl: string = 'http://localhost:3000';
    private alertService = inject(AlertService);
    private confirmService = inject(ConfirmService);

    constructor(private http: HttpClient) { }

    /**
     * Set the base URL for API requests
     * @param url The base URL string
     */
    setBaseUrl(url: string): void {
        this.baseUrl = url;
    }

    /**
     * Generic GET request
     * @param url Endpoint URL
     * @param options Http options (headers, params, etc.)
     */
    get<T>(url: string, options?: {
        headers?: HttpHeaders | { [header: string]: string | string[] };
        params?: HttpParams | { [param: string]: string | number | boolean | ReadonlyArray<string | number | boolean> };
    }): Observable<T> {
        return this.http.get<T>(`${this.baseUrl}${url}`, options);
    }

    /**
     * Generic POST request
     * @param url Endpoint URL
     * @param body Request body
     * @param options Http options
     */
    post<T>(url: string, body: any | null, options?: {
        headers?: HttpHeaders | { [header: string]: string | string[] };
        params?: HttpParams | { [param: string]: string | number | boolean | ReadonlyArray<string | number | boolean> };
    }): Observable<T> {
        return this.http.post<T>(`${this.baseUrl}${url}`, body, options);
    }

    /**
     * Generic PUT request
     * @param url Endpoint URL
     * @param body Request body
     * @param options Http options
     */
    put<T>(url: string, body: any | null, options?: {
        headers?: HttpHeaders | { [header: string]: string | string[] };
        params?: HttpParams | { [param: string]: string | number | boolean | ReadonlyArray<string | number | boolean> };
    }): Observable<T> {
        return this.http.put<T>(`${this.baseUrl}${url}`, body, options);
    }

    /**
     * Generic PATCH request
     */
    patch<T>(url: string, body: any | null, options?: {
        headers?: HttpHeaders | { [header: string]: string | string[] };
        params?: HttpParams | { [param: string]: string | number | boolean | ReadonlyArray<string | number | boolean> };
    }): Observable<T> {
        return this.http.patch<T>(`${this.baseUrl}${url}`, body, options);
    }

    /**
     * Generic DELETE request
     * @param url Endpoint URL
     * @param options Http options
     */
    delete<T>(url: string, options?: {
        headers?: HttpHeaders | { [header: string]: string | string[] };
        params?: HttpParams | { [param: string]: string | number | boolean | ReadonlyArray<string | number | boolean> };
    }): Observable<T> {
        return this.http.delete<T>(`${this.baseUrl}${url}`, options);
    }

    // Alert helpers
    success(message: string) { this.alertService.success(message); }
    error(message: string) { this.alertService.error(message); }
    info(message: string) { this.alertService.info(message); }
    warning(message: string) { this.alertService.warning(message); }

    /**
     * Extract error message from backend response
     * @param err The error object from a failed request or a response with success: false
     */
    extractError(err: any): string {
        console.log('Extracting error from:', err);

        // Handle HttpErrorResponse (standard Angular error object)
        if (err.error) {
            if (typeof err.error === 'string') return err.error;
            if (err.error.error) return err.error.error;
            if (err.error.message) return err.error.message;
        }

        // Handle direct response object (e.g. from service logic)
        if (err.error && typeof err.error === 'string') return err.error;
        if (err.message) return err.message;

        return 'An unexpected error occurred. Please try again.';
    }

    // Common Delete
    async confirmDelete(url: string, message: string = 'Are you sure you want to delete this item?'): Promise<boolean> {
        const confirmed = await this.confirmService.confirm({
            title: 'Confirm Deletion',
            message: message,
            confirmText: 'Delete',
            type: 'danger'
        });

        if (!confirmed) {
            return false;
        }

        try {
            const response: any = await firstValueFrom(this.delete<any>(url));
            if (response?.success) {
                this.success(response.message || 'Deleted successfully');
            } else {
                this.error(response?.message || 'Failed to delete');
            }
            return true;
        } catch (err) {
            console.error('Delete error:', err);
            this.error(this.extractError(err));
            return false;
        }
    }
}
