/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

import { type IParseService, type IParserErrorInfo } from "../misc/types.js";
import { createService, type IWasmMySqlService } from "./antlr4-runtime.js";

/** The error format of the C++ error listener: "line <line>:<column> <message>". */
const errorPattern = /^line (\d+):(\d+) (.*)$/;

/**
 * Parse service of the WebAssembly target. Everything the parser does happens inside the module, so this class
 * only forwards the calls and translates the collected error text back into the error list of the benchmark.
 */
export class ParseService implements IParseService {
    private service: IWasmMySqlService = createService();

    // The values the module is currently configured for. Changing them is rare, so it is only forwarded on demand.
    private serverVersion = 0;
    private sqlMode = "";

    public tokenize(text: string, serverVersion: number, sqlMode: string): void {
        if (serverVersion !== this.serverVersion || sqlMode !== this.sqlMode) {
            this.service.configure(serverVersion, sqlMode);
            this.serverVersion = serverVersion;
            this.sqlMode = sqlMode;
        }

        this.service.tokenize(text);
    }

    public errorCheck(): boolean {
        return this.service.errorCheck();
    }

    public errorsWithOffset(offset: number): IParserErrorInfo[] {
        const errors = this.service.lastError();
        if (errors.length === 0) {
            return [];
        }

        return errors.split("\n").map((entry) => {
            const match = errorPattern.exec(entry);

            return {
                message: match ? match[3] : entry,
                tokenType: 0,
                charOffset: offset,
                line: match ? Number(match[1]) : 0,
                offset: match ? Number(match[2]) : 0,
                length: 0,
            };
        });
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
