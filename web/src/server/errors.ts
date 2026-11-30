// Errors whose message is safe to show in the browser, with the HTTP status to use.
// Written without a parameter property so Node's type stripping can load it in tests.
export class LiveError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}
