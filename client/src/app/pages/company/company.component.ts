import { Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NgSelectModule } from '@ng-select/ng-select';
import { GlobalService } from '../../services/global.service';

interface Company {
  id: string;
  name: string;
  emailId: string;
  infoEmail: string;
  mobileNo: string;
  altMobileNo?: string | null;
  salesMobileNo: string;
  salesEmailId: string;
  supportMobileNo: string;
  supportEmailId: string;
  accountsEmailId: string;
  pan: string;
  gstin: string;
  website: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode?: string | null;
  country?: string | null;

  smtpHost?: string | null;
  smtpPort?: number | null;
  smtpUser?: string | null;
  smtpFromEmail?: string | null;
  smtpSecure?: boolean;
  smtpVerifySsl?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface SmtpTestLogEntry {
  id: string;
  success: boolean;
  message: string | null;
  recipient: string | null;
  rawError: string | null;
  testedAt: string;
  testedBy?: { id: string; email: string; name: string | null } | null;
}

@Component({
  selector: 'app-company',
  imports: [ReactiveFormsModule, CommonModule, NgSelectModule],
  templateUrl: './company.component.html',
  styleUrl: './company.component.css',
})
export class CompanyComponent implements OnInit {
  private global = inject(GlobalService);

  companyForm: FormGroup;
  /** The single company (one per org). Null until loaded or when none created yet. */
  selectedCompany: Company | null = null;
  editingId: string | null = null;
  loading = false;
  saving = false;
  smtpTesting = false;
  smtpCheckStatus = '';
  smtpCheckSuccess = false;
  smtpLogs: SmtpTestLogEntry[] = [];
  smtpLogsLoading = false;

  states = [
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
    { value: 'Lakshadweep', label: 'Lakshadweep' },
  ];

  /** Mobile: 10–16 digits only */
  static readonly mobilePattern = /^[0-9]{10,16}$/;
  /** Optional mobile: empty or 10–16 digits */
  static readonly optionalMobilePattern = /^$|^[0-9]{10,16}$/;
  /** Pincode: exactly 6 digits, no letters. Optional field: empty or 6 digits */
  static readonly pincodePattern = /^$|^[0-9]{6}$/;

  constructor() {
    const mobileValidators = [
      Validators.required,
      Validators.pattern(CompanyComponent.mobilePattern),
      Validators.minLength(10),
      Validators.maxLength(16),
    ];
    const optionalMobileValidators = [
      Validators.pattern(CompanyComponent.optionalMobilePattern),
    ];
    const pincodeValidators = [
      Validators.pattern(CompanyComponent.pincodePattern),
      Validators.maxLength(6),
    ];

    this.companyForm = new FormGroup({
      name: new FormControl('', Validators.required),
      emailId: new FormControl('', [Validators.required, Validators.email]),
      infoEmail: new FormControl('', [Validators.required, Validators.email]),
      mobileNo: new FormControl('', mobileValidators),
      altMobileNo: new FormControl('', optionalMobileValidators),
      salesMobileNo: new FormControl('', mobileValidators),
      salesEmailId: new FormControl('', [Validators.required, Validators.email]),
      supportMobileNo: new FormControl('', mobileValidators),
      supportEmailId: new FormControl('', [Validators.required, Validators.email]),
      accountsEmailId: new FormControl('', [Validators.required, Validators.email]),
      pan: new FormControl('', Validators.required),
      gstin: new FormControl('', Validators.required),
      website: new FormControl('', Validators.required),
      addressLine1: new FormControl('', Validators.required),
      addressLine2: new FormControl('', Validators.required),
      city: new FormControl('', Validators.required),
      state: new FormControl('', Validators.required),
      pincode: new FormControl('', pincodeValidators),
      country: new FormControl(''),    
      smtpEmailId: new FormControl('', [Validators.email]),
      smtpPassword: new FormControl(''),
      smtpEmailServer: new FormControl(''),
      smtpPort: new FormControl(''),
      enableSSL: new FormControl(false),
      verifySSL: new FormControl(false),
    });
  }

  ngOnInit() {
    this.loadCompany();
  }

  /** Restrict input to digits only; use for mobile (max 16) and pincode (max 6). */
  digitsOnly(event: Event, controlName: string, maxLength: number): void {
    const el = event.target as HTMLInputElement;
    const v = (el.value || '').replace(/\D/g, '').slice(0, maxLength);
    if (el.value !== v) {
      el.value = v;
      this.companyForm.get(controlName)?.setValue(v, { emitModelToViewChange: false });
    }
  }

  /** Load the single org company (create once, then only edit). */
  loadCompany() {
    this.loading = true;
    this.smtpCheckStatus = '';
    this.smtpCheckSuccess = false;
    this.smtpLogs = [];
    this.global.get<{ data: Company | null }>('/api/v1/companies/single').subscribe({
      next: (res) => {
        this.loading = false;
        const c = res.data ?? null;
        this.selectedCompany = c;
        this.editingId = c?.id ?? null;
        if (c) {
          this.patchFormFromCompany(c);
          this.loadSmtpLogs();
        } else {
          this.companyForm.reset({
            name: '', emailId: '', infoEmail: '', mobileNo: '', altMobileNo: '',
            salesMobileNo: '', salesEmailId: '', supportMobileNo: '', supportEmailId: '', accountsEmailId: '',
            pan: '', gstin: '', website: '', addressLine1: '', addressLine2: '', city: '', state: '', pincode: '', country: '',
            
            smtpEmailId: '', smtpPassword: '', smtpEmailServer: '', smtpPort: '', enableSSL: false, verifySSL: false,
          });
        }
      },
      error: (err) => {
        this.loading = false;
        this.global.error(this.global.extractError(err));
      },
    });
  }

