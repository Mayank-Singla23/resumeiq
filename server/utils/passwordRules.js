// The same rules are shown as a live checklist on the signup page
// (client/src/utils/password.js). Keep the two files in step.
const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { id: 'upper', label: 'One uppercase letter (A-Z)', test: (value) => /[A-Z]/.test(value) },
  { id: 'lower', label: 'One lowercase letter (a-z)', test: (value) => /[a-z]/.test(value) },
  { id: 'number', label: 'One number (0-9)', test: (value) => /\d/.test(value) },
  { id: 'special', label: 'One special character (for example ! @ # $ %)', test: (value) => /[^A-Za-z0-9\s]/.test(value) },
];

// Returns the labels of the rules a password does not meet. Empty array = valid.
function unmetPasswordRules(password) {
  const value = String(password || '');
  return PASSWORD_RULES.filter((rule) => !rule.test(value)).map((rule) => rule.label);
}

module.exports = { PASSWORD_RULES, unmetPasswordRules };
