/** A page as plain data, and how it becomes elements. What a page shows is worked out as a tree of nodes, so that it
 * can be tested with Node alone; `Shown` then changes only those elements that differ from the last picture. */

export interface Node {
  readonly tag: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly (Node | string)[];
}
type Child = Node | string | false | undefined | readonly Child[];
type Attributes = Readonly<Record<string, string | number | false | undefined>>;

function flat(children: readonly Child[], into: (Node | string)[] = []): (Node | string)[] {
  for (const child of children) {
    if (Array.isArray(child)) flat(child, into);
    else if (child || child === "") into.push(child as Node | string);
  }
  return into;
}

/** A node. Attributes and children that are false or undefined are left out. */
export function h(tag: string, attributes: Attributes = {}, ...children: Child[]): Node {
  const kept: Record<string, string> = {};
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== false) kept[name] = String(value);
  }
  return { tag, attributes: kept, children: flat(children) };
}

/** The nodes of a tree from the top down. */
export function* all(node: Node): Generator<Node> {
  yield node;
  for (const child of node.children) if (typeof child !== "string") yield* all(child);
}

/** The words in it. */
export function words(node: Node): string[] {
  const found: string[] = [];
  for (const child of node.children) found.push(...typeof child === "string" ? [child] : words(child));
  return found;
}

const SVG = "http://www.w3.org/2000/svg";

function make(node: Node | string, inside: Element): Element | Text {
  if (typeof node === "string") return document.createTextNode(node);
  const drawn = node.tag === "svg" || inside.namespaceURI === SVG;
  const made = drawn ? document.createElementNS(SVG, node.tag) : document.createElement(node.tag);
  for (const [name, value] of Object.entries(node.attributes)) made.setAttribute(name, value);
  for (const child of node.children) made.appendChild(make(child, made));
  return made;
}

function change(parent: Element, element: ChildNode, old: Node | string, next: Node | string): void {
  if (typeof old === "string" || typeof next === "string" || old.tag !== next.tag) {
    if (old === next) return;
    if (typeof old === "string" && typeof next === "string") element.nodeValue = next;
    else parent.replaceChild(make(next, parent), element);
    return;
  }
  const target = element as Element;
  for (const name of Object.keys(old.attributes)) if (!(name in next.attributes)) target.removeAttribute(name);
  for (const [name, value] of Object.entries(next.attributes)) {
    if (old.attributes[name] !== value) target.setAttribute(name, value);
  }
  const shared = Math.min(old.children.length, next.children.length);
  while (target.childNodes.length > next.children.length) target.removeChild(target.lastChild!);
  for (let i = 0; i < shared; i++) change(target, target.childNodes[i], old.children[i], next.children[i]);
  for (const child of next.children.slice(shared)) target.appendChild(make(child, target));
}

/** A tree on the glass. */
export class Shown {
  private last?: Node;
  private readonly place: Element;

  constructor(place: Element) {
    this.place = place;
  }

  show(next: Node): void {
    if (this.last) change(this.place, this.place.firstChild!, this.last, next);
    else this.place.appendChild(make(next, this.place));
    this.last = next;
  }
}

/** The name in `data-press` of what was tapped, or of what it is part of. */
export function pressed(target: EventTarget | null): string | undefined {
  for (let at = target as (globalThis.Node | null); at; at = at.parentNode) {
    const name = (at as Element).getAttribute?.("data-press");
    if (name) return name;
  }
  return undefined;
}
