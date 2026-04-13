import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-channel',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './channel.component.html',
    styleUrl: './channel.component.css'
})
export class ChannelComponent implements OnInit {
    private global = inject(GlobalService);
    channelForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedChannel: any = null;
    channels: any[] = [];
    pagedChannels: any[] = [];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    constructor() {
        this.channelForm = new FormGroup({
            name: new FormControl('', [Validators.required]),
            slug: new FormControl('', [Validators.required]),
            icon: new FormControl('', [Validators.required]),
            description: new FormControl(''),
            isActive: new FormControl(true)
        });
    }

    ngOnInit() {
        this.loadChannels();
    }

    loadChannels(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/agent-channels?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    this.channels = response.data;
                    this.pagination.total = response.total || response.data.length;
                    this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);

                    const start = (page - 1) * this.pagination.limit;
                    const end = start + this.pagination.limit;
                    this.pagedChannels = this.channels.slice(start, end);
                }
            },
            error: (err) => console.error('Load channels error:', err)
        });
    }

    addChannel() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedChannel = null;
        this.channelForm.reset({ isActive: true });
    }

    editChannel(channel: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedChannel = channel;
        this.channelForm.patchValue(channel);
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedChannel = null;
    }

    onSubmit() {
        if (this.channelForm.valid) {
            const formData = this.channelForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/agent-channels/${this.selectedChannel.id}`, formData)
                : this.global.post<any>('/api/v1/agent-channels', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'Channel updated successfully' : 'Channel created successfully');
                        this.loadChannels();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(this.global.extractError(response));
                    }
                },
                error: (err) => this.global.error(this.global.extractError(err))
            });
        } else {
            this.markFormGroupTouched(this.channelForm);
        }
    }

    async deleteChannel(channel: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/agent-channels/${channel.id}`,
            `Are you sure you want to delete "${channel.name}"?`
        );
        if (confirmed) {
            this.loadChannels();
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
