/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

import type { ANTLRErrorListener, Token } from "antlr4ts";

import type { IParserErrorInfo } from "../misc/types";

export class SimpleErrorListener implements ANTLRErrorListener<Token | number> {
    public constructor(private errors: IParserErrorInfo[]) {
    }

    public syntaxError(_recognizer: unknown, offendingSymbol: Token | number | undefined,
        line: number, column: number, message: string): void {

        const token = typeof offendingSymbol === "number" ? undefined : offendingSymbol;
        this.errors.push({
            message,
            tokenType: token?.type ?? 0,
            charOffset: token?.startIndex ?? 0,
            line,
            offset: column,
            length: token ? token.stopIndex - token.startIndex + 1 : 0,
        });
    }
}
