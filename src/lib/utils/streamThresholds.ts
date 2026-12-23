/**
 * A streamed encrypted video up to this size is also kept as a decrypted blob
 * once it has downloaded and passed its integrity check, so replaying it,
 * opening it in the viewer or saving it does not download it again. Bigger
 * ones are not: the copy would hold too much memory. Lives in this small
 * module so components can read it without importing the streaming code.
 */
export const STREAM_KEEP_MAX_BYTES = 4 * 1024 * 1024;
