# Generates the constant folding parser + lexer files for the benchmarks.
# Run from this folder. The generated recognizers land in ../../target-src/ConstantFolding.

# C++ (also the input of the WebAssembly target, which compiles these sources with emscripten)
java -jar ../../antlr/antlr-4.13.2-complete.jar \
    -Dlanguage=Cpp -o ../../target-src/ConstantFolding/antlr4-cpp -no-visitor -no-listener -package parsers \
    -Xexact-output-dir -Werror \
    ../../target-src/ConstantFolding/P.g4

# ANTLR4 main TypeScript
java -jar ../../antlr/antlr-4.13.2-complete.jar \
    -Dlanguage=TypeScript -o ../../target-src/ConstantFolding/antlr4 -no-visitor -no-listener -package antlr4 \
    -Xexact-output-dir -Werror \
    ../../target-src/ConstantFolding/P.g4

# antlr4ng
antlr4ng \
    -Dlanguage=TypeScript -o ../../target-src/ConstantFolding/antlr4ng -no-visitor -no-listener -package antlr4 \
    -Xexact-output-dir -Werror \
    ../../target-src/ConstantFolding/P.g4

# antlr4ts
antlr4ts \
    -o ../../target-src/ConstantFolding/antlr4ts -no-visitor -no-listener -package antlr4 \
    -Xexact-output-dir -Werror \
    ../../target-src/ConstantFolding/P.g4
