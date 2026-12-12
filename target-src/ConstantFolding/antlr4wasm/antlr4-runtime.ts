/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

/**
 * Loads the WebAssembly module that contains the complete constant folding parser and exposes its service.
 *
 * The module is an ES module built by `build.sh` with emscripten. It is imported once at load time, so the whole
 * parser (recognizers and the C++ runtime) lives inside the WebAssembly instance and the JavaScript side only
 * forwards the benchmark calls.
 */

import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The parse service as it is exposed by the module. */
export interface IWasmConstantFoldingService {
    /** Lets the tokenizer read all tokens of the given text. */
    tokenize(text: string): void;

    /** Parses the loaded tokens and reports whether the input was error free. */
    errorCheck(): boolean;

    /** The errors of the last parse run, one "line &lt;line>:&lt;column> &lt;message>" entry per line. */
    lastError(): string;

    /** Drops all cached DFA states. */
    clearDFA(): void;

    /** Releases the C++ service; the instance itself is unusable afterwards. */
    destroy(): void;

    /** Frees the JavaScript side handle of the embind object. */
    delete(): void;
}

type ServiceConstructor = new () => IWasmConstantFoldingService;

const modulePath = join(dirname(fileURLToPath(import.meta.url)), "../../../benchmarks/ConstantFolding/antlr4wasm",
    "constant-folding-wasm.js");
const factory = await import(pathToFileURL(modulePath).href) as {
    default: () => Promise<Record<"ConstantFoldingWasmService", ServiceConstructor>>;
};
const module = await factory.default();

/**
 * Creates a parse service inside the loaded module.
 *
 * @returns A new service instance; the owner has to call `destroy()` and `delete()` when it is done with it.
 */
export const createService = (): IWasmConstantFoldingService => {
    return new module.ConstantFoldingWasmService();
};
