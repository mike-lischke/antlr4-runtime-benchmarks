//! antlr-rust-runtime constant folding benchmark target — analog of the reference C++/TS runners.
//!
//! Input: the same 640 064-token document the other targets build — one line with the 64 distinct
//! tokens `T0` … `T63` in order, then 10 000 lines with the same tokens shuffled.
//!
//! Methodology: per run, time `tokenize` (re-feed the long-lived lexer and fill its token stream)
//! then `errorCheck` (reset the long-lived parser and parse without building the CST); 1 cold run
//! with cleared DFA state plus 5 warm runs, where the warm result drops the 2 slowest of the 5 and
//! averages the rest.

mod generated {
    #![allow(warnings)]
    pub mod p;
    pub mod p_lexer;
}

use std::time::{Instant, SystemTime, UNIX_EPOCH};

use antlr4_runtime::{CommonTokenStream, InputStream, Parser, PredictionMode};

use generated::p::P;
use generated::p_lexer::PLexer;

/// Long-lived lexer, token stream and parser stack, matching the reference `ParseService`.
struct ParseService {
    parser: P<PLexer<InputStream>>,
}

impl ParseService {
    fn new() -> Self {
        let lexer = PLexer::new(InputStream::new(""));
        let tokens = CommonTokenStream::new(lexer);
        let mut parser = P::new(tokens);
        parser.set_build_parse_trees(false);
        parser.set_prediction_mode(PredictionMode::Sll);
        Self { parser }
    }

    /// Re-feeds the lexer and rebuilds the parser-owned token buffer.
    fn tokenize(&mut self, input: &str) {
        let tokens = self.parser.token_stream_mut();
        let lexer = tokens.token_source_mut();
        lexer.set_input_stream(InputStream::new(input));
        lexer.reset();
        tokens.refill();
    }

    /// Parses the tokens produced by the preceding [`Self::tokenize`] call and returns the error count.
    fn error_check(&mut self) -> usize {
        let lexer_errors = self.parser.token_stream_mut().drain_source_errors().len();
        self.parser.reset();
        let parser_errors = match self.parser.r() {
            Ok(_) => self.parser.number_of_syntax_errors(),
            Err(_) => self.parser.number_of_syntax_errors().max(1),
        };

        lexer_errors + parser_errors
    }

    /// Drops learned lexer and parser DFA state for a cold benchmark pass.
    fn clear_dfa(&mut self) {
        self.parser
            .token_stream_mut()
            .token_source_mut()
            .clear_dfa();
        self.parser.clear_dfa();
    }
}

/// Builds the benchmark input: one ascending line plus 10 000 shuffled lines of the 64 tokens.
fn build_input() -> String {
    let elements: Vec<String> = (0..64).map(|i| format!("T{i}")).collect();
    let mut lines: Vec<String> = Vec::with_capacity(10_001);
    lines.push(elements.join(" "));

    let mut state = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0x9e37_79b9_7f4a_7c15, |elapsed| elapsed.as_nanos() as u64);

    for _ in 0..10_000 {
        let mut shuffled = elements.clone();
        // Fisher-Yates with a small xorshift generator: no dependencies, different order per run.
        for i in (1..shuffled.len()).rev() {
            state ^= state << 13;
            state ^= state >> 7;
            state ^= state << 17;
            let j = (state % (i as u64 + 1)) as usize;
            shuffled.swap(i, j);
        }

        lines.push(shuffled.join(" "));
    }

    lines.join(" ")
}

/// Runs one tokenize + parse pass and returns (lexing ms, parsing ms).
fn measure(service: &mut ParseService, input: &str) -> (f64, f64) {
    let start = Instant::now();
    service.tokenize(input);
    let lex_ms = start.elapsed().as_secs_f64() * 1000.0;

    let start = Instant::now();
    let errors = service.error_check();
    let parse_ms = start.elapsed().as_secs_f64() * 1000.0;

    if errors > 0 {
        // Match the reference targets, which abort on the first failing input.
        panic!("the input failed to parse ({errors} error(s))");
    }

    (lex_ms, parse_ms)
}

fn main() {
    let input = build_input();
    let mut service = ParseService::new();

    println!("begin benchmark: antlr-rust-runtime");

    service.clear_dfa();
    let (lex, parse) = measure(&mut service, &input);
    println!("cold: input={lex:.0}⧸{parse:.0}");

    let mut samples = Vec::with_capacity(5);
    for _ in 0..5 {
        samples.push(measure(&mut service, &input));
    }

    // Drop the 2 slowest by total, matching the repository's collector, then average the rest.
    samples.sort_by(|a, b| (a.0 + a.1).total_cmp(&(b.0 + b.1)));
    let kept = &samples[..3];
    let lex = kept.iter().map(|sample| sample.0).sum::<f64>() / kept.len() as f64;
    let parse = kept.iter().map(|sample| sample.1).sum::<f64>() / kept.len() as f64;

    println!("\nwarm (5 runs, drop 2 slowest by total, avg the rest):");
    println!("    input: {lex:.0} ms ⧸ {parse:.0} ms ⧸ {:.0} ms", lex + parse);
    println!("\nend benchmark: antlr-rust-runtime");
}
