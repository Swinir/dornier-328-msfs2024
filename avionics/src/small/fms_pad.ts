/** The scratch pad, the bottom line: where the keys write, and where messages show (AOM volume 2, PDF pages 918 and
 * 920). A message hides the entry, which comes back when the message is cleared. */
export const DELETE = "*DELETE*";
/** As many letters as fit beside the brackets. */
const LONG = 22;
/** CLR held for half a second goes on clearing; the pace is an estimate. */
const WAIT = 0.5, PACE = 0.1;

export class Pad {
  entry = "";
  /** What waits to be read; the last one that came shows first (PDF page 925). */
  private readonly messages: string[] = [];
  private held = 0;

  get message(): string {
    return this.messages[this.messages.length - 1] ?? "";
  }

  say(words: string): void {
    if (words !== this.message) this.messages.push(words);
  }

  write(letter: string): void {
    this.messages.length = 0;
    if (/^\*.*\*$/.test(this.entry)) this.entry = "";
    // One key for both signs: a second push changes the sign (estimate).
    if (letter === "-" && this.entry.endsWith("-")) this.entry = this.entry.slice(0, -1) + "+";
    else if (letter === "-" && this.entry.endsWith("+")) this.entry = this.entry.slice(0, -1) + "-";
    else if (this.entry.length < LONG) this.entry += letter;
  }

  delete(): void {
    if (!this.message) this.entry = DELETE;
  }

  /** CLR: a message, a whole entry with a star in front, or else the last letter. */
  clear(): void {
    if (this.message) this.messages.pop();
    else if (/^[*#]/.test(this.entry)) this.entry = "";
    else this.entry = this.entry.slice(0, -1);
  }

  /** Called at every picture with the state of the CLR key; the first letter goes with the push itself. */
  hold(down: boolean, seconds: number): void {
    this.held = down ? this.held + seconds : 0;
    while (this.held > WAIT + PACE) {
      this.held -= PACE;
      this.clear();
    }
  }
}
