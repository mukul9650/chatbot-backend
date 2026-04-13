import { Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';

@Component({
    selector: 'app-change-password',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule],
    templateUrl: './change-password.component.html',
    styleUrl: './change-password.component.css'
})
export class ChangePasswordComponent implements OnInit {
    private globalService = inject(GlobalService);

    passwordForm: FormGroup;
    passwordStrength: number = 0;
    passwordStrengthText: string = '';
    passwordStrengthColor: string = '';

    constructor() {
        this.passwordForm = new FormGroup({
            currentPassword: new FormControl('', [Validators.required]),
            newPassword: new FormControl('', [
                Validators.required,
                Validators.minLength(8),
                this.passwordValidator
            ]),
            confirmPassword: new FormControl('', [Validators.required])
        }, { validators: this.passwordMatchValidator });
    }

    ngOnInit(): void {
        this.passwordForm.get('newPassword')?.valueChanges.subscribe(password => {
            this.updatePasswordStrength(password);
        });
    }

    // Password validator
    passwordValidator(control: AbstractControl): ValidationErrors | null {
        const value = control.value;
        if (!value) return null;

        const hasUpperCase = /[A-Z]/.test(value);
        const hasLowerCase = /[a-z]/.test(value);
        const hasNumeric = /[0-9]/.test(value);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(value);

        const passwordValid = hasUpperCase && hasLowerCase && hasNumeric && hasSpecialChar;

        return !passwordValid ? {
            passwordStrength: {
                hasUpperCase,
                hasLowerCase,
                hasNumeric,
                hasSpecialChar
            }
        } : null;
    }

    // Password match validator
    passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
        const newPassword = group.get('newPassword')?.value;
        const confirmPassword = group.get('confirmPassword')?.value;

        return newPassword === confirmPassword ? null : { passwordMismatch: true };
    }

    // Update password strength indicator
    updatePasswordStrength(password: string): void {
        if (!password) {
            this.passwordStrength = 0;
            this.passwordStrengthText = '';
            this.passwordStrengthColor = '';
            return;
        }

        let strength = 0;

        if (password.length >= 8) strength++;
        if (password.length >= 12) strength++;
        if (/[a-z]/.test(password)) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;

        this.passwordStrength = (strength / 6) * 100;

        if (strength <= 2) {
            this.passwordStrengthText = 'Weak';
            this.passwordStrengthColor = 'bg-red-500';
        } else if (strength <= 4) {
            this.passwordStrengthText = 'Medium';
            this.passwordStrengthColor = 'bg-yellow-500';
        } else {
            this.passwordStrengthText = 'Strong';
            this.passwordStrengthColor = 'bg-green-500';
        }
    }

    // Change password
    changePassword(): void {
        if (this.passwordForm.valid) {
            console.log('Password change requested');
            alert('Password changed successfully');
            this.passwordForm.reset();
            // API call would go here
        } else {
            alert('Please check the form for errors');
        }
    }
}
