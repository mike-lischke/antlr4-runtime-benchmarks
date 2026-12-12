/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

/**
 * Embind wrapper that exposes the C++ parse service to JavaScript.
 *
 * The complete parser is compiled into the module: the generated recognizers with all semantic predicates and
 * lexer actions, the MySQL base classes and the C++ runtime. Only the calls declared here cross the JS boundary,
 * which is two calls per statement.
 */

#include <emscripten/bind.h>

#include <memory>
#include <string>

#include "antlr4-runtime.h"
#include "ParseService.h"

using namespace emscripten;

class MySqlWasmService final {
public:
    MySqlWasmService() : _service(std::make_unique<ParseServiceCpp>(80400)) {
    }

    void configure(int serverVersion, const std::string &sqlMode) {
        _service->configure(serverVersion, sqlMode);
    }

    void tokenize(const std::string &text) {
        _service->tokenize(text);
    }

    bool errorCheck() {
        return _service->errorCheck();
    }

    std::string lastError() const {
        return _service->lastErrors();
    }

    void clearDFA() {
        _service->clearDFA();
    }

    void destroy() {
        _service.reset();
    }

private:
    std::unique_ptr<ParseServiceCpp> _service;
};

EMSCRIPTEN_BINDINGS(mysql_parser_wasm) {
    class_<MySqlWasmService>("MySqlWasmService")
        .constructor<>()
        .function("configure", &MySqlWasmService::configure)
        .function("tokenize", &MySqlWasmService::tokenize)
        .function("errorCheck", &MySqlWasmService::errorCheck)
        .function("lastError", &MySqlWasmService::lastError)
        .function("clearDFA", &MySqlWasmService::clearDFA)
        .function("destroy", &MySqlWasmService::destroy);
}
