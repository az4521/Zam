declare module "libheif-js/libheif-wasm/libheif-bundle.mjs" {
    export interface HeifImage {
        get_width(): number;
        get_height(): number;
        display(
            imageData: {
                data: Uint8ClampedArray;
                width: number;
                height: number;
            },
            cb: (
                displayData: {
                    data: Uint8ClampedArray;
                    width: number;
                    height: number;
                } | null,
            ) => void,
        ): void;
        free?: () => void;
    }

    export interface HeifDecoder {
        decode(data: Uint8Array): HeifImage[];
        free?: () => void;
    }

    export interface LibheifModule {
        HeifDecoder: new () => HeifDecoder;
    }

    export default function libheifFactory(
        opts?: Record<string, unknown>,
    ): LibheifModule | Promise<LibheifModule>;
}
