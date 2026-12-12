/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

import {
    ANTLRErrorListener as AEL, type ATNConfigSet, type ATNSimulator, type BitSet, type Parser,
    type RecognitionException, type Recognizer, type Token,
} from "./antlr4-runtime";

import type { IParserErrorInfo } from "../misc/types";

const antlrErrorListener = AEL.extend<AEL>("AEL", {});

export class SimpleErrorListener extends antlrErrorListener {
    public constructor(private errors: IParserErrorInfo[]) {
        super();
    }

    public override syntaxError(_recognizer: Recognizer<ATNSimulator>, offendingSymbol: Token | null, line: number,
        charPositionInLine: number, message: string, _e: RecognitionException | null): void {

        const start = offendingSymbol?.getStartIndex() ?? 0;
        const stop = offendingSymbol?.getStopIndex() ?? start;

        this.errors.push({
            message,
            tokenType: offendingSymbol?.getType() ?? 0,
            charOffset: start,
            line,
            offset: charPositionInLine,
            length: stop - start + 1,
        });
    }

    public override reportAmbiguity(_recognizer: Parser, /*dfa: DFA,*/ _startIndex: number, _stopIndex: number,
        _exact: boolean, _ambigAlts: BitSet, _configs: ATNConfigSet): void {
        // Only syntax errors are collected.
    }

    public override reportAttemptingFullContext(_recognizer: Parser, /*dfa: DFA,*/ _startIndex: number,
        _stopIndex: number, _conflictingAlts: BitSet, _configs: ATNConfigSet): void {
        // Only syntax errors are collected.
    }

    public override reportContextSensitivity(_recognizer: Parser, /*dfa: DFA,*/ _startIndex: number,
        _stopIndex: number, _prediction: number, _configs: ATNConfigSet): void {
        // Only syntax errors are collected.
    }

}
