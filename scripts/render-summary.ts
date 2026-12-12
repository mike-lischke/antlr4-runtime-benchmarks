/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See License.txt in the project root for license information.
 */

/**
 * Renders the benchmark summary in the root readme from `benchmark-results.json`: the result tables and the bar charts
 * (as SVG files in docs/charts/). Everything between the summary markers in the readme is overwritten.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import nodeProcess from "node:process";
import { fileURLToPath } from "node:url";

interface IRuntimeResult {
    name: string;
    version: string;
    color: string;

    /** Optional remark, rendered as footnote marker on the version and explained below the tables. */
    note?: string;

    /** Warm lexing + parsing totals per MySQL fixture, in milliseconds. */
    mysql: Record<string, number>;

    /** Warm lexing + parsing total of the constant folding benchmark, in milliseconds (if the runtime has a target). */
    constantFolding?: number;
}

interface IResults {
    environment: { machine: string; os: string; date: string; commit: string; };
    mysqlFixtures: string[];
    runtimes: IRuntimeResult[];
}

interface IBar {
    label: string;
    value: number;
    color: string;
}

const startMarker = "<!-- summary:start -->";
const endMarker = "<!-- summary:end -->";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const readmePath = join(repoRoot, "readme.md");
const chartDir = join(repoRoot, "docs", "charts");

const escapeXml = (text: string): string => {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
};

/**
 * Chooses a rounded axis maximum and tick step so that the axis gets at most `maxTicks` labelled intervals.
 *
 * @param value The largest value to display.
 * @param maxTicks The maximum number of intervals on the axis.
 *
 * @returns The axis maximum and the step between two ticks.
 */
const chooseAxis = (value: number, maxTicks = 5): { maximum: number; step: number; } => {
    const magnitude = 10 ** Math.floor(Math.log10(value));
    for (const scale of [magnitude / 10, magnitude, magnitude * 10]) {
        for (const factor of [1, 2, 2.5, 5]) {
            const step = factor * scale;
            const ticks = Math.ceil(value / step);
            if (ticks <= maxTicks) {
                return { maximum: step * ticks, step };
            }
        }
    }

    return { maximum: value, step: value / maxTicks };
};

/**
 * Renders a vertical bar chart with one bar per entry and a value label above each bar.
 *
 * @param title The chart title.
 * @param unit The label of the y-axis.
 * @param bars The bars to draw, in display order.
 *
 * @returns The SVG document as string.
 */
const renderChart = (title: string, unit: string, bars: IBar[]): string => {
    const width = 760;
    const height = 380;
    const padding = { top: 60, right: 30, bottom: 70, left: 80 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;
    const axis = chooseAxis(Math.max(...bars.map((bar) => {
        return bar.value; 
    })) * 1.05);
    const maximum = axis.maximum;
    const tickCount = Math.round(maximum / axis.step);
    const slotWidth = plotWidth / bars.length;
    const barWidth = Math.min(slotWidth * 0.55, 120);
    const plotMiddle = padding.top + (plotHeight / 2);

    const parts: string[] = [];
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);
    parts.push(`<text x="${width / 2}" y="34" text-anchor="middle" font-family="system-ui, sans-serif" ` +
        `font-size="17" font-weight="600" fill="#1f2328">${escapeXml(title)}</text>`);

    // Grid lines and y-axis labels.
    for (let i = 0; i <= tickCount; ++i) {
        const fraction = i / tickCount;
        const y = padding.top + plotHeight - (fraction * plotHeight);
        const value = axis.step * i;
        parts.push(`<line x1="${padding.left}" y1="${y}" x2="${padding.left + plotWidth}" y2="${y}" ` +
            `stroke="${i === 0 ? "#8c959f" : "#d8dee4"}" stroke-width="1"/>`);
        parts.push(`<text x="${padding.left - 12}" y="${y + 4}" text-anchor="end" ` +
            `font-family="system-ui, sans-serif" font-size="12" fill="#57606a">${value}</text>`);
    }

    parts.push(`<text x="20" y="${plotMiddle}" text-anchor="middle" ` +
        `transform="rotate(-90 20 ${plotMiddle})" font-family="system-ui, sans-serif" ` +
        `font-size="12" fill="#57606a">${escapeXml(unit)}</text>`);

    bars.forEach((bar, index) => {
        const center = padding.left + (slotWidth * (index + 0.5));
        const barHeight = (bar.value / maximum) * plotHeight;
        const y = padding.top + plotHeight - barHeight;

        parts.push(`<rect x="${center - (barWidth / 2)}" y="${y}" width="${barWidth}" height="${barHeight}" ` +
            `fill="${bar.color}" rx="2"/>`);
        parts.push(`<text x="${center}" y="${y - 10}" text-anchor="middle" font-family="system-ui, sans-serif" ` +
            `font-size="13" fill="#1f2328">${bar.value}</text>`);
        parts.push(`<text x="${center}" y="${padding.top + plotHeight + 26}" text-anchor="middle" ` +
            `font-family="system-ui, sans-serif" font-size="13" fill="#1f2328">${escapeXml(bar.label)}</text>`);
    });

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
        `viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">\n` +
        `  ${parts.join("\n  ")}\n</svg>\n`;
};

