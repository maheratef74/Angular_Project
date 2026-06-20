import { FormControl, FormGroup, Validators } from '@angular/forms';
import { passwordMatchValidator } from './register.component';

describe('passwordMatchValidator', () => {
  it('adds and clears only the password mismatch error', () => {
    const form = new FormGroup({
      password: new FormControl('secret123'),
      confirmPassword: new FormControl('', Validators.required)
    }, passwordMatchValidator);

    form.controls.confirmPassword.setValue('different');
    expect(form.controls.confirmPassword.hasError('passwordMismatch')).toBeTrue();

    form.controls.confirmPassword.setValue('secret123');
    expect(form.controls.confirmPassword.hasError('passwordMismatch')).toBeFalse();
    expect(form.valid).toBeTrue();
  });
});
