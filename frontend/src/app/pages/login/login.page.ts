import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BrandComponent } from '../../shared/brand/brand.component';

type AuthMode = 'login' | 'register';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, BrandComponent],
  templateUrl: './login.page.html',
  styleUrl: './login.page.css',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly mode = signal<AuthMode>('login');
  protected readonly isLoading = signal(false);
  protected readonly serverError = signal('');
  protected readonly title = computed(() =>
    this.mode() === 'login' ? 'Connexion' : 'Créer un compte',
  );
  protected readonly actionLabel = computed(() =>
    this.mode() === 'login' ? 'Se connecter' : 'Créer le compte',
  );
  protected readonly switchLabel = computed(() =>
    this.mode() === 'login' ? 'Créer un compte' : 'J’ai déjà un compte',
  );

  protected readonly authForm = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
    remember: new FormControl(true, { nonNullable: true }),
  });

  switchMode(): void {
    this.serverError.set('');
    const nextMode: AuthMode = this.mode() === 'login' ? 'register' : 'login';
    this.mode.set(nextMode);

    const nameControl = this.authForm.controls.name;

    if (nextMode === 'register') {
      nameControl.addValidators([Validators.required, Validators.minLength(2)]);
    } else {
      nameControl.clearValidators();
    }

    nameControl.updateValueAndValidity();
  }

  submit(): void {
    this.serverError.set('');

    if (this.authForm.invalid) {
      this.authForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);

    const { name, email, password } = this.authForm.getRawValue();
    const request =
      this.mode() === 'login'
        ? this.auth.login({ email, password })
        : this.auth.register({ name, email, password });

    request.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (error) => this.serverError.set(this.auth.getErrorMessage(error)),
    });
  }

  fieldError(field: 'name' | 'email' | 'password'): string {
    const control = this.authForm.controls[field];

    if (!control.touched || control.valid) {
      return '';
    }

    if (control.hasError('required')) {
      return 'Champ obligatoire.';
    }

    if (control.hasError('email')) {
      return 'Adresse email invalide.';
    }

    if (control.hasError('minlength')) {
      return field === 'name' ? 'Nom trop court.' : 'Minimum 8 caractères.';
    }

    return 'Valeur invalide.';
  }
}
