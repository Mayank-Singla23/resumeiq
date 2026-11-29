// The same rules are enforced by the server (server/utils/passwordRules.js).
// Keep the two files in step.
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { id: 'upper', label: 'One uppercase letter (A-Z)', test: (value) => /[A-Z]/.test(value) },
  { id: 'lower', label: 'One lowercase letter (a-z)', test: (value) => /[a-z]/.test(value) },
  { id: 'number', label: 'One number (0-9)', test: (value) => /\d/.test(value) },
  { id: 'special', label: 'One special character (for example ! @ # $ %)', test: (value) => /[^A-Za-z0-9\s]/.test(value) },
];

export function isStrongPassword(value) {
  return PASSWORD_RULES.every((rule) => rule.test(value));
}
