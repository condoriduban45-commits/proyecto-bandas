export const CARGOS_CONTROLADOS = [
  'Director General',
  'Director Musical',
  'Instructor de Vientos Metal',
  'Instructor de Vientos Madera',
  'Instructor de Percusión',
  'Instructor de Coreografía',
  'Instructor de Guardia de Honor',
  'Asistente de Dirección',
  'Asistente de Inventario',
  'Coordinador de Ensayos',
] as const;

export interface ValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeNickname(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

const VOWEL_RE = /[aeiouáéíóúüàèìòùäëïöüâêîôû]/iu;
const LETTER_RE = /\p{L}/gu;
const REPEATED_CHAR_RE = /(.)\1{2,}/iu;
const GIBBERISH_SEQ_RE = /(qwerty|asdfgh|zxcvbn|abcdef|123456|000000)/i;

function isAlternatingSpam(word: string): boolean {
  const letters = (word.match(LETTER_RE) ?? []).join('').toLowerCase();
  if (letters.length < 5) return false;
  return new Set(letters).size <= 2;
}

export function hasGibberishPattern(raw: string): boolean {
  const compact = raw.replace(/\s+/g, '');
  if (!compact) return false;
  if (REPEATED_CHAR_RE.test(compact)) return true;
  if (GIBBERISH_SEQ_RE.test(compact)) return true;
  return false;
}

/**
 * Validates that a person's full name includes at least first and last name,
 * supports accented/Unicode letters, hyphens and apostrophes, and rejects
 * numeric strings or repeated-character gibberish (e.g. "aaaaaaa", "123456").
 */
export function validateFullName(value: string): ValidationResult {
  const normalized = normalizeText(value);
  if (!normalized) {
    return { valid: false, normalized, error: 'El nombre y apellido son obligatorios.' };
  }
  if (normalized.length < 5 || normalized.length > 120) {
    return {
      valid: false,
      normalized,
      error: 'Ingresa nombre y apellido completos (mínimo 5 caracteres).',
    };
  }
  if (/\d/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'El nombre y apellido no deben contener números.',
    };
  }
  if (!/^[\p{L}\s'.-]+$/u.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'El nombre contiene caracteres no permitidos.',
    };
  }
  if (hasGibberishPattern(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Ingresa un nombre y apellido reales (sin letras repetidas ni secuencias sin sentido).',
    };
  }

  const words = normalized.split(' ').filter(Boolean);
  const meaningfulWords = words.filter((w) => {
    const letters = w.replace(/[^a-zA-Z\p{L}]/gu, '');
    return letters.length >= 2;
  });

  if (meaningfulWords.length < 2) {
    return {
      valid: false,
      normalized,
      error: 'Debes ingresar al menos un nombre y un apellido (ej. Mateo Quispe).',
    };
  }

  for (const word of meaningfulWords) {
    if (isAlternatingSpam(word)) {
      return {
        valid: false,
        normalized,
        error: 'El nombre y apellido contienen palabras sin sentido.',
      };
    }
  }

  const allLetters = (normalized.match(LETTER_RE) ?? []).join('').toLowerCase();
  if (new Set(allLetters).size < 3 || !VOWEL_RE.test(allLetters)) {
    return {
      valid: false,
      normalized,
      error: 'Ingresa un nombre y apellido válidos.',
    };
  }

  return { valid: true, normalized };
}

/**
 * Validates a unique nickname (3-30 chars, alphanumeric plus . _ -, no spaces,
 * at least 2 letters, no repeated-character spam).
 */
export function validateNickname(value: string): ValidationResult {
  const normalized = normalizeNickname(value);
  if (!normalized) {
    return { valid: false, normalized, error: 'El nickname es obligatorio.' };
  }
  if (normalized.length < 3 || normalized.length > 30) {
    return {
      valid: false,
      normalized,
      error: 'El nickname debe tener entre 3 y 30 caracteres.',
    };
  }
  if (!/^[\p{L}\d][\p{L}\d._-]{2,29}$/u.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'El nickname solo puede usar letras, números, puntos, guiones o guion bajo (sin espacios).',
    };
  }
  const letters = (normalized.match(LETTER_RE) ?? []).join('');
  if (letters.length < 2) {
    return {
      valid: false,
      normalized,
      error: 'El nickname debe incluir al menos 2 letras.',
    };
  }
  if (hasGibberishPattern(normalized) || isAlternatingSpam(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'El nickname no puede estar compuesto por letras repetidas o secuencias sin sentido.',
    };
  }
  const alnum = normalized.replace(/[._-]/g, '');
  if (new Set(alnum).size < 3) {
    return {
      valid: false,
      normalized,
      error: 'El nickname debe tener mayor variedad de caracteres.',
    };
  }

  return { valid: true, normalized };
}

const EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function validateEmail(value: string): ValidationResult {
  const normalized = normalizeEmail(value);
  if (!normalized) {
    return { valid: false, normalized, error: 'El correo electrónico es obligatorio.' };
  }
  if (normalized.length > 160 || !EMAIL_RE.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Ingresa un correo electrónico válido (ej. usuario@institucion.edu).',
    };
  }
  const [localPart] = normalized.split('@');
  if (/(.)\1{3,}/.test(localPart)) {
    return {
      valid: false,
      normalized,
      error: 'El correo electrónico ingresado no parece válido.',
    };
  }
  return { valid: true, normalized };
}

export function validateCargo(value: string): ValidationResult {
  const normalized = normalizeText(value);
  if (!normalized) {
    return { valid: false, normalized, error: 'El cargo es obligatorio.' };
  }
  if (normalized.length < 3 || normalized.length > 100) {
    return {
      valid: false,
      normalized,
      error: 'El cargo debe tener entre 3 y 100 caracteres.',
    };
  }
  if (/^\d+$/.test(normalized.replace(/\s+/g, ''))) {
    return {
      valid: false,
      normalized,
      error: 'El cargo no puede ser únicamente números.',
    };
  }
  const letters = (normalized.match(LETTER_RE) ?? []).join('').toLowerCase();
  if (letters.length < 3 || new Set(letters).size < 3 || !VOWEL_RE.test(letters)) {
    return {
      valid: false,
      normalized,
      error: 'Ingresa un cargo válido y descriptivo.',
    };
  }
  if (hasGibberishPattern(normalized) || isAlternatingSpam(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'El cargo no puede contener letras repetidas ni texto sin sentido.',
    };
  }
  return { valid: true, normalized };
}

export function validateDescriptiveText(
  value: string,
  fieldLabel: string,
  minLength = 2,
  maxLength = 160
): ValidationResult {
  const normalized = normalizeText(value);
  if (!normalized || normalized.length < minLength || normalized.length > maxLength) {
    return {
      valid: false,
      normalized,
      error: `${fieldLabel} debe tener entre ${minLength} y ${maxLength} caracteres.`,
    };
  }
  if (hasGibberishPattern(normalized)) {
    return {
      valid: false,
      normalized,
      error: `${fieldLabel} no puede contener caracteres repetidos sin sentido.`,
    };
  }
  return { valid: true, normalized };
}
