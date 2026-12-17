/**
 * A model call that reads untrusted content. It is given no tools, so the only
 * thing it can do is return a value. Instructions and untrusted content travel
 * as separate fields and must never be joined into one string by the caller.
 */
export interface ReaderModel {
  read(request: { instructions: string; untrusted: string }): Promise<unknown>;
}
