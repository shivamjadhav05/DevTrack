// Shapes documents when they are sent as JSON:
// - adds a string `id` alongside `_id`
// - removes the internal `__v` version key
// - never exposes a `password` field, even if it was selected
export default function toJSONPlugin(schema) {
  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      delete ret.password;
      return ret;
    },
  });
}
