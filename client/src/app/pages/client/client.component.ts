import { Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NgSelectModule } from '@ng-select/ng-select';
import { PaginationComponent } from '../../components/pagination/pagination.component';
import { GlobalService } from '../../services/global.service';

@Component({
  selector: 'app-client',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, NgSelectModule, PaginationComponent],
  templateUrl: './client.component.html',
  styleUrl: './client.component.css'
})
export class ClientComponent implements OnInit {
  private global = inject(GlobalService);
  clientForm: FormGroup;
  viewMode: 'list' | 'form' = 'list';
  editMode: boolean = false;
  editingClientId: number | null = null;

  // Pagination state
  pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };
  pagedClients: any[] = [];

  // Mock data for clients list
  clients = [
    { id: 1, name: 'Acme Corp', emailId: 'contact@acme.com', mobileNo: '9876543210', contactPerson: 'John Doe', status: 'active' },
    { id: 2, name: 'Globex', emailId: 'info@globex.com', mobileNo: '9876543211', contactPerson: 'Jane Smith', status: 'inactive' },
    { id: 3, name: 'Soylent Corp', emailId: 'sales@soylent.com', mobileNo: '9876543212', contactPerson: 'Bob Johnson', status: 'active' },
    // Adding more mock data to test pagination
    ...Array.from({ length: 25 }, (_, i) => ({
      id: i + 4,
      name: `Client ${i + 4}`,
      emailId: `client${i + 4}@example.com`,
      mobileNo: `98765432${i + 13}`,
      contactPerson: `Person ${i + 4}`,
      status: i % 2 === 0 ? 'active' : 'inactive'
    }))
  ];

  // States list for dropdown
  states = [
    { value: 'Andhra Pradesh', label: 'Andhra Pradesh' },
    { value: 'Arunachal Pradesh', label: 'Arunachal Pradesh' },
    { value: 'Assam', label: 'Assam' },
    { value: 'Bihar', label: 'Bihar' },
    { value: 'Chhattisgarh', label: 'Chhattisgarh' },
    { value: 'Goa', label: 'Goa' },
    { value: 'Gujarat', label: 'Gujarat' },
    { value: 'Haryana', label: 'Haryana' },
    { value: 'Himachal Pradesh', label: 'Himachal Pradesh' },
    { value: 'Jharkhand', label: 'Jharkhand' },
    { value: 'Karnataka', label: 'Karnataka' },
    { value: 'Kerala', label: 'Kerala' },
    { value: 'Madhya Pradesh', label: 'Madhya Pradesh' },
    { value: 'Maharashtra', label: 'Maharashtra' },
    { value: 'Manipur', label: 'Manipur' },
    { value: 'Meghalaya', label: 'Meghalaya' },
    { value: 'Mizoram', label: 'Mizoram' },
    { value: 'Nagaland', label: 'Nagaland' },
    { value: 'Odisha', label: 'Odisha' },
    { value: 'Punjab', label: 'Punjab' },
    { value: 'Rajasthan', label: 'Rajasthan' },
    { value: 'Sikkim', label: 'Sikkim' },
    { value: 'Tamil Nadu', label: 'Tamil Nadu' },
    { value: 'Telangana', label: 'Telangana' },
    { value: 'Tripura', label: 'Tripura' },
    { value: 'Uttar Pradesh', label: 'Uttar Pradesh' },
    { value: 'Uttarakhand', label: 'Uttarakhand' },
    { value: 'West Bengal', label: 'West Bengal' },
    { value: 'Delhi', label: 'Delhi' },
    { value: 'Jammu and Kashmir', label: 'Jammu and Kashmir' },
    { value: 'Ladakh', label: 'Ladakh' },
    { value: 'Puducherry', label: 'Puducherry' },
    { value: 'Chandigarh', label: 'Chandigarh' },
    { value: 'Andaman and Nicobar Islands', label: 'Andaman and Nicobar Islands' },
    { value: 'Dadra and Nagar Haveli and Daman and Diu', label: 'Dadra and Nagar Haveli and Daman and Diu' },
    { value: 'Lakshadweep', label: 'Lakshadweep' }
  ];

  constructor() {
    this.clientForm = new FormGroup({
      // Basic Details
      name: new FormControl('', Validators.required),
      emailId: new FormControl('', [Validators.required, Validators.email]),
      mobileNo: new FormControl('', Validators.required),
      altMobileNo: new FormControl(''),
      contactPerson: new FormControl('', Validators.required),
      designation: new FormControl(''),
      department: new FormControl(''),

      // Address Details
      addressLine1: new FormControl('', Validators.required),
      addressLine2: new FormControl(''),
      city: new FormControl('', Validators.required),
      state: new FormControl('', Validators.required),
      pincode: new FormControl(''),
      country: new FormControl(''),

      // Additional Info
      website: new FormControl(''),
      gstin: new FormControl(''),
      pan: new FormControl(''),
      status: new FormControl('active')
    });
  }

  ngOnInit() {
    this.updatePagination();
  }

  updatePagination(page: number = 1) {
    this.pagination.page = page;
    this.pagination.total = this.clients.length;
    this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);

    const start = (page - 1) * this.pagination.limit;
    const end = start + this.pagination.limit;
    this.pagedClients = this.clients.slice(start, end);
  }

  onPageChange(page: number) {
    this.updatePagination(page);
  }

  addClient() {
    this.viewMode = 'form';
    this.editMode = false;
    this.editingClientId = null;
    this.clientForm.reset({ status: 'active' });
  }

  editClient(client: any) {
    this.viewMode = 'form';
    this.editMode = true;
    this.editingClientId = client.id;
    this.clientForm.patchValue(client);
  }

  async deleteClient(client: any) {
    const confirmed = await this.global.confirmDelete(
      `/api/v1/clients/${client.id}`, // Assuming this endpoint exists or will exist
      `Are you sure you want to delete client ${client.name}?`
    );
    if (confirmed) {
      // For now, since it's mock data, we also manually filter
      this.clients = this.clients.filter(c => c.id !== client.id);
      this.updatePagination(this.pagination.page);
    }
  }

  cancel() {
    this.viewMode = 'list';
    this.clientForm.reset();
  }

  onSubmit() {
    if (this.clientForm.valid) {
      const formData = this.clientForm.value;
      if (this.editMode && this.editingClientId) {
        const index = this.clients.findIndex(c => c.id === this.editingClientId);
        if (index !== -1) {
          this.clients[index] = { ...this.clients[index], ...formData };
        }
      } else {
        const newClient = {
          id: this.clients.length > 0 ? Math.max(...this.clients.map(c => c.id)) + 1 : 1,
          ...formData
        };
        this.clients.push(newClient);
      }
      this.updatePagination(this.pagination.page);
      this.viewMode = 'list';
      this.clientForm.reset();
    } else {
      this.markFormGroupTouched(this.clientForm);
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
