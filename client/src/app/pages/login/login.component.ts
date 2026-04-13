import { Component } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-login',
    imports: [ReactiveFormsModule, CommonModule],
    templateUrl: './login.component.html',
    styleUrl: './login.component.css'
})
export class LoginComponent {
    loginForm: FormGroup;
    errorMessage: string = '';

    constructor(private authService: AuthService, private router: Router) {
        this.loginForm = new FormGroup({
            username: new FormControl('', Validators.required),
            password: new FormControl('', Validators.required)
        });
    }

    onLogin(): void {
        if (this.loginForm.valid) {
            const { username, password } = this.loginForm.value;
            this.authService.login(username, password).subscribe({
                next: (response) => {
                    if (response.success) {
                        this.router.navigate(['/dashboard']);
                    } else {
                        this.errorMessage = response.message || 'Invalid credentials';
                    }
                },
                error: (err) => {
                    console.error('Login error:', err);
                    this.errorMessage = err.error?.message || 'An error occurred during login';
                }
            });
        } else {
            this.errorMessage = 'Please fill in all fields';
        }
    }
}
