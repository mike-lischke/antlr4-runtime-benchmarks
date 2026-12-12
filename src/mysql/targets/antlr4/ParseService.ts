/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

import {
    BailErrorStrategy, CharStreams, CommonTokenStream, type ErrorStrategy, PredictionMode,
} from "antlr4";

import { IParserErrorInfo, type IParseService } from "../misc/types.js";
import MySQLLexer from "./MySQLLexer.js";
import MySQLParser from "./MySQLParser.js";
import { SimpleErrorListener } from "./SimpleErrorListener.js";

// A list of character sets supported by MySQL. These are used for the lexer to handle string repertoires.
const charSets = new Set<string>([
    "_big5", "_dec8", "_cp850", "_hp8", "_koi8r", "_latin1", "_latin2", "_swe7", "_ascii", "_ujis",
    "_sjis", "_hebrew", "_tis620", "_euckr", "_koi8u", "_gb18030", "_gb2312", "_greek", "_cp1250", "_gbk",
    "_latin5", "_armscii8", "_utf8", "_ucs2", "_cp866", "_keybcs2", "_macce", "_macroman", "_cp852", "_latin7",
    "_cp1251", "_cp1256", "_cp1257", "_binary", "_geostd8", "_cp932", "_eucjpms", "_utf8mb4", "_utf16", "_utf32",
]);

export class ParseService implements IParseService {
    private errors: IParserErrorInfo[] = [];
    private errorListener: SimpleErrorListener;

    private text = "";
    private serverVersion = 0;
    private sqlMode = "";

    public constructor() {
        this.errorListener = new SimpleErrorListener(this.errors);
    }

    public errorCheck(): boolean {
        this.startParsing(this.text, true, this.serverVersion, this.sqlMode);

        return this.errors.length === 0;
    }

    /**
     * Returns a collection of errors from the last parser run. The start position is offset by the given
     * value (used to adjust error position in a larger context).
     *
     * @param offset The character offset to add for each error.
     *
     * @returns The updated error list from the last parse run.
     */
    public errorsWithOffset(offset: number): IParserErrorInfo[] {
        const result: IParserErrorInfo[] = [...this.errors];
        result.forEach((error: IParserErrorInfo) => {
            error.charOffset += offset;
        });

        return result;
    }

    public tokenize(text: string, serverVersion: number, sqlMode: string): void {
        this.text = text;
        this.serverVersion = serverVersion;
        this.sqlMode = sqlMode;

        /*
        We cannot take separate lexing into account here, because we cannot reset the token stream and have
        to create everything from scratch for each run.

        const stream = CharStreams.fromString(text);
        const lexer = new MySQLLexer(stream);
        const tokenStream = new CommonTokenStream(lexer);
        lexer.serverVersion = serverVersion;
        lexer.sqlModeFromString(sqlMode);
        lexer.charSets = charSets;
        lexer.removeErrorListeners();
        lexer.addErrorListener(this.errorListener);

        tokenStream.fill();
        */
    }

    public clearDFA(): void {
        // Not supported in this runtime.
        //this.lexer._interp.clearDFA();
        //this.parser._interp.clearDFA();
    }

    private startParsing(text: string, fast: boolean, serverVersion: number, sqlMode: string): void {
        this.errors = [];

        // We have to create everything from scratch for each run, because we cannot reset the token stream
        // (which would be the better way to do it, like in the other runtimes).
        // This makes parsing slower than it could be and we cannot separate parsing and lexing times.
        const stream = CharStreams.fromString(text);
        const lexer = new MySQLLexer(stream);
        const tokenStream = new CommonTokenStream(lexer);
        const parser = new MySQLParser(tokenStream);
        lexer.removeErrorListeners();
        lexer.addErrorListener(this.errorListener);

        lexer.serverVersion = serverVersion;
        lexer.sqlModeFromString(sqlMode);
        lexer.charSets = charSets;

        //this.parser.removeParseListeners();
        parser.removeErrorListeners();
        parser.addErrorListener(this.errorListener);
        parser.buildParseTrees = !fast;

        parser.serverVersion = serverVersion;
        parser.sqlModes = lexer.sqlModes;

        // The runtime accepts the ErrorStrategy contract; DefaultErrorStrategy implements it structurally.
        const errorStrategy: Pick<ErrorStrategy, keyof ErrorStrategy> = new BailErrorStrategy();
        parser._errHandler = errorStrategy;
        parser._interp.predictionMode = PredictionMode.SLL;

        parser.query();
    }

}
