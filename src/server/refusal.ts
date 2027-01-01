/** A request the rules do not allow. The message is written for the person at the screen. */
export class Refusal extends Error {
  constructor(readonly status: 400 | 401 | 403 | 404 | 409 | 422 | 429 | 502, message: string) {
    super(message);
  }
}