interface IRuntimeWithConstantFolding extends IRuntimeResult {
    constantFolding: number;
}

/**
 * Selects the runtimes that have a constant folding target.
 *
 * @param runtimes All measured runtimes.
 *
 * @returns The runtimes with a constant folding result.
 */
const runtimesWithConstantFolding = (runtimes: IRuntimeResult[]): IRuntimeWithConstantFolding[] => {
    return runtimes.filter((runtime): runtime is IRuntimeWithConstantFolding => {
        return runtime.constantFolding !== undefined;
    });
};

const renderTables = (results: IResults): string => {
    const { environment, mysqlFixtures, runtimes } = results;
    const withConstantFolding = runtimesWithConstantFolding(runtimes);

    const versionCell = (runtime: IRuntimeResult): string => {
        return runtime.note ? `${runtime.version} \\*` : runtime.version;
    };

    const lines: string[] = [];
    lines.push(`Environment of this measurement: ${environment.machine}, ${environment.os}, ` +
        `commit \`${environment.commit}\`, ${environment.date}.`);

    lines.push("", "### MySQL parser", "");
    lines.push(`| Runtime | Version | ${mysqlFixtures.join(" | ")} | Total |`);
    lines.push(`|:---|---:|${mysqlFixtures.map(() => {
        return "---:";
    }).join("|")}|---:|`);
    for (const runtime of runtimes) {
        const values = mysqlFixtures.map((fixture) => {
            return runtime.mysql[fixture];
        });
        const total = values.reduce((sum, value) => {
            return sum + value;
        }, 0);
        lines.push(`| ${runtime.name} | ${versionCell(runtime)} | ${values.join(" | ")} | **${total}** |`);
    }

    lines.push("", `![MySQL parser benchmarks](docs/charts/mysql.svg)`);

    lines.push("", "### Constant folding", "");
    lines.push("| Runtime | Version | input |");
    lines.push("|:---|---:|---:|");
    for (const runtime of withConstantFolding) {
        lines.push(`| ${runtime.name} | ${versionCell(runtime)} | ${runtime.constantFolding} |`);
    }

    lines.push("", `![Constant folding benchmarks](docs/charts/constant-folding.svg)`);

    const noted = runtimes.filter((runtime) => {
        return runtime.note !== undefined;
    });

    if (noted.length > 0) {
        lines.push("");
        for (const runtime of noted) {
            lines.push(`\\* ${runtime.name}: ${runtime.note}`, "");
        }

        lines.pop();
    }

    return lines.join("\n");
};

const results = JSON.parse(readFileSync(join(repoRoot, "benchmark-results.json"), "utf8")) as IResults;

mkdirSync(chartDir, { recursive: true });

writeFileSync(join(chartDir, "mysql.svg"), renderChart("MySQL parser benchmarks, warm time in ms", "milliseconds",
    results.runtimes.map((runtime) => {
        const total = results.mysqlFixtures.reduce((sum, fixture) => {
            return sum + runtime.mysql[fixture]; 
        }, 0);

        return { label: runtime.name, value: total, color: runtime.color };
    })));

writeFileSync(join(chartDir, "constant-folding.svg"),
    renderChart("Constant folding benchmarks, warm time in ms", "milliseconds",
        runtimesWithConstantFolding(results.runtimes).map((runtime) => {
            return { label: runtime.name, value: runtime.constantFolding, color: runtime.color };
        })));

const readme = readFileSync(readmePath, "utf8");
const startIndex = readme.indexOf(startMarker);
const endIndex = readme.indexOf(endMarker);
if (startIndex < 0 || endIndex < startIndex) {
    throw new Error(`The readme needs the markers ${startMarker} and ${endMarker}.`);
}

const updated = readme.slice(0, startIndex + startMarker.length) + "\n" + renderTables(results) + "\n"
    + readme.slice(endIndex);
writeFileSync(readmePath, updated);

nodeProcess.stdout.write(`Rendered the summary for ${results.runtimes.length} runtimes.\n`);