  patchFormFromCompany(c: Company) {
    this.companyForm.patchValue({
      name: c.name,
      emailId: c.emailId,
      infoEmail: c.infoEmail,
      mobileNo: c.mobileNo,
      altMobileNo: c.altMobileNo ?? '',
      salesMobileNo: c.salesMobileNo,
      salesEmailId: c.salesEmailId,
      supportMobileNo: c.supportMobileNo,
      supportEmailId: c.supportEmailId,
      accountsEmailId: c.accountsEmailId,
      pan: c.pan,
      gstin: c.gstin,
      website: c.website,
      addressLine1: c.addressLine1,
      addressLine2: c.addressLine2,
      city: c.city,
      state: c.state,
      pincode: c.pincode ?? '',
      country: c.country ?? '',      
      smtpEmailId: c.smtpFromEmail ?? c.smtpUser ?? '',
      smtpPassword: '', // never prefill password
      smtpEmailServer: c.smtpHost ?? '',
      smtpPort: c.smtpPort != null ? String(c.smtpPort) : '',
      enableSSL: c.smtpSecure ?? false,
      verifySSL: c.smtpVerifySsl ?? false,
    });
  }

  buildPayload(): Record<string, unknown> {
    const v = this.companyForm.value;
    return {
      name: v.name,
      emailId: v.emailId,
      infoEmail: v.infoEmail,
      mobileNo: v.mobileNo,
      altMobileNo: v.altMobileNo || null,
      salesMobileNo: v.salesMobileNo,
      salesEmailId: v.salesEmailId,
      supportMobileNo: v.supportMobileNo,
      supportEmailId: v.supportEmailId,
      accountsEmailId: v.accountsEmailId,
      pan: v.pan,
      gstin: v.gstin,
      website: v.website,
      addressLine1: v.addressLine1,
      addressLine2: v.addressLine2,
      city: v.city,
      state: v.state,
      pincode: v.pincode || null,
      country: v.country || null,      
      smtpHost: v.smtpEmailServer || null,
      smtpPort: v.smtpPort ? parseInt(v.smtpPort, 10) : null,
      smtpUser: v.smtpEmailId || null,
      smtpFromEmail: v.smtpEmailId || null,
      smtpPassword: v.smtpPassword || undefined,
      smtpSecure: !!v.enableSSL,
      smtpVerifySsl: !!v.verifySSL,
    };
  }

  onSubmit() {
    if (!this.companyForm.valid) {
      this.companyForm.markAllAsTouched();
      this.global.warning('Please fix the form errors.');
      return;
    }
    this.saving = true;
    const payload = this.buildPayload();
    const id = this.editingId;
    const req = id
      ? this.global.put<{ data: Company; message?: string }>(`/api/v1/companies/${id}`, payload)
      : this.global.post<{ data: Company; message?: string }>('/api/v1/companies', payload);
    req.subscribe({
      next: (res) => {
        this.saving = false;
        this.global.success(res?.message || (id ? 'Company updated.' : 'Company saved.'));
        const data = res.data;
        if (data) {
          this.selectedCompany = data;
          this.editingId = data.id;
          if (!id) this.loadSmtpLogs();
        }
      },
      error: (err) => {
        this.saving = false;
        this.global.error(this.global.extractError(err));
      },
    });
  }

  loadSmtpLogs() {
    if (!this.editingId) return;
    this.smtpLogsLoading = true;
    this.global.get<{ data: { items: SmtpTestLogEntry[]; total: number } }>(
      `/api/v1/companies/${this.editingId}/smtp/logs?page=1&limit=50`
    ).subscribe({
      next: (res) => {
        this.smtpLogs = res.data?.items ?? [];
        this.smtpLogsLoading = false;
      },
      error: () => {
        this.smtpLogsLoading = false;
      },
    });
  }

  checkSMTP() {
    const id = this.editingId;
    if (!id) {
      this.global.warning('Save the company first, then test SMTP.');
      return;
    }
    if (!this.companyForm.get('smtpEmailServer')?.value || !this.companyForm.get('smtpEmailId')?.value) {
      this.global.warning('Fill SMTP server and email before testing.');
      return;
    }
    this.smtpTesting = true;
    this.smtpCheckStatus = '';
    const body = this.companyForm.get('smtpEmailId')?.value
      ? { recipient: this.companyForm.get('smtpEmailId')?.value }
      : {};
    this.global.post<{ data: { success: boolean; message: string }; message?: string }>(
      `/api/v1/companies/${id}/smtp/test`,
      body
    ).subscribe({
      next: (res) => {
        this.smtpTesting = false;
        const d = res.data;
        this.smtpCheckSuccess = d?.success ?? false;
        this.smtpCheckStatus = d?.message ?? (res as any)?.message ?? (this.smtpCheckSuccess ? 'SMTP test passed.' : 'SMTP test failed.');
        this.loadSmtpLogs();
        if (this.smtpCheckSuccess) {
          this.global.success(this.smtpCheckStatus);
        } else {
          this.global.error(this.smtpCheckStatus);
        }
      },
      error: (err) => {
        this.smtpTesting = false;
        this.smtpCheckSuccess = false;
        this.smtpCheckStatus = this.global.extractError(err);
        this.global.error(this.smtpCheckStatus);
        this.loadSmtpLogs();
      },
    });
  }

  formatLogDate(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString();
  }
}
