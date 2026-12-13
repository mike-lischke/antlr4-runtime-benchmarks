/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";

/**
 * Transfers the warm results of the family readmes into benchmark-results.json.
 *
 * The family runners write their readmes from the measured numbers, so the readmes are the source of truth. This
 * script only copies the values, it does not measure anything and does not touch the environment block (machine, OS,
 * date and commit describe the measurement and are set by the person who took it).
 */

interface IRuntimeResult {
    name: string;
    version: string;
    color: string;
    note?: string;
    mysql: Record<string, number>;
    constantFolding?: number;
}

interface IResults {
    environment: { machine: string; os: string; date: string; commit: string; };
    mysqlFixtures: string[];
    runtimes: IRuntimeResult[];
}

/** One row of a family readme's warm table: runtime name plus the sum of lexing and parsing per column. */
type WarmRow = [name: string, sums: number[]];

const readWarmTable = (path: string): WarmRow[] => {
    const lines = readFileSync(path, "utf8").split("\n");
    const start = lines.findIndex((line) => {
        return line.startsWith("This table contains the results of a warm run");
    });
    if (start < 0) {
        throw new Error(`No warm run table found in ${path}.`);
    }

    const rows: WarmRow[] = [];
    for (const line of lines.slice(start + 1)) {
        const trimmed = line.trim();
        if (trimmed === "") {
            continue;
        }

        if (!trimmed.startsWith("|")) {
            break;
        }

        const cells = trimmed.split("|").slice(1, -1).map((cell) => {
            return cell.trim();
        });

        // Skip the header and the alignment row.
        if (cells[0] === "🔥" || cells[0].startsWith(":")) {
            continue;
        }

        // Cells hold lexing⧸parsing⧸sum, the row's last cell repeats the total. Take the sum per column.
        const sums = cells.slice(1, -1).map((cell) => {
            const parts = cell.split("⧸");

            return Number(parts[parts.length - 1]);
        });

        rows.push([cells[0], sums]);
    }

    if (rows.length === 0) {
        throw new Error(`The warm run table in ${path} has no rows.`);
    }

    return rows;
};

/**
 * Reads the warm results of the Rust binaries. That target has no family readme, so `run-all` captures the output of
 * `scripts/run-rust.sh` and this parses it. The lines look like `    statements.txt: 28 ms ⧸ 55 ms ⧸ 83 ms`; the last
 * value is the sum of lexing and parsing.
 *
 * @param path The captured output.
 *
 * @returns The summed time per fixture, keyed by fixture name.
 */
const readRustWarmResults = (path: string): Map<string, number> => {
    const result = new Map<string, number>();
    if (!existsSync(path)) {
        return result;
    }

    for (const line of readFileSync(path, "utf8").split("\n")) {
        const match = line.match(/^\s+(\S+):\s*\d+\s*ms\s*⧸\s*\d+\s*ms\s*⧸\s*(\d+)\s*ms\s*$/);
        if (match) {
            result.set(match[1], Number(match[2]));
        }
    }

    return result;
};

const main = (): void => {
    const results = JSON.parse(readFileSync("benchmark-results.json", "utf8")) as IResults;
    const mysql = new Map(readWarmTable("src/mysql/readme.md"));
    const constantFolding = new Map(readWarmTable("src/ConstantFolding/readme.md"));
    const rust = readRustWarmResults("build/rust-benchmark.txt");

    const unknown: string[] = [];
    const updated: string[] = [];

    for (const runtime of results.runtimes) {
        const mysqlRow = mysql.get(runtime.name);
        if (mysqlRow) {
            if (mysqlRow.length !== results.mysqlFixtures.length) {
                throw new Error(`${runtime.name} has ${mysqlRow.length} MySQL columns, ` +
                    `but ${results.mysqlFixtures.length} fixtures are configured.`);
            }

            results.mysqlFixtures.forEach((fixture, index) => {
                runtime.mysql[fixture] = mysqlRow[index];
            });
            updated.push(runtime.name);
        } else {
            const rustValues = results.mysqlFixtures.map((fixture) => {
                return rust.get(fixture);
            });

            if (rustValues.every((value): value is number => {
                return value !== undefined;
            })) {
                results.mysqlFixtures.forEach((fixture, index) => {
                    runtime.mysql[fixture] = rustValues[index];
                });
                runtime.constantFolding = rust.get("input") ?? runtime.constantFolding;
                updated.push(runtime.name);
            } else {
                unknown.push(runtime.name);
            }
        }

        const constantFoldingRow = constantFolding.get(runtime.name);
        if (constantFoldingRow) {
            runtime.constantFolding = constantFoldingRow[0];
        }
    }

    writeFileSync("benchmark-results.json", JSON.stringify(results, null, 4) + "\n");

    for (const runtime of results.runtimes) {
        const values = results.mysqlFixtures.map((fixture) => {
            return runtime.mysql[fixture];
        });
        const total = values.reduce((sum, value) => {
            return sum + value;
        }, 0);

        console.log(`  ${runtime.name.padEnd(13)} ${values.map(String).map((value) => {
            return value.padStart(6);
        }).join("")} ${String(total).padStart(7)}  |  constant folding ${String(runtime.constantFolding).padStart(4)}`);
    }

    if (unknown.length > 0) {
        console.log(`\nKept the previous values of: ${unknown.join(", ")} (no target in the family runners).`);
    }

    if (updated.length === 0) {
        throw new Error("No runtime was updated.");
    }

    console.log("\nUpdated benchmark-results.json. Set environment.date and environment.commit for this measurement, " +
        "then run `npm run render-summary`.");
};

main();
