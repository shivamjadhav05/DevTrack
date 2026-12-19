import ApiError from "../utils/ApiError.js";

// Runs a validator function on req.body before the controller.
// The validator returns { value, errors }:
// - errors: { field: message } when the input is invalid -> 400 response
// - value:  the cleaned input, which replaces req.body so controllers only
//           ever see known, correctly typed fields
export default function validate(validator) {
  return (req, res, next) => {
    const { value, errors } = validator(req.body ?? {});

    if (errors && Object.keys(errors).length > 0) {
      throw new ApiError(400, "Validation failed", errors);
    }

    req.body = value;
    next();
  };
}
