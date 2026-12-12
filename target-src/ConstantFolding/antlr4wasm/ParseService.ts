/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

import { type IParseService } from "../misc/types.js";
import { createService, type IWasmConstantFoldingService } from "./antlr4-runtime.js";

/**
 * Parse service of the WebAssembly target. Everything the parser does happens inside the module, so this class
 * only forwards the calls.
 */
export class ParseService implements IParseService {
    private service: IWasmConstantFoldingService = createService();

    public tokenize(text: string): void {
        this.service.tokenize(text);
    }

    public errorCheck(): boolean {
        const result = this.service.errorCheck();
        if (!result) {
            console.error("wasm parse error:", this.service.lastError());
        }

        return result;
    }

    public clearDFA(): void {
        this.service.clearDFA();
    }

    /** Releases the C++ service inside the module. */
    public cleanup(): void {
        this.service.destroy();
        this.service.delete();
    }
}
