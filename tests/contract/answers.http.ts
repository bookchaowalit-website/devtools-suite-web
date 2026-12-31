import { expect, test, type APIResponse } from "@playwright/test";
import Ajv from "ajv";
import { send } from "../http";
import schema from "./answers.schema.json";

// What callers read. A change to a shape fails here until answers.schema.json says so.
const ajv = new Ajv({ allErrors: true, allowUnionTypes: true }).addSchema(schema);

function check(value: unknown, name: keyof typeof schema.definitions) {
  const valid = ajv.validate(`answers#/definitions/${name}`, value);
  expect(valid, `${name}: ${ajv.errorsText()} in ${JSON.stringify(value).slice(0, 500)}`).toBe(true);
}

async function matches(response: APIResponse, name: keyof typeof schema.definitions) {
  const body = await response.json();
  check(body, name);
  return body;
}

const call = (method: string, params?: object) => ({ jsonrpc: "2.0", id: 1, method, params });

const M = "/api/snippets/mcp";
const run = async (request: Parameters<typeof send>[0], name: string, args?: object) =>
  matches(await send(request, M, call("tools/call", { name, arguments: args })), "toolResult");

test("the MCP answers keep their shapes", async ({ request }) => {
  await matches(await send(request, M, call("initialize")), "initialize");
  await matches(await send(request, M, call("tools/list")), "toolList");
  const all = JSON.parse((await run(request, "get_all")).result.content[0].text);
  check(all, "snippets");
  check(JSON.parse((await run(request, "get_by_id", { id: all[0].id })).result.content[0].text), "snippet");
  expect((await run(request, "get_by_id", { id: "nope" })).result.isError).toBe(true);
});

test("MCP errors keep their shape", async ({ request }) => {
  for (const body of ["{", "[]", call("nope"), call("tools/call", { name: "nope" }), call("tools/call", { name: "search" })]) {
    await matches(await send(request, M, body), "failure");
  }
});
