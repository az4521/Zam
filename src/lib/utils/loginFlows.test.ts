import { describe, expect, it } from "vitest";
import type { LoginFlow } from "matrix-js-sdk";
import { parseLoginFlows } from "./loginFlows";

describe("parseLoginFlows", () => {
    it("reports password-only servers", () => {
        expect(parseLoginFlows([{ type: "m.login.password" }])).toEqual({
            password: true,
            loginToken: false,
            sso: null,
        });
    });

    it("reads SSO providers and skips malformed ones", () => {
        const flows = [
            { type: "m.login.password" },
            {
                type: "m.login.sso",
                identity_providers: [
                    { id: "oidc-github", name: "GitHub", brand: "github" },
                    { id: "", name: "Broken" },
                    { name: "No id" },
                ],
            },
            { type: "m.login.token" },
        ] as LoginFlow[];
        expect(parseLoginFlows(flows)).toEqual({
            password: true,
            loginToken: false,
            sso: {
                loginType: "sso",
                providers: [
                    { id: "oidc-github", name: "GitHub", brand: "github" },
                ],
                preferred: false,
            },
        });
    });

    it("flags OIDC-native servers (MSC3824) that prefer SSO", () => {
        const stable = parseLoginFlows([
            { type: "m.login.sso", oauth_aware_preferred: true },
        ] as LoginFlow[]);
        expect(stable.password).toBe(false);
        expect(stable.sso).toEqual({
            loginType: "sso",
            providers: [],
            preferred: true,
        });
        const unstable = parseLoginFlows([
            {
                type: "m.login.sso",
                "org.matrix.msc3824.delegated_oidc_compatibility": true,
            },
        ] as LoginFlow[]);
        expect(unstable.sso?.preferred).toBe(true);
    });

    it("falls back to CAS when m.login.sso is absent", () => {
        expect(
            parseLoginFlows([{ type: "m.login.cas" }] as LoginFlow[]).sso
                ?.loginType,
        ).toBe("cas");
    });

    it("offers token login only when get_login_token is true", () => {
        expect(
            parseLoginFlows([
                { type: "m.login.password" },
                { type: "m.login.token", get_login_token: true },
            ] as unknown as LoginFlow[]).loginToken,
        ).toBe(true);
        expect(
            parseLoginFlows([{ type: "m.login.token" }] as LoginFlow[])
                .loginToken,
        ).toBe(false);
        expect(
            parseLoginFlows([
                { type: "m.login.token", get_login_token: false },
            ] as unknown as LoginFlow[]).loginToken,
        ).toBe(false);
        // Token login alongside SSO still reports the SSO branch.
        const withSso = parseLoginFlows([
            { type: "m.login.sso" },
            { type: "m.login.token", get_login_token: true },
        ] as unknown as LoginFlow[]);
        expect(withSso.loginToken).toBe(true);
        expect(withSso.sso?.loginType).toBe("sso");
    });
});
