/** Cutting Microsoft's framework down to what a page needs. The framework itself is not there in a test: a small text
 * in its form stands for it. */
import assert from "node:assert/strict";
import { test } from "node:test";
// @ts-ignore: a tool, without types
import { pick } from "../tools/framework.mjs";

const TEXT = `/** A comment that names Lost. */
class Base {
    get() { return 1; }
}
class Wanted extends Base {
    /** Uses Lost, says this comment. */
    kind() { return Kind.One + this.Lost; }
}
Wanted.table = [
    helper(1),
];
var Kind;
(function (Kind) {
    Kind[Kind["One"] = 0] = "One";
})(Kind || (Kind = {}));
function helper(x) { return { ...Spread, x }; }
const Spread = {};
class Lost {
}
Lost.made = new Lost();
SimVar.GetSimVarValue = () => Wanted;
export { Base, Kind, Lost, Wanted };
`;

test("what the wanted name leads to stays, the rest goes, and the simulator's own objects are left alone", () => {
  const cut: string = pick(TEXT, ["Wanted"]);
  for (const one of ["class Base", "class Wanted", "Wanted.table", "(function (Kind)", "function helper",
    "const Spread"]) {
    assert.ok(cut.includes(one), one);
  }
  for (const one of ["class Lost", "Lost.made", "SimVar", "comment"]) assert.ok(!cut.includes(one), one);
  assert.match(cut, /export \{ Wanted \};\n$/);
});

test("a name that is not there and a statement of another form stop the build", () => {
  assert.throws(() => pick(TEXT, ["Gone"]), /has no Gone/);
  assert.throws(() => pick("import x from 'y';\n", ["x"]), /unknown form/);
});
