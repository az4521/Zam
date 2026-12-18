export interface PwaOAuthConfig {
    clientId: string;
    issuer: string;
    tokenEndpoint: string;
    revocationEndpoint: string | null;
}

export interface PwaAccountRecord {
    userId: string;
    homeserverUrl: string;
    accessToken: string;
    refreshToken?: string | null;
    accessTokenExpiresAt?: number | null;
    deviceId: string;
    pushTag: string;
    pushkey?: string;
    oauth?: PwaOAuthConfig;
    e2eeInitialized?: boolean;
    e2eeVerified?: boolean;
    hasBackupKey?: boolean;
    backupVersion?: string | null;
}

export type MxFetchFn = (path: string, init?: RequestInit) => Promise<Response>;

export interface CryptoStatusResult {
    initialized: boolean;
    verified: boolean;
    hasBackupKey: boolean;
    backupVersion: string | null;
}

export interface SasEmojiItem {
    symbol: string;
    description: string;
}

export interface SasVerificationCallbacks {
    onStage: (message: string) => void;
    onEmojis: (emojis: SasEmojiItem[]) => void;
    onDone: (result: CryptoStatusResult) => void;
    onError: (message: string) => void;
}

export interface SasVerificationController {
    confirm: () => Promise<void>;
    cancel: () => Promise<void>;
}
