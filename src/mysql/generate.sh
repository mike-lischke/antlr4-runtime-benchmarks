# Generates the MySQL parser + lexer files for the benchmarks.
# Run from this folder. The generated recognizers land in ../../target-src/mysql.

# C++
java -jar ../../antlr/antlr-4.13.2-complete.jar \
    -Dlanguage=Cpp -o ../../target-src/mysql/antlr4-cpp -no-visitor -no-listener -package parsers \
    -Xexact-output-dir -Werror \
    ../../target-src/mysql/antlr4-cpp/MySQLLexer.g4 ../../target-src/mysql/antlr4-cpp/MySQLParser.g4

# WebAssembly
java -jar ../../antlr/antlr4-4.13.1-SNAPSHOT-complete.jar \
    -Dlanguage=TypeScript -o ../../target-src/mysql/antlr4wasm -no-visitor -no-listener -package antlr4 \
    -Xexact-output-dir -Werror \
    ../../target-src/mysql/antlr4wasm/MySQLLexer.g4 ../../target-src/mysql/antlr4wasm/MySQLParser.g4

# Old TypeScript
java -jar ../../antlr/antlr-4.13.2-complete.jar \
    -Dlanguage=TypeScript -o ../../target-src/mysql/antlr4 -no-visitor -no-listener -package antlr4 \
    -Xexact-output-dir -Werror \
    ../../target-src/mysql/antlr4/MySQLLexer.g4 ../../target-src/mysql/antlr4/MySQLParser.g4

# New TypeScript
antlr4ng \
    -Dlanguage=TypeScript -o ../../target-src/mysql/antlr4ng -no-visitor -no-listener -package antlr4 \
    -Xexact-output-dir -Werror \
    ../../target-src/mysql/antlr4ng/MySQLLexer.g4 ../../target-src/mysql/antlr4ng/MySQLParser.g4

# antlr4ts
antlr4ts \
    -o ../../target-src/mysql/antlr4ts -no-visitor -no-listener -package antlr4 \
    -Xexact-output-dir -Werror \
    ../../target-src/mysql/antlr4ts/MySQLLexer.g4 ../../target-src/mysql/antlr4ts/MySQLParser.g4
