/*
 * This file is part of Betaflight.
 *
 * Betaflight is free software. You can redistribute this software
 * and/or modify this software under the terms of the GNU General
 * Public License as published by the Free Software Foundation,
 * either version 3 of the License, or (at your option) any later
 * version.
 *
 * Betaflight is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
 *
 * See the GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public
 * License along with this software.
 *
 * If not, see <http://www.gnu.org/licenses/>.
 */

// @vitest-environment node
import { readFileSync } from "node:fs";
import { build } from "vite";
import { expect, it } from "vitest";
import { thirdPartyNotices } from "../../scripts/third-party-notices";

it("ships the notices of bundled dependencies, including lazy imports and split licences", async () => {
    const result = await build({
        configFile: false,
        logLevel: "silent",
        plugins: [
            thirdPartyNotices(),
            {
                name: "fixture",
                resolveId: (id) => (id === "entry" || id === "virtual:renamed-icons" ? id : null),
                load(id) {
                    if (id === "virtual:renamed-icons") return 'export const icon = "arrow-down"';
                    if (id !== "entry") return null;
                    return `export { default as uid } from "short-unique-id";
                            export { deflate } from "pako";
                            export { icon } from "virtual:renamed-icons";
                            export { formatFileSize } from "@nuxt/ui/utils/file";
                            export { default as purify } from "dompurify";
                            export { open } from "@tauri-apps/plugin-dialog";
                            export { readFile } from "@tauri-apps/plugin-fs";
                            export { NumberParser } from "@internationalized/number";
                            export { linearRingContainsXY } from "ol/geom/flat/contains.js";
                            export { douglasPeucker } from "ol/geom/flat/simplify.js";
                            export { zoneFromCode } from "ol/proj/utm.js";
                            export const countries = () => import("@rapideditor/country-coder");`;
                },
            },
        ],
        build: { write: false, rolldownOptions: { input: "entry", preserveEntrySignatures: "strict" } },
    });

    if (!("output" in result)) throw new Error("Expected a single Vite output");
    const asset = result.output.find((file) => file.fileName === "THIRD-PARTY-NOTICES.txt");
    if (asset?.type !== "asset") throw new Error("Missing third-party notices");
    const sections = String(asset.source).split(/\n\n(?=\S+@\d+\.)/);
    const section = (name: string) => sections.find((part) => part.startsWith(name + "@")) ?? "";
    const check = (name: string, credit: string) => expect.soft(section(name).includes(credit), name).toBe(true);
    check(
        "@rapideditor/country-coder",
        readFileSync("node_modules/@rapideditor/country-coder/LICENSE.md", "utf8").trim(),
    );
    check("short-unique-id", "Short Unique ID Contributors");
    check("short-unique-id", "END OF TERMS AND CONDITIONS");
    check("pako", readFileSync("node_modules/pako/LICENSE", "utf8").trim());
    check("pako", "Jean-loup Gailly and Mark Adler");
    check("pako", "This notice may not be removed or altered from any source distribution.");
    for (const plugin of ["@tauri-apps/plugin-dialog", "@tauri-apps/plugin-fs"]) {
        check(plugin, "2019-2023 Tauri Programme within The Commons Conservancy");
    }
    check("@tauri-apps/api", "2019-2024 Tauri Programme within The Commons Conservancy");
    check("@tauri-apps/api", "Copyright (c) Microsoft Corporation.");
    check("@internationalized/number", "Copyright 2020 Adobe.");
    check("ol", "softSurfer, 2012 Dan Sunday");
    check("ol", "Copyright (c) 2012, Vladimir Agafonkin");
    check("ol", "Tobias Bieniek");
    check("dompurify", "Cure53 and other contributors");
    check("dompurify", readFileSync("node_modules/@babel/helpers/LICENSE", "utf8").trim());
    check("@iconify-json/lucide", "Lucide Icons and Contributors");
    check("@iconify-json/lucide", "Cole Bemis");
    expect(section("leaflet")).toBe("");
});
