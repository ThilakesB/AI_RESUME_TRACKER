import { test } from "node:test";
import assert from "node:assert/strict";
import { StaticModel } from "mini-semantic-search";
import { rank } from "../src/rank.ts";

const model = await StaticModel.load();
const rows = [
  "Analog Electrical Engineer",
  "Machine Learning Scientist",
  "Machine Learning Researcher",
].map((title, i) => ({
  title,
  company: "Employer",
  url: String(i),
  location: i === 2 ? "Cambridge, MA" : "London, UK",
  degrees: [i === 2 ? "PhD" : "Bachelor's"],
  posted: 1,
  category: i ? "AI/ML/Data" : "Hardware",
}));
const watch = {
  goal: "",
  location: "",
  degree: "",
  hidden: [],
  similar: "",
  resume: "selected",
};
const text =
  "Machine learning scientist developing deep neural networks for data analysis.";
const find = (settings = {}, profile = text) =>
  rank(model, { rows, text: profile, watch: { ...watch, ...settings } }).map(
    (h) => h.item.url,
  );

test("a different resume changes the top recommendation", () => {
  assert.equal(find()[0], "1");
  assert.equal(
    find(
      {},
      "Electrical engineer designing analog circuits for semiconductor devices.",
    )[0],
    "0",
  );
});
test("feedback and location and degree constraints exclude otherwise relevant roles", () => {
  assert.ok(find().includes("2"));
  assert.deepEqual(find({ degree: "PhD" }), ["2"]);
  assert.deepEqual(find({ location: "London", degree: "PhD" }), []);
  assert.ok(!find({ hidden: ["1"] }).includes("1"));
  assert.deepEqual(find({}, ""), []);
});
