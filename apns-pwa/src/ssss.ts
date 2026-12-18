import { decodeRecoveryKey } from "matrix-js-sdk/lib/crypto-api/recovery-key.js";
import { deriveRecoveryKeyFromPassphrase } from "matrix-js-sdk/lib/crypto-api/key-passphrase.js";
import decryptAESSecretStorageItem from "matrix-js-sdk/lib/utils/decryptAESSecretStorageItem.js";
import encryptAESSecretStorageItem from "matrix-js-sdk/lib/utils/encryptAESSecretStorageItem.js";
import type { MxFetchFn } from "./types";

export interface SecretStoragePassphraseInfo {
    algorithm?: string;
    salt?: string;
    iterations?: number;
    bits?: number;
}

export interface SecretStorageKeyInfo {
    algorithm?: string;
    iv?: string;
    mac?: string;
    passphrase?: SecretStoragePassphraseInfo;
}

export interface SecretStorageInspection {
    available: boolean;
    keyId: string | null;
    keyInfo: SecretStorageKeyInfo | null;
    hasPassphrase: boolean;
}

export interface UnlockedSecrets {
    masterKey: string | null;
    selfSigningKey: string | null;
    userSigningKey: string | null;
    backupKey: string | null;
}

function stripTrailingEquals(s: string): string {
    return s.replace(/=+$/, "");
}

async function fetchAccountData(
    mxFetch: MxFetchFn,
    userId: string,
    type: string,
): Promise<Record<string, unknown> | null> {
    const path = `/_matrix/client/v3/user/${encodeURIComponent(userId)}/account_data/${encodeURIComponent(type)}`;
    const res = await mxFetch(path);
    if (res.status === 404) return null;
    if (!res.ok) {
        throw new Error(
            `Failed to read account data ${type} (HTTP ${res.status})`,
        );
    }
    const json = await res.json();
    return json && typeof json === "object"
        ? (json as Record<string, unknown>)
        : null;
}

export async function inspectSecretStorage(
    mxFetch: MxFetchFn,
    userId: string,
): Promise<SecretStorageInspection> {
    const def = await fetchAccountData(
        mxFetch,
        userId,
        "m.secret_storage.default_key",
    );
    const keyId =
        def && typeof def.key === "string" && def.key ? def.key : null;
    if (!keyId) {
        return {
            available: false,
            keyId: null,
            keyInfo: null,
            hasPassphrase: false,
        };
    }

    const keyInfo = (await fetchAccountData(
        mxFetch,
        userId,
        `m.secret_storage.key.${keyId}`,
    )) as SecretStorageKeyInfo | null;

    if (!keyInfo) {
        return {
            available: false,
            keyId,
            keyInfo: null,
            hasPassphrase: false,
        };
    }

    const hasPassphrase = keyInfo.passphrase?.algorithm === "m.pbkdf2";
    return {
        available: true,
        keyId,
        keyInfo,
        hasPassphrase,
    };
}

export async function verifySecretStorageKey(
    rawKey: Uint8Array<ArrayBuffer>,
    keyInfo: SecretStorageKeyInfo,
): Promise<void> {
    if (
        keyInfo.algorithm &&
        keyInfo.algorithm !== "m.secret_storage.v1.aes-hmac-sha2"
    ) {
        throw new Error(
            `Unsupported secret storage algorithm: ${keyInfo.algorithm}`,
        );
    }
    if (
        typeof keyInfo.iv === "string" &&
        keyInfo.iv &&
        typeof keyInfo.mac === "string" &&
        keyInfo.mac
    ) {
        const check = await encryptAESSecretStorageItem(
            "\0".repeat(32),
            rawKey,
            "",
            keyInfo.iv,
        );
        if (
            stripTrailingEquals(check.mac) !== stripTrailingEquals(keyInfo.mac)
        ) {
            throw new Error("Recovery key or passphrase does not match.");
        }
    }
}

async function decryptNamedSecret(
    mxFetch: MxFetchFn,
    userId: string,
    keyId: string,
    rawKey: Uint8Array<ArrayBuffer>,
    secretName: string,
): Promise<string | null> {
    const doc = await fetchAccountData(mxFetch, userId, secretName);
    if (!doc || typeof doc.encrypted !== "object" || !doc.encrypted) {
        return null;
    }
    const encryptedMap = doc.encrypted as Record<string, unknown>;
    const payload = encryptedMap[keyId] as
        { iv?: string; ciphertext?: string; mac?: string } | undefined;
    if (
        !payload ||
        typeof payload.iv !== "string" ||
        typeof payload.ciphertext !== "string" ||
        typeof payload.mac !== "string"
    ) {
        return null;
    }
    const plaintext = await decryptAESSecretStorageItem(
        {
            iv: payload.iv,
            ciphertext: payload.ciphertext,
            mac: payload.mac,
        },
        rawKey,
        secretName,
    );
    return plaintext.trim() || null;
}

export async function unlockSecretStorage(
    mxFetch: MxFetchFn,
    userId: string,
    input: { recoveryKey?: string; passphrase?: string },
): Promise<UnlockedSecrets> {
    const inspection = await inspectSecretStorage(mxFetch, userId);
    if (!inspection.available || !inspection.keyId || !inspection.keyInfo) {
        throw new Error(
            "Secret storage (4S) is not set up on this account. Use device verification instead.",
        );
    }

    const recoveryKeyInput = input.recoveryKey?.trim() ?? "";
    const passphraseInput = input.passphrase ?? "";

    let rawKey: Uint8Array<ArrayBuffer>;
    if (recoveryKeyInput) {
        try {
            rawKey = decodeRecoveryKey(
                recoveryKeyInput.replace(/\s+/g, " "),
            ) as Uint8Array<ArrayBuffer>;
        } catch {
            throw new Error(
                "That does not look like a valid Matrix recovery key.",
            );
        }
    } else if (passphraseInput) {
        const pp = inspection.keyInfo.passphrase;
        if (
            !pp ||
            pp.algorithm !== "m.pbkdf2" ||
            typeof pp.salt !== "string" ||
            typeof pp.iterations !== "number"
        ) {
            throw new Error(
                "This account uses a recovery key rather than a passphrase.",
            );
        }
        rawKey = (await deriveRecoveryKeyFromPassphrase(
            passphraseInput,
            pp.salt,
            pp.iterations,
            pp.bits ?? 256,
        )) as Uint8Array<ArrayBuffer>;
    } else {
        throw new Error("Enter a recovery key or passphrase.");
    }

    await verifySecretStorageKey(rawKey, inspection.keyInfo);

    const keyId = inspection.keyId;
    const [masterKey, selfSigningKey, userSigningKey, backupKey] =
        await Promise.all([
            decryptNamedSecret(
                mxFetch,
                userId,
                keyId,
                rawKey,
                "m.cross_signing.master",
            ).catch(() => null),
            decryptNamedSecret(
                mxFetch,
                userId,
                keyId,
                rawKey,
                "m.cross_signing.self_signing",
            ).catch(() => null),
            decryptNamedSecret(
                mxFetch,
                userId,
                keyId,
                rawKey,
                "m.cross_signing.user_signing",
            ).catch(() => null),
            decryptNamedSecret(
                mxFetch,
                userId,
                keyId,
                rawKey,
                "m.megolm_backup.v1",
            ).catch(() => null),
        ]);

    return {
        masterKey,
        selfSigningKey,
        userSigningKey,
        backupKey,
    };
}
