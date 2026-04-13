import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-pagination',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './pagination.component.html',
    styleUrl: './pagination.component.css'
})
export class PaginationComponent {
    @Input() currentPage: number = 1;
    @Input() pageSize: number = 10;
    @Input() totalItems: number = 0;
    @Input() totalPages: number = 0;
    @Input() itemName: string = 'items';
    @Input() limitOptions: number[] = [10, 20, 50, 100];

    @Output() pageChange = new EventEmitter<number>();
    @Output() limitChange = new EventEmitter<number>();

    get startItem(): number {
        return this.totalItems > 0 ? (this.currentPage - 1) * this.pageSize + 1 : 0;
    }

    get endItem(): number {
        return Math.min(this.currentPage * this.pageSize, this.totalItems);
    }

    onPageChange(page: number): void {
        if (page >= 1 && page <= this.totalPages) {
            this.pageChange.emit(page);
        }
    }

    onLimitChange(event: Event): void {
        const limit = +(event.target as HTMLSelectElement).value;
        this.limitChange.emit(limit);
    }

    protected readonly Math = Math;
}
