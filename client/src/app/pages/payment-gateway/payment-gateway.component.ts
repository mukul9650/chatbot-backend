import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { PaymentGateway, PaymentGatewayService } from '../../services/payment-gateway.service';
import { GlobalService } from '../../services/global.service';

import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-payment-gateway',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, PaginationComponent],
    templateUrl: './payment-gateway.component.html',
    styleUrl: './payment-gateway.component.css'
})
export class PaymentGatewayComponent implements OnInit {
    private gatewayService = inject(PaymentGatewayService);
    private global = inject(GlobalService);

    gateways: PaymentGateway[] = [];
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedGateway: PaymentGateway | null = null;
    gatewayForm: FormGroup;
    isLoading = false;
    pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };

    constructor() {
        this.gatewayForm = new FormGroup({
            name: new FormControl('', [Validators.required]),
            slug: new FormControl('', [Validators.required]),
            config: new FormControl('{}', [Validators.required]),
            isActive: new FormControl(false)
        });
    }

    ngOnInit(): void {
        this.loadGateways();
    }

    loadGateways(page: number = 1) {
        this.isLoading = true;
        this.pagination.page = page;
        this.gatewayService.getGateways(page, this.pagination.limit).subscribe({
            next: (res) => {
                this.gateways = res.data.gateways;
                this.pagination.total = res.data.pagination.total;
                this.pagination.totalPages = res.data.pagination.totalPages;
                this.isLoading = false;
            },
            error: (err) => {
                this.global.error(err.error?.message || 'Failed to load gateways');
                this.isLoading = false;
            }
        });
    }

    onPageChange(page: number) {
        this.loadGateways(page);
    }

    addGateway() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedGateway = null;
        this.gatewayForm.reset({
            config: '{}',
            isActive: true
        });
    }

    editGateway(gateway: PaymentGateway) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedGateway = gateway;
        this.gatewayForm.patchValue({
            name: gateway.name,
            slug: gateway.slug,
            config: JSON.stringify(gateway.config, null, 2),
            isActive: gateway.isActive
        });
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedGateway = null;
    }

    onSubmit() {
        if (this.gatewayForm.valid) {
            const formData = { ...this.gatewayForm.value };
            try {
                formData.config = JSON.parse(formData.config);
            } catch (e) {
                this.global.error('Invalid JSON configuration');
                return;
            }

            const request = this.editMode && this.selectedGateway
                ? this.gatewayService.updateGateway(this.selectedGateway.id, formData)
                : this.gatewayService.createGateway(formData);

            request.subscribe({
                next: (res) => {
                    if (res.success) {
                        this.global.success(this.editMode ? 'Gateway updated successfully' : 'Gateway created successfully');
                        this.loadGateways();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(res.message || 'Failed to save gateway');
                    }
                },
                error: (err) => {
                    this.global.error(err.error?.message || 'An error occurred while saving the gateway');
                }
            });
        } else {
            this.markFormGroupTouched(this.gatewayForm);
        }
    }

    async deleteGateway(gateway: PaymentGateway) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/payment-gateways/${gateway.id}`,
            `Are you sure you want to delete the gateway "${gateway.name}"?`
        );
        if (confirmed) {
            this.loadGateways();
        }
    }

    private markFormGroupTouched(formGroup: FormGroup) {
        Object.values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            if ((control as any).controls) {
                this.markFormGroupTouched(control as FormGroup);
            }
        });
    }
}
