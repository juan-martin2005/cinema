import { z } from 'zod';

export interface PasswordRule {
  id: 'length' | 'uppercase' | 'lowercase' | 'number' | 'symbol';
  label: string;
  test: (value: string) => boolean;
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: 'length',
    label: 'Entre 8 y 72 caracteres',
    test: (value) => value.length >= 8 && value.length <= 72,
  },
  {
    id: 'uppercase',
    label: 'Al menos una letra mayuscula (A-Z)',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: 'lowercase',
    label: 'Al menos una letra minuscula (a-z)',
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: 'number',
    label: 'Al menos un numero (0-9)',
    test: (value) => /[0-9]/.test(value),
  },
  {
    id: 'symbol',
    label: 'Al menos un simbolo (ej. !@#$%)',
    test: (value) => /[^A-Za-z0-9\s]/.test(value),
  },
];

export type PasswordStrengthLabel = 'Muy debil' | 'Debil' | 'Media' | 'Fuerte';

export interface PasswordStrengthResult {
  score: number;
  label: PasswordStrengthLabel;
  checks: Array<{ id: PasswordRule['id']; label: string; passed: boolean }>;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    passed: rule.test(password),
  }));
  const score = checks.filter((c) => c.passed).length;

  let label: PasswordStrengthLabel = 'Muy debil';
  if (score === 5) {
    label = 'Fuerte';
  } else if (score >= 3) {
    label = 'Media';
  } else if (score >= 2) {
    label = 'Debil';
  }

  return { score, label, checks };
}

export const strongPasswordSchema = z
  .string()
  .min(8, 'La contrasena debe tener al menos 8 caracteres.')
  .max(72, 'La contrasena no puede superar los 72 caracteres.')
  .refine((val) => val.trim().length > 0, 'La contrasena no puede contener solo espacios.')
  .refine((val) => /[A-Z]/.test(val), 'Debe incluir al menos una letra mayuscula.')
  .refine((val) => /[a-z]/.test(val), 'Debe incluir al menos una letra minuscula.')
  .refine((val) => /[0-9]/.test(val), 'Debe incluir al menos un numero.')
  .refine(
    (val) => /[^A-Za-z0-9\s]/.test(val),
    'Debe incluir al menos un simbolo (por ejemplo: !@#$%).',
  );

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'El correo electronico es obligatorio.')
  .max(255, 'El correo no puede superar los 255 caracteres.')
  .email('Ingresa un correo electronico valido.');

export function personNameSchema(fieldLabel: string) {
  return z
    .string()
    .trim()
    .min(2, `${fieldLabel} debe tener al menos 2 caracteres.`)
    .max(80, `${fieldLabel} no puede superar los 80 caracteres.`)
    .regex(/^[\p{L}\s'-]+$/u, `${fieldLabel} solo puede contener letras y espacios.`);
}

export const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(255, 'La URL no puede superar los 255 caracteres.')
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Ingresa una URL valida que inicie con http:// o https://.');

export function optionalCoordinateSchema(min: number, max: number, label: string) {
  return z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const num = Number(val);
      return Number.isFinite(num) && num >= min && num <= max;
    }, `${label} debe ser un numero valido entre ${min} y ${max}.`);
}
