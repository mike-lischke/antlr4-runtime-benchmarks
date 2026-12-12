/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

import { ErrorListener, type Token } from "antlr4";
import type { IParserErrorInfo } from "../misc/types";

export class SimpleErrorListener extends ErrorListener<Token | number> {
    public constructor(private errors: IParserErrorInfo[]) {
        super();
    }

    public override syntaxError(_recognizer: unknown, offendingSymbol: Token | number | null,
        line: number, column: number, message: string): void {

        const token = typeof offendingSymbol === "number" ? null : offendingSymbol;
        this.errors.push({
            message,
            tokenType: token?.type ?? 0,
            charOffset: token?.start ?? 0,
            line,
            offset: column,
            length: (token?.stop ?? 0) - (token?.start ?? 0) + 1,
        });
    }
}
