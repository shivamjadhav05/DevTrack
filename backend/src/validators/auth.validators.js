// Validation for authentication requests.
// Every field must be a string: this blocks objects such as
// { "email": { "$gt": "" } } from reaching a database query.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt only uses the first 72 bytes of a password; longer ones are
// rejected rather than silently truncated.
export const PASSWORD_MAX_BYTES = 72;

function checkEmail(email, errors) {
  if (typeof email !== "string" || email.trim() === "") {
    errors.email = "Email is required";
    return undefined;
  }
  const clean = email.trim().toLowerCase();
  if (clean.length > 254 || !EMAIL_REGEX.test(clean)) {
    errors.email = "Please provide a valid email address";
  }
  return clean;
}

export function validateRegister(body) {
  const errors = {};

  let name;
  if (typeof body.name !== "string" || body.name.trim() === "") {
    errors.name = "Name is required";
  } else {
    name = body.name.trim();
    if (name.length < 2 || name.length > 50) {
      errors.name = "Name must be between 2 and 50 characters";
    }
  }

  const email = checkEmail(body.email, errors);

  const { password } = body;
  if (typeof password !== "string" || password === "") {
    errors.password = "Password is required";
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  } else if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    errors.password = `Password cannot exceed ${PASSWORD_MAX_BYTES} bytes`;
  } else if (password.trim() === "") {
    errors.password = "Password cannot be only spaces";
  }

  return { value: { name, email, password }, errors };
}

export function validateLogin(body) {
  const errors = {};

  const email = checkEmail(body.email, errors);

  const { password } = body;
  if (typeof password !== "string" || password === "") {
    errors.password = "Password is required";
  }

  return { value: { email, password }, errors };
}
