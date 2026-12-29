export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').replace(/\s+/g, ''));
}

export function validatePassword(password) {
  const val = String(password || '');
  if (val.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(val)) return 'Include at least one uppercase letter.';
  if (!/[0-9]/.test(val)) return 'Include at least one number.';
  return null;
}

export function validateFileUpload(file, maxSizeMB = 5) {
  if (!file) return 'Please select a file to upload.';
  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!allowedTypes.includes(file.type)) {
    return 'Only PDF, JPG, and PNG files are accepted.';
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `File size must not exceed ${maxSizeMB} MB.`;
  }
  return null;
}
