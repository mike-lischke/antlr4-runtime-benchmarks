/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

/**
 * Embind wrapper that exposes the C++ parse service to JavaScript.
 *
 * The complete parser is compiled into the module: the generated recognizers plus the C++ runtime. Only the calls
 * declared here cross the JS boundary, which is two calls per benchmark round.
 */

#include <emscripten/bind.h>

#include <memory>
#include <string>

#include "antlr4-runtime.h"
#include "ParseServiceCpp.h"

using namespace emscripten;

class ConstantFoldingWasmService final {
public:
    ConstantFoldingWasmService() : _service(std::make_unique<ParseServiceCpp>()) {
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

EMSCRIPTEN_BINDINGS(constant_folding_wasm) {
    class_<ConstantFoldingWasmService>("ConstantFoldingWasmService")
        .constructor<>()
        .function("tokenize", &ConstantFoldingWasmService::tokenize)
        .function("errorCheck", &ConstantFoldingWasmService::errorCheck)
        .function("lastError", &ConstantFoldingWasmService::lastError)
        .function("clearDFA", &ConstantFoldingWasmService::clearDFA)
        .function("destroy", &ConstantFoldingWasmService::destroy);
}
