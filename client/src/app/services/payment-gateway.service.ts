import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PaymentGateway {
    id: string;
    name: string;
    slug: string;
    config: any;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

@Injectable({
    providedIn: 'root'
})
export class PaymentGatewayService {
    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:3000/api/v1/payment-gateways';

    getGateways(page: number = 1, limit: number = 10): Observable<any> {
        return this.http.get<any>(`${this.API_URL}?page=${page}&limit=${limit}`);
    }

    getGatewayById(id: string): Observable<any> {
        return this.http.get<any>(`${this.API_URL}/${id}`);
    }

    createGateway(data: any): Observable<any> {
        return this.http.post<any>(this.API_URL, data);
    }

    updateGateway(id: string, data: any): Observable<any> {
        return this.http.put<any>(`${this.API_URL}/${id}`, data);
    }

    deleteGateway(id: string): Observable<any> {
        return this.http.delete<any>(`${this.API_URL}/${id}`);
    }
}
