import nock from "nock";
import { TokenModule } from "../../modules/Token.module";
import { Token, TokenScopeType } from "../../models";

describe("Request service test", () => {
  const token = new Token("token1", [TokenScopeType.EMAIL_FULL, TokenScopeType.ANALYTICS_FULL], "domain_id_test");
  const tokenModule = new TokenModule("test_key", "http://test.com");

  it("exception", async () => {
    nock("http://test.com").post("/token").reply(500, { key1: "test_exception" }, { header1: "test_exp" });
    try {
      await tokenModule.create(token);
      expect(true).toBeFalsy();
    } catch (e) {
      const exception = e as any;
      expect(exception.headers).toMatchObject({ header1: "test_exp", "content-type": "application/json" });
      expect(exception.body).toMatchObject({ key1: "test_exception" });
      expect(exception.statusCode).toBe(500);
    }
  });
  it("sends the API key, Accept header and a JSON body", async () => {
    const scope = nock("http://test.com", {
      reqheaders: {
        authorization: "Bearer test_key",
        accept: "application/json",
        "content-type": "application/json",
      },
    })
      .post("/token", (body) => body.name === "token1" && body.domain_id === "domain_id_test")
      .reply(202, { data: { id: "token_id" } });

    const response = await tokenModule.create(token);

    expect(scope.isDone()).toBe(true);
    expect(response.statusCode).toBe(202);
    expect(response.body).toEqual({ data: { id: "token_id" } });
  });

  it("does not send a body or Content-Type on GET", async () => {
    const scope = nock("http://test.com", { badheaders: ["content-type"] })
      .get("/token/token_id", (body) => body === "" || body === undefined)
      .reply(200, { data: {} });

    await tokenModule.single("token_id");

    expect(scope.isDone()).toBe(true);
  });

  it("returns a non-JSON body as text", async () => {
    nock("http://test.com").delete("/token/token_id").reply(200, "OK", { "content-type": "text/plain" });

    const response = await tokenModule.delete("token_id");

    expect(response.body).toBe("OK");
  });

  it("rethrows network errors", async () => {
    nock("http://test.com").get("/token/token_id").replyWithError("socket hang up");

    await expect(tokenModule.single("token_id")).rejects.toThrow();
  });
});
